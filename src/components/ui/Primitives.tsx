import React from 'react';

export const inputBaseCls =
  'w-full rounded-xl border border-indigo-200/90 dark:border-[#4385FF]/28 bg-[#F7F8FF] dark:bg-[#1B2745] px-4 py-3 text-[15px] text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all duration-150 focus:border-[#4385FF] focus:bg-white dark:focus:bg-[#1B2745] focus:ring-2 focus:ring-[#4385FF]/22 focus:outline-none';

export const compactInputCls =
  'w-full rounded-xl border border-indigo-200/90 dark:border-[#4385FF]/28 bg-[#F7F8FF] dark:bg-[#1B2745] px-3.5 py-2.5 text-[14px] text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all duration-150 focus:border-[#4385FF] focus:bg-white dark:focus:bg-[#1B2745] focus:ring-2 focus:ring-[#4385FF]/22 focus:outline-none';

export const labelBaseCls =
  'block text-[14px] font-semibold text-[#1E2548] dark:text-slate-200 mb-2';

export const secondaryBtnCls =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200/95 dark:border-[#4385FF]/30 bg-[#E8EEFF] dark:bg-[#1B2745] px-4.5 py-2.5 text-[15px] font-semibold text-[#171A3A] dark:text-slate-100 shadow-xs hover:bg-[#DCE8FF] dark:hover:bg-[#233258] active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0';

export const surfaceCardCls =
  'rounded-2xl border border-indigo-200/75 dark:border-[#4385FF]/20 bg-[#E8EEFF]/92 dark:bg-[#141D36] shadow-[0_8px_24px_-10px_rgba(23,26,58,0.13)] dark:shadow-[0_16px_38px_-16px_rgba(0,0,0,0.68)]';

export const tintedSurfaceCls = {
  blue: 'rounded-2xl border border-[#4385FF]/28 dark:border-[#4385FF]/30 bg-gradient-to-br from-[#DCE8FF] via-[#E4ECFF] to-[#EEF0FF] dark:from-[#141D36] dark:via-[#162246] dark:to-[#1B2745] shadow-[0_12px_30px_-14px_rgba(37,99,235,0.22)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.72)]',
  teal: 'rounded-2xl border border-[#21C9AC]/38 dark:border-[#21C9AC]/30 bg-gradient-to-br from-[#D5F5ED] via-[#DEF7F1] to-[#E8EEFF] dark:from-[#102937] dark:via-[#13233A] dark:to-[#141D36] shadow-[0_12px_30px_-14px_rgba(13,148,136,0.22)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.72)]',
  amber: 'rounded-2xl border border-[#FFBC55]/48 dark:border-[#FFBC55]/30 bg-gradient-to-br from-[#FFF0D3] via-[#FFF4DF] to-[#FFE9C7] dark:from-[#261E24] dark:via-[#1E1C2E] dark:to-[#141D36] shadow-[0_12px_30px_-14px_rgba(217,119,6,0.22)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.72)]',
  violet: 'rounded-2xl border border-[#9B72FF]/38 dark:border-[#9B72FF]/30 bg-gradient-to-br from-[#EDE2FF] via-[#F2EAFF] to-[#E8EEFF] dark:from-[#1C1A3D] dark:via-[#1A1D40] dark:to-[#141D36] shadow-[0_12px_30px_-14px_rgba(124,58,237,0.22)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.72)]',
  pink: 'rounded-2xl border border-[#F47BAE]/40 dark:border-[#F47BAE]/30 bg-gradient-to-br from-[#FFE2F0] via-[#FFEBF4] to-[#EDE2FF] dark:from-[#281734] dark:via-[#20183A] dark:to-[#141D36] shadow-[0_12px_30px_-14px_rgba(219,39,119,0.20)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.72)]',
};

export const PageHeaderCard: React.FC<{
  icon: React.ReactNode;
  iconBgCls?: string;
  title: string;
  subtitle: React.ReactNode;
  headerGradientCls: string;
  borderCls?: string;
  actions?: React.ReactNode;
}> = ({
  icon,
  title,
  subtitle,
  headerGradientCls,
  actions,
}) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br ${headerGradientCls} p-6 sm:p-7 lg:p-8 text-white shadow-[0_18px_42px_-14px_rgba(23,26,58,0.36)] flex flex-col sm:flex-row sm:items-center justify-between gap-5`}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/12 blur-2xl"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/3 -bottom-12 h-36 w-36 rounded-full bg-white/10 blur-2xl"
    />
    <div className="relative flex items-start sm:items-center gap-4 min-w-0">
      <span className="flex h-12 w-12 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-2xl bg-white/18 border border-white/25 text-white backdrop-blur-sm shadow-xs">
        {icon}
      </span>
      <div className="min-w-0">
        <h1 className="font-heading text-2xl sm:text-[26px] lg:text-[28px] font-semibold tracking-tight text-white leading-tight">
          {title}
        </h1>
        <p className="mt-1.5 text-[14px] sm:text-[15px] text-white/90 leading-relaxed">
          {subtitle}
        </p>
      </div>
    </div>
    {actions && <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </div>
);

export const EmptyStateCard: React.FC<{
  icon: React.ReactNode;
  iconContainerCls: string;
  surfaceCls?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, iconContainerCls, surfaceCls, title, description, action }) => (
  <div className={`${surfaceCls ?? surfaceCardCls} border-dashed p-10 sm:p-12 text-center`}>
    <div
      className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${iconContainerCls} shadow-sm`}
    >
      {icon}
    </div>
    <h2 className="mt-4 font-heading text-[20px] font-semibold text-[#171A3A] dark:text-white">
      {title}
    </h2>
    <p className="mx-auto mt-2 max-w-md text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-6 flex justify-center">{action}</div>}
  </div>
);

export const ProgressTrack: React.FC<{
  value: number;
  barCls: string;
  trackCls?: string;
  heightCls?: string;
}> = ({
  value,
  barCls,
  trackCls = 'bg-slate-900/10 dark:bg-[#1B2745]',
  heightCls = 'h-2.5',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full rounded-full overflow-hidden ${trackCls} ${heightCls}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ease-out ${barCls}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
