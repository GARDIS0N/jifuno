import React from 'react';

export interface CoinIconProps {
  size?: number | string;
  className?: string;
  color?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}

/**
 * Reusable vector CoinIcon component (src/components/common/CoinIcon.tsx)
 *
 * Replaces the Unicode 13 coin emoji (U+1FA99) which renders as a missing-glyph
 * box (□) on older Windows and budget Android phones.
 *
 * - Accepts a `size` prop (defaults to 16).
 * - Inherits text colour by default (`currentColor`), or accepts an explicit `color` prop.
 * - Carries `aria-label="coin"` when semantic (default) or `aria-hidden="true"` when decorative.
 */
export const CoinIcon: React.FC<CoinIconProps> = ({
  size = 16,
  className = '',
  color,
  'aria-label': ariaLabel = 'coin',
  'aria-hidden': ariaHidden
}) => {
  const isDecorative = ariaHidden === true || ariaHidden === 'true';
  const fillCircle = color || '#FFB800';
  const strokeCircle = color ? 'currentColor' : '#D97706';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 align-[-0.15em] ${className}`}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : ariaLabel}
      aria-hidden={isDecorative ? 'true' : undefined}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill={fillCircle}
        stroke={strokeCircle}
        strokeWidth="2"
      />
      <circle
        cx="12"
        cy="12"
        r="7.2"
        stroke={strokeCircle}
        strokeWidth="1.2"
        strokeDasharray="2.5 1.5"
      />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fontSize="11"
        fontWeight="900"
        fill="#78350F"
        fontFamily="'Lilita One', 'Fredoka', 'Rubik', sans-serif"
      >
        J
      </text>
    </svg>
  );
};

export default CoinIcon;
