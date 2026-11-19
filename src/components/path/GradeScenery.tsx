import React from 'react';
import { GradeTheme, normalizeGrade } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

export interface GradeSceneryProps {
  grade?: GradeTheme | string | null;
  className?: string;
}

/**
 * Lightweight inline SVG background scenery per grade theme (Prompt 9).
 * Uses theme tokens so switching grades immediately shifts mood and contrast,
 * keeping every SVG well under 10 KB for low-end phones.
 */
export const GradeScenery: React.FC<GradeSceneryProps> = ({ grade = '3', className = '' }) => {
  const g = normalizeGrade(grade);
  const tokens = getGradeUiTokens(g);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden rounded-[24px] ${className}`}
    >
      <svg
        viewBox="0 0 600 420"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full opacity-25"
      >
        {/* Horizon base */}
        <rect x="0" y="340" width="600" height="80" fill={tokens.surfaceBg} />

        {g === '3' && (
          <>
            {/* Grade 3: Savannah Sunrise, acacia trees & waterhole */}
            <circle cx="485" cy="92" r="54" fill={tokens.primary} opacity="0.55" />
            <circle cx="485" cy="92" r="76" fill={tokens.accent1} opacity="0.22" />
            <path d="M0 340 Q150 285 320 330 T600 320 L600 420 L0 420 Z" fill={tokens.primary} opacity="0.3" />
            {/* Acacia tree */}
            <rect x="82" y="255" width="12" height="88" rx="4" fill={tokens.headingText} opacity="0.55" />
            <ellipse cx="88" cy="252" rx="64" ry="18" fill={tokens.accent1} opacity="0.65" />
            <ellipse cx="64" cy="242" rx="34" ry="12" fill={tokens.accent1} opacity="0.5" />
            {/* Waterhole */}
            <ellipse cx="420" cy="378" rx="115" ry="20" fill={tokens.accent1} opacity="0.6" />
          </>
        )}

        {g === '4' && (
          <>
            {/* Grade 4: Twilight Market, stars, stalls & matatu stage */}
            <circle cx="510" cy="68" r="24" fill={tokens.primary} opacity="0.7" />
            <circle cx="90" cy="64" r="4" fill={tokens.primary} opacity="0.7" />
            <circle cx="170" cy="48" r="3" fill={tokens.accent1} opacity="0.7" />
            <circle cx="320" cy="78" r="4" fill={tokens.primary} opacity="0.65" />
            <circle cx="410" cy="52" r="3" fill={tokens.accent2} opacity="0.7" />
            {/* Market stall canopy */}
            <rect x="40" y="270" width="160" height="72" rx="8" fill={tokens.accent2} opacity="0.32" />
            <path d="M30 270 L120 228 L210 270 Z" fill={tokens.primary} opacity="0.55" />
            {/* Matatu stage silhouette */}
            <rect x="370" y="280" width="170" height="58" rx="14" fill={tokens.accent1} opacity="0.4" />
            <rect x="388" y="294" width="42" height="20" rx="4" fill={tokens.pageBg} opacity="0.7" />
            <rect x="440" y="294" width="42" height="20" rx="4" fill={tokens.pageBg} opacity="0.7" />
            <circle cx="408" cy="340" r="14" fill={tokens.headingText} opacity="0.6" />
            <circle cx="504" cy="340" r="14" fill={tokens.headingText} opacity="0.6" />
          </>
        )}

        {g === '5' && (
          <>
            {/* Grade 5: Rift Valley escarpment, terraced farms & highland forests */}
            <path d="M0 320 L140 190 L280 280 L430 165 L600 295 L600 420 L0 420 Z" fill={tokens.accent2} opacity="0.32" />
            <path d="M0 355 Q190 295 360 345 T600 330 L600 420 L0 420 Z" fill={tokens.primary} opacity="0.28" />
            {/* Forest pines */}
            <polygon points="95,215 65,320 125,320" fill={tokens.accent2} opacity="0.55" />
            <polygon points="145,235 118,325 172,325" fill={tokens.accent2} opacity="0.45" />
            {/* Farm rows */}
            <path d="M310 365 Q430 345 570 375" stroke={tokens.primary} strokeWidth="6" fill="none" opacity="0.45" />
            <path d="M300 388 Q430 368 580 398" stroke={tokens.accent1} strokeWidth="6" fill="none" opacity="0.4" />
          </>
        )}

        {g === '6' && (
          <>
            {/* Grade 6: Coast palms, Mt Kenya peak & Nairobi city skyline */}
            <path d="M180 340 L295 140 L410 340 Z" fill={tokens.accent1} opacity="0.3" />
            <path d="M262 198 L295 140 L328 198 L308 188 L295 202 L282 188 Z" fill={tokens.headingText} opacity="0.35" />
            {/* City skyline silhouettes */}
            <rect x="435" y="210" width="32" height="130" rx="4" fill={tokens.accent2} opacity="0.36" />
            <rect x="475" y="175" width="38" height="165" rx="4" fill={tokens.primary} opacity="0.32" />
            <rect x="520" y="232" width="34" height="108" rx="4" fill={tokens.accent1} opacity="0.36" />
            {/* Coastal palm */}
            <path d="M75 340 Q92 260 112 205" stroke={tokens.primary} strokeWidth="8" fill="none" opacity="0.55" />
            <path d="M112 205 Q72 185 52 212" stroke={tokens.accent1} strokeWidth="6" fill="none" opacity="0.55" />
            <path d="M112 205 Q150 185 168 216" stroke={tokens.accent1} strokeWidth="6" fill="none" opacity="0.55" />
            <path d="M0 372 Q120 356 240 374 T480 372 T600 378" stroke={tokens.accent1} strokeWidth="5" fill="none" opacity="0.45" />
          </>
        )}
      </svg>
    </div>
  );
};
