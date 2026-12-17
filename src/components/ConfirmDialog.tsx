import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { secondaryBtnCls } from './ui/Primitives';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  destructive = true,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="dn-modal-enter w-full max-w-md rounded-2xl border border-indigo-200/80 dark:border-[#4385FF]/25 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                destructive
                  ? 'bg-[#F47BAE]/20 text-[#BE185D] dark:text-[#F47BAE]'
                  : 'bg-[#4385FF]/20 text-[#2563EB] dark:text-[#4385FF]'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-[18px] font-semibold text-[#171A3A] dark:text-white">
                {title}
              </h3>
              <p className="mt-1.5 text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745] cursor-pointer"
            aria-label="Close confirmation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className={secondaryBtnCls}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-xl px-5 py-2.5 text-[15px] font-semibold text-white active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 ${
              destructive
                ? 'bg-gradient-to-r from-[#E11D48] to-[#F43F5E] hover:opacity-95'
                : 'dn-brand-gradient hover:opacity-95'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
