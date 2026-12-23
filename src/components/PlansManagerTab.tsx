import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import { formatCurrencyVND } from '../lib/firebase';
import {
  sanitizePricingPlan,
  type PricingPlan,
} from '../lib/pricingPlans';

interface PlansManagerTabProps {
  lang: Language;
  plans: PricingPlan[];
  benefits?: string[];
  onSavePlansConfig: (plans: PricingPlan[], benefits: string[]) => Promise<void>;
  onResetPlansConfig: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function makePlanId(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  const rand = Math.random().toString(36).slice(2, 6);
  return `plan_${slug || 'custom'}_${rand}`;
}

export const PlansManagerTab: React.FC<PlansManagerTabProps> = ({
  lang,
  plans,
  onSavePlansConfig,
  onResetPlansConfig,
  onNotify,
}) => {
  const [busy, setBusy] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Plan form fields
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [badge, setBadge] = useState('');
  const [badgeEn, setBadgeEn] = useState('');
  const [price, setPrice] = useState('199000');
  const [durationLabel, setDurationLabel] = useState('30 ngày');
  const [durationLabelEn, setDurationLabelEn] = useState('30 days');
  const [description, setDescription] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [planBenefits, setPlanBenefits] = useState<string[]>([]);
  const [newBenefitLine, setNewBenefitLine] = useState('');
  const [featured, setFeatured] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setNameEn('');
    setBadge('');
    setBadgeEn('');
    setPrice('199000');
    setDurationLabel('30 ngày');
    setDurationLabelEn('30 days');
    setDescription('');
    setDescriptionEn('');
    setPlanBenefits(['']);
    setNewBenefitLine('');
    setFeatured(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (plan: PricingPlan) => {
    setEditingId(plan.id);
    setName(plan.name);
    setNameEn(plan.nameEn === plan.name ? '' : plan.nameEn);
    setBadge(plan.badge);
    setBadgeEn(plan.badgeEn === plan.badge ? '' : plan.badgeEn);
    setPrice(String(plan.price));
    setDurationLabel(plan.durationLabel);
    setDurationLabelEn(plan.durationLabelEn === plan.durationLabel ? '' : plan.durationLabelEn);
    setDescription(plan.description);
    setDescriptionEn(plan.descriptionEn === plan.description ? '' : plan.descriptionEn);
    setPlanBenefits(plan.benefits && plan.benefits.length > 0 ? [...plan.benefits] : []);
    setNewBenefitLine('');
    setFeatured(plan.featured);
    setFormError(null);
    setModalOpen(true);
  };

  const addBenefitLine = () => {
    const trimmed = newBenefitLine.trim().slice(0, 140);
    if (!trimmed || planBenefits.length >= 8) return;
    setPlanBenefits((prev) => [...prev.filter((b) => b.trim().length > 0), trimmed]);
    setNewBenefitLine('');
  };

  const handleSubmitPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setFormError(lang === 'vi' ? 'Vui lòng nhập tên gói cước.' : 'Please enter a plan name.');
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError(lang === 'vi' ? 'Giá gói cước không hợp lệ.' : 'Invalid plan price.');
      return;
    }
    if (!editingId && plans.length >= 20) {
      setFormError(lang === 'vi' ? 'Tối đa 20 gói cước.' : 'Maximum 20 plans allowed.');
      return;
    }

    const pendingBenefits = [
      ...planBenefits.map((b) => b.trim()).filter(Boolean),
      ...(newBenefitLine.trim() ? [newBenefitLine.trim()] : []),
    ].slice(0, 8);

    const built = sanitizePricingPlan({
      id: editingId || makePlanId(cleanName),
      name: cleanName,
      nameEn: nameEn.trim() || cleanName,
      badge: badge.trim(),
      badgeEn: badgeEn.trim() || badge.trim(),
      price: Math.round(parsedPrice),
      durationLabel: durationLabel.trim() || '30 ngày',
      durationLabelEn: durationLabelEn.trim() || durationLabel.trim() || '30 days',
      description: description.trim(),
      descriptionEn: descriptionEn.trim() || description.trim(),
      benefits: pendingBenefits,
      featured,
    });

    const nextPlans = editingId
      ? plans.map((p) => (p.id === editingId ? built : p))
      : [...plans, built];

    setBusy(true);
    setFormError(null);
    try {
      await onSavePlansConfig(nextPlans, []);
      setModalOpen(false);
      onNotify(
        editingId
          ? lang === 'vi'
            ? 'Đã cập nhật gói cước!'
            : 'Plan updated!'
          : lang === 'vi'
            ? 'Đã thêm gói cước mới!'
            : 'Plan added!'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    setBusy(true);
    try {
      await onSavePlansConfig(
        plans.filter((p) => p.id !== id),
        []
      );
      setConfirmDeleteId(null);
      onNotify(lang === 'vi' ? 'Đã xóa gói cước.' : 'Plan deleted.');
    } finally {
      setBusy(false);
    }
  };

  const handleMovePlan = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= plans.length) return;
    const next = [...plans];
    [next[index], next[target]] = [next[target], next[index]];
    setBusy(true);
    try {
      await onSavePlansConfig(next, []);
      onNotify(lang === 'vi' ? 'Đã cập nhật thứ tự gói cước.' : 'Plan order updated.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await onResetPlansConfig();
      setConfirmReset(false);
      onNotify(
        lang === 'vi'
          ? 'Đã khôi phục 3 gói cước mặc định!'
          : 'Restored 3 default plans!'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            {lang === 'vi'
              ? 'Quản lý Gói cước & Quyền lợi theo từng gói'
              : 'Manage Pricing Plans'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? `Đang có ${plans.length}/20 gói cước. Mỗi gói có thể thiết lập giá, thời hạn và quyền lợi riêng.`
              : `${plans.length}/20 plans configured. Each plan has its own tailored benefits.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5 text-xs">
              <span className="text-amber-800 dark:text-amber-200 font-medium">
                {lang === 'vi' ? 'Khôi phục mặc định?' : 'Reset defaults?'}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReset()}
                className="px-2 py-1 rounded bg-amber-600 text-white font-semibold hover:bg-amber-700 cursor-pointer disabled:opacity-50"
              >
                {lang === 'vi' ? 'Đồng ý' : 'Yes'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Khôi phục mặc định' : 'Reset defaults'}
            </button>
          )}

          <button
            type="button"
            disabled={busy || plans.length >= 20}
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F4C81] hover:bg-[#0B3C66] text-white cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {lang === 'vi' ? 'Thêm gói cước' : 'New Plan'}
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      {plans.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? 'Chưa có gói cước nào. Hãy thêm gói mới hoặc khôi phục 3 gói mặc định.'
              : 'No pricing plans configured.'}
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0B3C66] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'vi' ? 'Tạo gói đầu tiên' : 'Create first plan'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((plan, idx) => {
            const isDeleting = confirmDeleteId === plan.id;
            const list =
              lang === 'en' && plan.benefitsEn && plan.benefitsEn.length > 0
                ? plan.benefitsEn
                : plan.benefits || [];

            return (
              <div
                key={plan.id}
                className={`bg-white dark:bg-[#111827] rounded-xl p-4 border flex flex-col gap-3 ${
                  plan.featured
                    ? 'border-[#0F4C81] dark:border-sky-400 ring-1 ring-[#0F4C81]/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-slate-400">#{idx + 1}</span>
                      <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white truncate">
                        {lang === 'en' ? plan.nameEn : plan.name}
                      </h3>
                    </div>
                    {plan.badge && (
                      <span className="text-[11px] font-semibold text-[#C86428] dark:text-[#E89B6C]">
                        {lang === 'en' ? plan.badgeEn : plan.badge}
                      </span>
                    )}
                  </div>
                  {plan.featured && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      <Star className="w-3 h-3 fill-current" />
                      {lang === 'vi' ? 'Nổi bật' : 'Featured'}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="font-mono text-xl font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                    {formatCurrencyVND(plan.price)}
                  </span>
                  <span className="text-xs text-slate-500">
                    / {lang === 'en' ? plan.durationLabelEn : plan.durationLabel}
                  </span>
                </div>

                {plan.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {lang === 'en' ? plan.descriptionEn : plan.description}
                  </p>
                )}

                {list.length > 0 && (
                  <ul className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800/80 flex-1">
                    {list.map((b, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[11.5px] text-slate-700 dark:text-slate-300 leading-snug">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="pt-2.5 mt-auto border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || idx === 0}
                      onClick={() => void handleMovePlan(idx, -1)}
                      className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || idx === plans.length - 1}
                      onClick={() => void handleMovePlan(idx, 1)}
                      className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isDeleting ? (
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeletePlan(plan.id)}
                        className="px-2.5 py-1 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer disabled:opacity-50"
                      >
                        {lang === 'vi' ? 'Xác nhận xóa' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {lang === 'vi' ? 'Hủy' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(plan)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        {lang === 'vi' ? 'Sửa' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(plan.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        {lang === 'vi' ? 'Xóa' : 'Delete'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Plan Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmitPlan}
            className="w-full max-w-xl max-h-[90vh] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                {editingId
                  ? lang === 'vi'
                    ? 'Chỉnh sửa gói cước'
                    : 'Edit Plan'
                  : lang === 'vi'
                    ? 'Thêm gói cước mới'
                    : 'Create Pricing Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Tên gói cước *' : 'Plan Name *'}</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Gói 6 tháng / Gói trọn kỳ thi"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Tên tiếng Anh (tùy chọn)' : 'English Name (optional)'}</span>
                  <input
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="e.g. 6-Month Plan"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Giá tiền (VNĐ) *' : 'Price (VND) *'}</span>
                  <input
                    required
                    type="number"
                    min={0}
                    step={1000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Thời hạn hiển thị *' : 'Duration Label *'}</span>
                  <input
                    required
                    value={durationLabel}
                    onChange={(e) => setDurationLabel(e.target.value)}
                    placeholder="VD: 180 ngày / Trọn kỳ thi"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Nhãn ngắn (tùy chọn)' : 'Short Badge (optional)'}</span>
                  <input
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="VD: Phổ biến / Ưu đãi / Mới"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Thời hạn (EN, tùy chọn)' : 'Duration (EN, optional)'}</span>
                  <input
                    value={durationLabelEn}
                    onChange={(e) => setDurationLabelEn(e.target.value)}
                    placeholder="e.g. 180 days"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
              </div>

              <label className="block space-y-1 font-medium">
                <span>{lang === 'vi' ? 'Mô tả ngắn gọn' : 'Short Description'}</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="VD: Phù hợp thí sinh ôn tập cả vòng 1 và vòng 2 chuyên ngành."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </label>

              {/* Per-Plan Benefits Editor */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  {lang === 'vi'
                    ? `Quyền lợi riêng của gói này (${planBenefits.filter((b) => b.trim()).length}/8)`
                    : `Benefits included in this plan (${planBenefits.filter((b) => b.trim()).length}/8)`}
                </p>

                <div className="space-y-1.5">
                  {planBenefits.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">✓</span>
                      <input
                        value={line}
                        onChange={(e) =>
                          setPlanBenefits((prev) =>
                            prev.map((val, i) => (i === idx ? e.target.value : val))
                          )
                        }
                        maxLength={140}
                        placeholder={
                          lang === 'vi'
                            ? 'VD: Mở khóa toàn bộ đề thi trong 90 ngày'
                            : 'e.g. Unlock all exams for 90 days'
                        }
                        className="flex-1 px-3 py-1.5 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPlanBenefits((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded-md text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {planBenefits.length < 8 && (
                  <div className="flex items-center gap-2">
                    <input
                      value={newBenefitLine}
                      onChange={(e) => setNewBenefitLine(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addBenefitLine();
                        }
                      }}
                      maxLength={140}
                      placeholder={
                        lang === 'vi'
                          ? 'Nhập quyền lợi rồi bấm Thêm...'
                          : 'Add a benefit...'
                      }
                      className="flex-1 px-3 py-1.5 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={addBenefitLine}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {lang === 'vi' ? 'Thêm' : 'Add'}
                    </button>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="font-medium text-emerald-900 dark:text-emerald-200">
                  {lang === 'vi'
                    ? 'Đánh dấu gói nổi bật (viền xanh & nút đậm)'
                    : 'Highlight as featured plan'}
                </span>
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0 bg-slate-50 dark:bg-[#0B1220]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0F4C81] hover:bg-[#0B3C66] text-white cursor-pointer disabled:opacity-50"
              >
                {busy
                  ? lang === 'vi'
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : editingId
                    ? lang === 'vi'
                      ? 'Lưu thay đổi'
                      : 'Save Changes'
                    : lang === 'vi'
                      ? 'Thêm gói cước'
                      : 'Create Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
