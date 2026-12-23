import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  UserPlus,
  X,
} from 'lucide-react';
import type { Language } from '../types';

export type AuthModalMode = 'login' | 'register' | 'reset';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  lang: Language;
  authLoading: boolean;
  authError: string | null;
  onClose: () => void;
  onClearError: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (displayName: string, email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<boolean>;
}

const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'register',
  lang,
  authLoading,
  authError,
  onClose,
  onClearError,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setLocalError(null);
      setResetSent(false);
      onClearError();
    } else {
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    }
  }, [open, initialMode, onClearError]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !authLoading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, authLoading, onClose]);

  if (!open) return null;

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setLocalError(null);
    setResetSent(false);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSent(false);
    onClearError();

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setLocalError(
        lang === 'vi'
          ? 'Vui lòng nhập địa chỉ email hợp lệ.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (mode === 'reset') {
      const ok = await onResetPassword(cleanEmail);
      if (ok) {
        setResetSent(true);
      }
      return;
    }

    if (password.length < 6) {
      setLocalError(
        lang === 'vi'
          ? 'Mật khẩu phải có ít nhất 6 ký tự.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    if (mode === 'register') {
      const cleanName = displayName.trim();
      if (cleanName.length < 2) {
        setLocalError(
          lang === 'vi'
            ? 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).'
            : 'Please enter your full name (at least 2 characters).'
        );
        return;
      }
      if (password !== confirmPassword) {
        setLocalError(
          lang === 'vi'
            ? 'Mật khẩu nhập lại không khớp.'
            : 'Passwords do not match.'
        );
        return;
      }
      await onEmailSignUp(cleanName, cleanEmail, password);
      return;
    }

    await onEmailSignIn(cleanEmail, password);
  };

  const displayError = localError || authError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !authLoading) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top bar */}
        <div className="bg-[#1E3A5F] dark:bg-[#0F1E33] px-5 py-4 flex items-center justify-between gap-3 text-white">
          <div className="min-w-0">
            <h2 id="auth-modal-title" className="font-display text-lg font-bold tracking-tight">
              {mode === 'register'
                ? lang === 'vi' ? 'Đăng ký thành viên' : 'Create Account'
                : mode === 'reset'
                  ? lang === 'vi' ? 'Khôi phục mật khẩu' : 'Reset Password'
                  : lang === 'vi' ? 'Đăng nhập thành viên' : 'Member Sign In'}
            </h2>
            <p className="text-xs text-sky-100 mt-0.5">
              {mode === 'register'
                ? lang === 'vi'
                  ? 'Chọn đăng ký nhanh bằng Google hoặc Email & mật khẩu tự chọn.'
                  : 'Register with Google or your own email and password.'
                : mode === 'reset'
                  ? lang === 'vi'
                    ? 'Nhận liên kết đặt lại mật khẩu qua hộp thư email.'
                    : 'Receive a password reset link via email.'
                  : lang === 'vi'
                    ? 'Lưu lịch sử thi và mở khoá toàn bộ đề thi trả phí.'
                    : 'Save attempt history and unlock all paid exams.'}
            </p>
          </div>
          <button
            type="button"
            disabled={authLoading}
            onClick={onClose}
            aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode switch tabs */}
        {mode !== 'reset' && (
          <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-sm">
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2.5 inline-flex items-center justify-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#172033] text-[#0F4C81] dark:text-sky-300 border-b-2 border-[#0F4C81] dark:border-sky-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              {lang === 'vi' ? 'Đăng ký' : 'Register'}
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2.5 inline-flex items-center justify-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#172033] text-[#0F4C81] dark:text-sky-300 border-b-2 border-[#0F4C81] dark:border-sky-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" />
              {lang === 'vi' ? 'Đăng nhập' : 'Sign In'}
            </button>
          </div>
        )}

        <div className="p-5 sm:p-6 space-y-4">
          {displayError && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs sm:text-sm text-red-800 dark:text-red-200 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {resetSent && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {lang === 'vi'
                  ? 'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư đến hoặc thư rác.'
                  : 'If an account matches this email, a password reset link has been sent. Check your inbox or spam folder.'}
              </span>
            </div>
          )}

          {/* Option 1: Google */}
          {mode !== 'reset' && (
            <>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {lang === 'vi' ? 'Cách 1 · Tài khoản Google' : 'Option 1 · Google Account'}
                </p>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void onGoogleSignIn()}
                  className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <GoogleMark className="w-4 h-4 shrink-0" />
                  <span>
                    {mode === 'register'
                      ? lang === 'vi' ? 'Đăng ký bằng Google' : 'Sign up with Google'
                      : lang === 'vi' ? 'Đăng nhập bằng Google' : 'Sign in with Google'}
                  </span>
                </button>
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
                <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
                  {lang === 'vi' ? 'Cách 2 · Email & mật khẩu' : 'Option 2 · Email & password'}
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
              </div>
            </>
          )}

          {/* Option 2: Email & Password */}
          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {mode === 'register' && (
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                <span>{lang === 'vi' ? 'Họ và tên' : 'Full Name'}</span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={lang === 'vi' ? 'Ví dụ: Nguyễn Văn An' : 'e.g. Nguyen Van An'}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30 dark:focus:ring-sky-400/30"
                />
              </label>
            )}

            <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-200">
              <span>{lang === 'vi' ? 'Địa chỉ Email' : 'Email Address'}</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  maxLength={200}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@email.com"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30 dark:focus:ring-sky-400/30"
                />
              </div>
            </label>

            {mode !== 'reset' && (
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                <span className="flex items-center justify-between gap-2">
                  <span>{lang === 'vi' ? 'Mật khẩu' : 'Password'}</span>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      {lang === 'vi' ? 'Quên mật khẩu?' : 'Forgot password?'}
                    </button>
                  )}
                </span>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register'
                        ? lang === 'vi' ? 'Tự chọn tối thiểu 6 ký tự' : 'Minimum 6 characters'
                        : lang === 'vi' ? 'Nhập mật khẩu' : 'Enter password'
                    }
                    className="w-full pl-9 pr-10 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30 dark:focus:ring-sky-400/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="p-1 text-slate-400 hover:text-[#0F4C81] dark:hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>
            )}

            {mode === 'register' && (
              <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                <span>{lang === 'vi' ? 'Nhập lại mật khẩu' : 'Confirm Password'}</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={lang === 'vi' ? 'Nhập lại đúng mật khẩu vừa chọn' : 'Re-enter your password'}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30 dark:focus:ring-sky-400/30"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 px-4 text-sm font-bold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {authLoading
                ? lang === 'vi' ? 'Đang xử lý...' : 'Please wait...'
                : mode === 'register'
                  ? lang === 'vi' ? 'Tạo tài khoản bằng Email' : 'Create Email Account'
                  : mode === 'reset'
                    ? lang === 'vi' ? 'Gửi liên kết đặt lại mật khẩu' : 'Send Reset Link'
                    : lang === 'vi' ? 'Đăng nhập bằng Email' : 'Sign in with Email'}
            </button>
          </form>

          {/* Footer mode link */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
            {mode === 'register' ? (
              <>
                {lang === 'vi' ? 'Đã có tài khoản? ' : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {lang === 'vi' ? 'Đăng nhập ngay' : 'Sign in'}
                </button>
              </>
            ) : mode === 'reset' ? (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
              >
                {lang === 'vi' ? '← Quay lại đăng nhập' : '← Back to sign in'}
              </button>
            ) : (
              <>
                {lang === 'vi' ? 'Chưa có tài khoản? ' : "Don't have an account? "}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {lang === 'vi' ? 'Đăng ký thành viên mới' : 'Create an account'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
