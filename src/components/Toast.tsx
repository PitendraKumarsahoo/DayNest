import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error';
  message: string;
}

export const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`dn-toast-enter pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[14px] sm:text-[15px] font-medium shadow-xl backdrop-blur-md transition-all ${
            toast.type === 'success'
              ? 'border-[#21C9AC]/45 bg-[#D5F5ED]/95 dark:bg-[#141D36]/95 text-[#0B2E28] dark:text-slate-100'
              : 'border-[#F47BAE]/45 bg-[#FFE2F0]/95 dark:bg-[#281734]/95 text-[#831843] dark:text-[#F9A8D4]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.type === 'success' ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#21C9AC]/25 text-[#0D9488] dark:text-[#21C9AC]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F47BAE]/25 text-[#BE185D] dark:text-[#F47BAE]">
                <AlertCircle className="h-4 w-4" />
              </span>
            )}
            <span className="truncate">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded-md p-1 opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
