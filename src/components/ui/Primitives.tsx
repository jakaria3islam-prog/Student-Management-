import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../../store/SmsContext';
import { useLanguage } from '../../i18n/LanguageContext';

export function Avatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const sizeClass = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-20 w-20 text-xl',
  }[size];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover object-top shrink-0 border border-[#E5E7F0] bg-[#EFEFFA]`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full shrink-0 flex items-center justify-center font-semibold bg-[#EFEFFA] text-[#231F6B] border border-[#E5E7F0]`}
      aria-hidden="true"
    >
      {initials || 'WK'}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141233]/45 backdrop-blur-[2px] no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white rounded-xl border border-[#E5E7F0] shadow-xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E5E7F0]">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[#141233] truncate">{title}</h2>
            {subtitle && <p className="text-xs text-[#5B5F7A] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#141233] hover:bg-[#F8F8FC] transition-colors shrink-0"
            aria-label={t('closeModal')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
}) {
  const { t } = useLanguage();
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[#5B5F7A] leading-relaxed">{description}</p>
      <div className="flex items-center justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-[#E5E7F0] text-[#141233] hover:bg-[#F8F8FC] transition-colors whitespace-nowrap"
        >
          {t('cancel')}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap"
        >
          {confirmLabel || t('confirmDelete')}
        </button>
      </div>
    </Modal>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  const { t } = useLanguage();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm no-print">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border bg-white shadow-lg text-sm ${
            toast.type === 'error'
              ? 'border-[#FECACA] text-[#991B1B]'
              : toast.type === 'info'
                ? 'border-[#E5E7F0] text-[#231F6B]'
                : 'border-[#BBF7D0] text-[#166534]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#DC2626]" />
          ) : toast.type === 'info' ? (
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#231F6B]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#16A34A]" />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="opacity-60 hover:opacity-100 shrink-0"
            aria-label={t('dismissNotification')}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-12 px-6 text-center">
      <h3 className="text-sm font-semibold text-[#141233]">{title}</h3>
      <p className="text-sm text-[#5B5F7A] mt-1 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-[#231F6B] text-white hover:bg-[#191650] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function StatusText({
  label,
  tone,
}: {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'indigo' | 'muted';
}) {
  const cls = {
    success: 'text-[#15803D]',
    warning: 'text-[#B45309]',
    danger: 'text-[#DC2626]',
    indigo: 'text-[#231F6B]',
    muted: 'text-[#5B5F7A]',
  }[tone];
  return <span className={`text-xs font-semibold ${cls} whitespace-nowrap`}>{label}</span>;
}

export const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-[#E5E7F0] bg-white text-[#141233] placeholder:text-[#8E93AE] focus:outline-none focus:ring-2 focus:ring-[#231F6B]/20 focus:border-[#231F6B] transition-colors';

export const labelCls = 'block text-xs font-medium text-[#5B5F7A] mb-1';

export const primaryBtnCls =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#F25C05] text-white hover:bg-[#D95104] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export const indigoBtnCls =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#231F6B] text-white hover:bg-[#191650] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export const secondaryBtnCls =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#E5E7F0] bg-white text-[#141233] hover:bg-[#F8F8FC] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer';
