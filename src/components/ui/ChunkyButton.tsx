import React from 'react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

export type ChunkyButtonVariant = 'primary' | 'secondary' | 'danger' | 'tryAgain' | 'success' | 'disabled';

export interface ChunkyButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: React.ReactNode;
  variant?: ChunkyButtonVariant;
  grade?: GradeTheme | string | null;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/**
 * Duolingo-style tactile chunky button (Stage 7A).
 * - 16px border radius, solid colour fill, 4px darker solid bottom edge.
 * - On press, shifts down 3px and shrinks the bottom edge (respects prefers-reduced-motion).
 * - Bold uppercase label, Nunito font, minimum 56px height.
 * - No gradients, no blur, no glow shadows.
 */
export const ChunkyButton: React.FC<ChunkyButtonProps> = ({
  children,
  variant = 'primary',
  grade = '3',
  fullWidth = true,
  disabled = false,
  leftIcon,
  rightIcon,
  className = '',
  style,
  type = 'button',
  ...rest
}) => {
  const tokens = getGradeUiTokens(grade);
  const isDisabled = disabled || variant === 'disabled';
  const effectiveVariant: ChunkyButtonVariant = isDisabled ? 'disabled' : variant;

  let bg = tokens.primary;
  let edge = tokens.primaryEdge;
  let border = tokens.primaryEdge;
  let text = tokens.primaryText;

  if (effectiveVariant === 'secondary') {
    bg = tokens.neutralBg;
    edge = tokens.neutralEdge;
    border = tokens.neutralBorder;
    text = tokens.neutralText;
  } else if (effectiveVariant === 'danger' || effectiveVariant === 'tryAgain') {
    bg = tokens.dangerBg;
    edge = tokens.dangerEdge;
    border = tokens.dangerEdge;
    text = tokens.dangerText;
  } else if (effectiveVariant === 'success') {
    bg = tokens.successBg;
    edge = tokens.successEdge;
    border = tokens.successEdge;
    text = tokens.successText;
  } else if (effectiveVariant === 'disabled') {
    bg = tokens.disabledBg;
    edge = tokens.disabledBorder;
    border = tokens.disabledBorder;
    text = tokens.disabledText;
  }

  const buttonStyle: React.CSSProperties = {
    backgroundColor: bg,
    color: text,
    borderTopColor: border,
    borderLeftColor: border,
    borderRightColor: border,
    borderBottomColor: isDisabled ? border : edge,
    minHeight: Math.max(56, tokens.minTouchTarget),
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-button, 16px)',
    ...style
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      style={buttonStyle}
      className={[
        'inline-flex items-center justify-center gap-2.5',
        'min-h-[56px] px-6 py-3.5 rounded-[16px]',
        'font-extrabold uppercase tracking-[0.04em] text-[16px] leading-tight',
        'border-2 transition-transform duration-100 select-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        isDisabled
          ? 'border-b-2 cursor-not-allowed'
          : 'border-b-[5px] cursor-pointer active:translate-y-[3px] active:border-b-[2px] motion-reduce:transition-none motion-reduce:active:translate-y-0',
        fullWidth ? 'w-full' : 'w-auto',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {leftIcon && <span className="inline-flex items-center shrink-0" aria-hidden="true">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="inline-flex items-center shrink-0" aria-hidden="true">{rightIcon}</span>}
    </button>
  );
};

export default ChunkyButton;
