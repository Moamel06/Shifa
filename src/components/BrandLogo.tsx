import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  darkSurface?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  darkSurface = false,
}) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-700 to-emerald-950 shadow-md shadow-emerald-900/20 ring-1 ring-amber-400/30">
        <svg viewBox="0 0 40 40" className="h-6 w-6" fill="none">
          <polygon
            points="20,4 24.5,15.5 36,20 24.5,24.5 20,36 15.5,24.5 4,20 15.5,15.5"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="20,4 24.5,15.5 36,20 24.5,24.5 20,36 15.5,24.5 4,20 15.5,15.5"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinejoin="round"
            transform="rotate(45 20 20)"
          />
          <circle cx="20" cy="20" r="3.2" fill="#fbbf24" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-baseline gap-2">
            <span
              className={`text-lg font-extrabold tracking-tight ${
                darkSurface ? 'text-white' : 'text-emerald-950 dark:text-amber-50'
              }`}
            >
              Shifa
            </span>
            <span
              className={`arabic-inline text-base font-bold ${
                darkSurface ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              شِفَاء
            </span>
          </div>
          <p
            className={`text-[11px] font-medium ${
              darkSurface
                ? 'text-emerald-200/80'
                : 'text-stone-500 dark:text-emerald-200/70'
            }`}
          >
            Modern Standaard Arabisch
          </p>
        </div>
      )}
    </div>
  );
};
