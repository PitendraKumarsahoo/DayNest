import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center justify-center gap-2 rounded-xl dn-brand-gradient px-4 py-2.5 text-[14px] font-semibold text-white hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
      >
        <Download className="h-4 w-4" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200/80 dark:border-[#4385FF]/25 bg-[#E8EEFF] dark:bg-[#1B2745] px-4 py-2.5 text-[14px] font-semibold text-[#171A3A] dark:text-slate-100 hover:bg-[#DCE8FF] dark:hover:bg-[#233258] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Share className="h-4 w-4" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
            <div className="dn-modal-enter w-full max-w-sm rounded-2xl border border-indigo-200 dark:border-[#4385FF]/25 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-[18px] font-semibold text-[#171A3A] dark:text-white">
                  Install DayNest on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745]"
                  aria-label="Close guide"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
                <li>1. Tap the Share button in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and select Add to Home Screen.</li>
                <li>3. Tap Add to launch DayNest in standalone mode.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl dn-brand-gradient py-3 text-[15px] font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 md:bottom-4 z-50 flex items-center gap-2 rounded-xl border border-[#FFBC55]/45 bg-[#D97706] px-4 py-2.5 text-[13.5px] sm:text-[14px] font-medium text-white shadow-lg"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Offline — Cached data shown. Changes require connection to sync.</span>
    </div>
  );
};
