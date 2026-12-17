import React from 'react';

interface DayNestLogoProps {
  compact?: boolean;
  showWordmark?: boolean;
  onDarkSurface?: boolean;
}

export const DayNestLogo: React.FC<DayNestLogoProps> = ({
  compact = false,
  showWordmark = true,
  onDarkSurface = false,
}) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 36 36"
        className={compact ? 'h-7 w-7 shrink-0' : 'h-8 w-8 shrink-0'}
        fill="none"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="10" fill="url(#dnBg)" />
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="9.25"
          stroke="url(#dnStroke)"
          strokeOpacity="0.85"
          strokeWidth="1.5"
        />
        <path
          d="M10.5 11.2C10.5 10.0954 11.3954 9.2 12.5 9.2H17.4C22.4258 9.2 26.5 13.2742 26.5 18.3C26.5 23.3258 22.4258 27.4 17.4 27.4H12.5C11.3954 27.4 10.5 26.5046 10.5 25.4V11.2Z"
          fill="url(#dnBrand)"
        />
        <path
          d="M14.6 13.9H17.3C19.6748 13.9 21.6 15.8252 21.6 18.2C21.6 20.5748 19.6748 22.5 17.3 22.5H14.6V13.9Z"
          fill="#171A3A"
        />
        <circle cx="25.2" cy="11" r="2.5" fill="#21C9AC" />
        <defs>
          <linearGradient id="dnBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#171A3A" />
            <stop offset="1" stopColor="#2A2F66" />
          </linearGradient>
          <linearGradient id="dnBrand" x1="10.5" y1="9.2" x2="26.5" y2="27.4" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4385FF" />
            <stop offset="0.55" stopColor="#9B72FF" />
            <stop offset="1" stopColor="#F47BAE" />
          </linearGradient>
          <linearGradient id="dnStroke" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4385FF" />
            <stop offset="0.5" stopColor="#21C9AC" />
            <stop offset="1" stopColor="#F47BAE" />
          </linearGradient>
        </defs>
      </svg>
      {showWordmark && (
        <span
          className={`font-heading text-[20px] font-bold tracking-tight ${
            onDarkSurface ? 'text-white' : 'text-[#171A3A] dark:text-white'
          }`}
        >
          DayNest
        </span>
      )}
    </span>
  );
};
