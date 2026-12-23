import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const questionArraySchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      stem: {
        type: 'string',
        description: 'Nội dung câu hỏi trắc nghiệm, bỏ tiền tố như Câu 1:, Question 1:',
      },
      options: {
        type: 'array',
        items: { type: 'string' },
        description: 'Mảng gồm đúng 4 phương án trả lời theo thứ tự A, B, C, D (không kèm ký tự A./B./C./D.)',
      },
      correctIndex: {
        type: 'integer',
        description: 'Chỉ số đáp án đúng: 0=A, 1=B, 2=C, 3=D',
      },
      hint: {
        type: 'string',
        description: 'Gợi ý ngắn gọn giúp thí sinh định hướng kiến thức pháp luật/chuyên môn trước khi chọn đáp án',
      },
      explanation: {
        type: 'string',
        description: 'Giải thích tổng quát lý do chọn đáp án đúng và căn cứ pháp lý (nếu có)',
      },
      optionExplanations: {
        type: 'array',
        items: { type: 'string' },
        description: 'Mảng gồm đúng 4 chuỗi giải thích chi tiết tại sao từng phương án A, B, C, D đúng hoặc sai',
      },
      category: {
        type: 'string',
        description: 'Chủ đề/môn thi, ví dụ: Kiến thức chung, Luật Viên chức, Tiếng Anh, Tin học, Chuyên ngành',
      },
      difficulty: {
        type: 'string',
        enum: ['easy', 'medium', 'hard'],
        description: 'Độ khó câu hỏi',
      },
    },
    required: [
      'stem',
      'options',
      'correctIndex',
      'hint',
      'explanation',
      'optionExplanations',
      'category',
      'difficulty',
    ],
  },
};

const enrichArraySchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      index: {
        type: 'integer',
        description: 'Chỉ số thứ tự câu hỏi trong mảng đầu vào (bắt đầu từ 0)',
      },
      hint: {
        type: 'string',
        description: 'Gợi ý ngắn gọn giúp thí sinh định hướng kiến thức pháp luật/chuyên môn trước khi chọn đáp án',
      },
      explanation: {
        type: 'string',
        description: 'Giải thích tổng quát lý do chọn đáp án đúng và căn cứ pháp lý (nếu có)',
      },
      optionExplanations: {
        type: 'array',
        items: { type: 'string' },
        description: 'Mảng gồm đúng 4 chuỗi giải thích chi tiết tại sao từng phương án A, B, C, D đúng hoặc sai',
      },
      category: {
        type: 'string',
        description: 'Chủ đề/môn thi phù hợp',
      },
      difficulty: {
        type: 'string',
        enum: ['easy', 'medium', 'hard'],
        description: 'Độ khó câu hỏi',
      },
    },
    required: ['index', 'hint', 'explanation', 'optionExplanations', 'category', 'difficulty'],
  },
};

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'congchuc-pro-api' });
});

app.post('/api/parse-questions', async (req, res) => {
  try {
    const {
      mode = 'parse',
      questions: inputQuestions,
      text,
      fileBase64,
      mimeType,
      defaultCategory = 'Kiến thức chung',
      language = 'vi',
    } = req.body ?? {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.',
      });
    }

    if (mode === 'enrich') {
      if (!Array.isArray(inputQuestions) || inputQuestions.length === 0) {
        return res.status(400).json({
          error: 'Không có danh sách câu hỏi để bổ sung gợi ý và giải thích.',
        });
      }

      const compactList = inputQuestions.slice(0, 40).map((q: any, idx: number) => ({
        index: idx,
        stem: String(q?.stem ?? '').slice(0, 1200),
        options: Array.isArray(q?.options)
          ? q.options.slice(0, 4).map((o: unknown) => String(o ?? '').slice(0, 300))
          : [],
        correctAnswerLetter: String.fromCharCode(65 + Math.max(0, Math.min(3, Number(q?.correctIndex) || 0))),
      }));

      const enrichInstruction =
        language === 'en'
          ? `You are an expert Vietnamese civil service exam tutor. For every question in the JSON input, do NOT change its question or answer key; strictly treat correctAnswerLetter as the ground-truth answer. Return an array of objects with matching index (0..N-1), a concise hint, an overall explanation citing relevant Vietnamese laws/resolutions where applicable, optionExplanations (exact length 4 explaining why each option A, B, C, D is right or wrong), category (default "${defaultCategory}"), and difficulty.`
          : `Bạn là chuyên gia biên soạn đáp án ôn thi công chức, viên chức Việt Nam. Với mỗi câu hỏi trong JSON đầu vào, hãy giữ nguyên đáp án đúng đã cho (correctAnswerLetter) và KHÔNG thay đổi nội dung câu hỏi. Trả về mảng đúng số phần tử kèm index tương ứng (0..N-1), gồm: hint (gợi ý trả lời ngắn gọn), explanation (giải thích tổng quát lý do đáp án đúng kèm căn cứ văn bản/nghị quyết/điều luật nếu rõ), optionExplanations (mảng đúng 4 chuỗi giải thích chi tiết từng phương án A, B, C, D đúng hay sai), category (mặc định "${defaultCategory}"), và difficulty ("easy" | "medium" | "hard").`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'text',
            text: `Hãy bổ sung gợi ý và giải thích chi tiết cho ${compactList.length} câu hỏi sau:\n\n${JSON.stringify(compactList)}`,
          },
        ],
        system_instruction: enrichInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: enrichArraySchema,
        },
      });

      const rawOutput = interaction.output_text?.trim() || '[]';
      let parsed: unknown[];
      try {
        parsed = JSON.parse(rawOutput);
      } catch {
        const start = rawOutput.indexOf('[');
        const end = rawOutput.lastIndexOf(']');
        if (start !== -1 && end > start) {
          parsed = JSON.parse(rawOutput.slice(start, end + 1));
        } else {
          throw new Error('Phản hồi từ AI không đúng định dạng JSON.');
        }
      }

      const enrichments = Array.isArray(parsed)
        ? parsed.map((item: any, fallbackIdx: number) => {
            const idx = typeof item?.index === 'number' ? item.index : fallbackIdx;
            const correctIdx = Math.max(0, Math.min(3, Number(inputQuestions[idx]?.correctIndex) || 0));
            const optExp = Array.isArray(item?.optionExplanations)
              ? [...item.optionExplanations.slice(0, 4)].map((e: unknown) => String(e ?? '').trim())
              : [];
            while (optExp.length < 4) {
              const i = optExp.length;
              const letter = String.fromCharCode(65 + i);
              optExp.push(
                i === correctIdx
                  ? `Phương án ${letter} là đáp án đúng.`
                  : `Phương án ${letter} chưa chính xác.`
              );
            }
            const difficulty = ['easy', 'medium', 'hard'].includes(item?.difficulty)
              ? item.difficulty
              : 'medium';
            return {
              index: idx,
              hint: String(item?.hint ?? '').trim().slice(0, 1000),
              explanation: String(item?.explanation ?? '').trim().slice(0, 2000),
              optionExplanations: optExp.map((s) => s.slice(0, 600)),
              category: String(item?.category || defaultCategory).trim().slice(0, 80),
              difficulty,
            };
          })
        : [];

      return res.json({ enrichments, count: enrichments.length });
    }

    if (!text && !fileBase64) {
      return res.status(400).json({
        error: 'Vui lòng cung cấp nội dung văn bản hoặc tệp PDF/Word để trích xuất câu hỏi.',
      });
    }

    const systemInstruction =
      language === 'en'
        ? `You are an expert exam question parser for Vietnamese civil service and public employee exams (Công chức, Viên chức). Extract every multiple-choice question accurately from the provided text or PDF document. Always output exactly 4 options (A, B, C, D), correctIndex (0..3), a concise hint, an overall explanation, and optionExplanations (exact length 4 explaining why each option A, B, C, D is right or wrong). Use category "${defaultCategory}" if not explicitly specified. Do not omit questions.`
        : `Bạn là chuyên gia số hóa đề thi trắc nghiệm công chức, viên chức Việt Nam. Hãy trích xuất chính xác toàn bộ câu hỏi trắc nghiệm từ văn bản hoặc tài liệu PDF được cung cấp. Lưu ý: đề thi thường có tiêu đề "ĐỀ THI", câu hỏi đánh số "Câu 1.", phương án A/B/C/D dạng lưới 2x2 và bảng "ĐÁP ÁN" gồm cột "Câu | Đáp án" ở cuối tài liệu — hãy khớp chính xác đáp án từng câu từ bảng ĐÁP ÁN. Với mỗi câu hỏi, bắt buộc trả về: nội dung câu hỏi sạch (bỏ "Câu 1:"), đúng 4 phương án trả lời [A, B, C, D] (bỏ tiền tố "A.", "B."), correctIndex (0=A, 1=B, 2=C, 3=D), hint (gợi ý trả lời ngắn gọn), explanation (giải thích tổng quát kèm căn cứ điều luật nếu có), optionExplanations (mảng đúng 4 phần tử giải thích chi tiết từng phương án A, B, C, D đúng hay sai), category (mặc định "${defaultCategory}" nếu không nêu rõ), và difficulty ("easy" | "medium" | "hard"). Nếu tài liệu gốc thiếu gợi ý hoặc giải thích từng phương án, hãy biên soạn ngắn gọn, chính xác, hữu ích cho người ôn thi.`;

    const inputParts: Array<
      | { type: 'document'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (fileBase64 && mimeType) {
      // Strip data URL prefix if sent by client
      const cleanBase64 = String(fileBase64).includes(',')
        ? String(fileBase64).split(',')[1]
        : String(fileBase64);

      inputParts.push({
        type: 'document',
        mime_type: String(mimeType),
        data: cleanBase64,
      });
    }

    if (text && String(text).trim().length > 0) {
      inputParts.push({
        type: 'text',
        text: `Trích xuất danh sách câu hỏi trắc nghiệm từ nội dung sau:\n\n${String(text).slice(0, 60000)}`,
      });
    } else {
      inputParts.push({
        type: 'text',
        text: 'Hãy trích xuất toàn bộ câu hỏi trắc nghiệm có trong tài liệu PDF đính kèm.',
      });
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputParts,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: questionArraySchema,
      },
    });

    const rawOutput = interaction.output_text?.trim() || '[]';
    let parsed: unknown[];
    try {
      parsed = JSON.parse(rawOutput);
    } catch {
      const start = rawOutput.indexOf('[');
      const end = rawOutput.lastIndexOf(']');
      if (start !== -1 && end > start) {
        parsed = JSON.parse(rawOutput.slice(start, end + 1));
      } else {
        throw new Error('Phản hồi từ AI không đúng định dạng JSON.');
      }
    }

    if (!Array.isArray(parsed)) {
      throw new Error('Dữ liệu câu hỏi trả về không phải danh sách hợp lệ.');
    }

    const normalized = parsed
      .map((item: any) => {
        if (!item || typeof item.stem !== 'string' || !Array.isArray(item.options)) {
          return null;
        }
        const options = [...item.options.slice(0, 4)].map((o: unknown) => String(o ?? '').trim());
        while (options.length < 4) options.push(`Phương án ${String.fromCharCode(65 + options.length)}`);

        const optExp = Array.isArray(item.optionExplanations)
          ? [...item.optionExplanations.slice(0, 4)].map((e: unknown) => String(e ?? '').trim())
          : [];
        while (optExp.length < 4) {
          const idx = optExp.length;
          const letter = String.fromCharCode(65 + idx);
          optExp.push(
            idx === Number(item.correctIndex)
              ? `Phương án ${letter} là đáp án đúng.`
              : `Phương án ${letter} chưa chính xác so với quy định/kiến thức chuẩn.`
          );
        }

        const correctIndex = Math.max(0, Math.min(3, Number(item.correctIndex) || 0));
        const difficulty = ['easy', 'medium', 'hard'].includes(item.difficulty)
          ? item.difficulty
          : 'medium';

        return {
          stem: item.stem.trim().slice(0, 2000),
          options,
          correctIndex,
          hint: String(item.hint ?? '').trim().slice(0, 1000) || 'Hãy đọc kỹ từ khóa chính trong câu hỏi.',
          explanation:
            String(item.explanation ?? '').trim().slice(0, 2000) ||
            `Đáp án đúng là ${String.fromCharCode(65 + correctIndex)}.`,
          optionExplanations: optExp.map((s) => s.slice(0, 600)),
          category: String(item.category || defaultCategory).trim().slice(0, 80),
          difficulty,
        };
      })
      .filter(Boolean);

    return res.json({ questions: normalized, count: normalized.length });
  } catch (err: any) {
    console.error('Parse questions error:', err);
    const status = err?.status === 429 ? 429 : 500;
    return res.status(status).json({
      error: err?.message || 'Không thể phân tích câu hỏi từ tệp. Vui lòng thử lại.',
    });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
