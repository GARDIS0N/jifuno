import React from 'react';
import { Check, X } from 'lucide-react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

export type OptionCardState = 'default' | 'hover' | 'selected' | 'correct' | 'wrong';

export interface OptionCardProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: React.ReactNode;
  state?: OptionCardState;
  grade?: GradeTheme | string | null;
  /** Optional leading letter badge (e.g. 'A', 'B', '1') or icon */
  leading?: React.ReactNode;
  /** Optional subtitle below the main label */
  subtitle?: React.ReactNode;
  /** Optional trailing custom content (shown before status tick/cross) */
  trailing?: React.ReactNode;
}

/**
 * Duolingo-style tactile answer/choice card (Stage 7A).
 * - White card with 2px border and 4px bottom edge (border-b-[5px]).
 * - States: default, hover, selected (light blue), correct (light green + tick), wrong (light red + cross).
 * - Never relies on colour alone: correct and wrong states always render tick/cross icons + sr-only status text.
 * - No gradients, no blur, no glow shadows.
 */
export const OptionCard: React.FC<OptionCardProps> = ({
  children,
  state = 'default',
  grade = '3',
  leading,
  subtitle,
  trailing,
  disabled = false,
  className = '',
  style,
  type = 'button',
  ...rest
}) => {
  const tokens = getGradeUiTokens(grade);

  let bg = tokens.neutralBg;
  let border = tokens.neutralBorder;
  let edge = tokens.neutralEdge;
  let text = tokens.neutralText;
  let subText = tokens.cardMutedText;

  if (state === 'hover') {
    bg = tokens.neutralBg;
    border = tokens.selectedBorder;
    edge = tokens.selectedEdge;
    text = tokens.neutralText;
  } else if (state === 'selected') {
    bg = tokens.selectedBg;
    border = tokens.selectedBorder;
    edge = tokens.selectedEdge;
    text = tokens.selectedText;
    subText = tokens.selectedText;
  } else if (state === 'correct') {
    bg = tokens.correctBg;
    border = tokens.correctBorder;
    edge = tokens.correctEdge;
    text = tokens.correctText;
    subText = tokens.correctText;
  } else if (state === 'wrong') {
    bg = tokens.wrongBg;
    border = tokens.wrongBorder;
    edge = tokens.wrongEdge;
    text = tokens.wrongText;
    subText = tokens.wrongText;
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: bg,
    color: text,
    borderTopColor: border,
    borderLeftColor: border,
    borderRightColor: border,
    borderBottomColor: edge,
    minHeight: tokens.minTouchTarget,
    fontFamily: 'var(--font-body)',
    ...style
  };

  return (
    <button
      type={type}
      disabled={disabled}
      aria-pressed={state === 'selected' || state === 'correct' ? true : undefined}
      style={cardStyle}
      className={[
        'w-full min-h-[56px] px-4 py-3.5 rounded-[16px]',
        'border-2 border-b-[5px] text-left',
        'flex items-center justify-between gap-3',
        'transition-transform duration-100 select-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        disabled
          ? 'cursor-default'
          : 'cursor-pointer hover:brightness-[0.98] active:translate-y-[3px] active:border-b-[2px] motion-reduce:transition-none motion-reduce:active:translate-y-0',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {leading && (
          <span
            className="inline-flex items-center justify-center shrink-0 min-w-[32px] min-h-[32px] rounded-[10px] border-2 font-extrabold text-sm"
            style={{
              borderTopColor: border,
              borderLeftColor: border,
              borderRightColor: border,
              borderBottomColor: border,
              color: text,
              backgroundColor: state === 'default' || state === 'hover' ? tokens.neutralBg : bg
            }}
          >
            {leading}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="font-bold text-[16px] leading-snug break-words">{children}</div>
          {subtitle && (
            <div className="text-[13px] font-semibold leading-snug mt-0.5 break-words" style={{ color: subText }}>
              {subtitle}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {trailing}
        {state === 'correct' && (
          <span
            className="inline-flex items-center justify-center w-7 h-7 rounded-full"
            style={{ backgroundColor: tokens.correctBorder, color: '#0A2E1A' }}
            aria-label="Correct answer"
          >
            <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
          </span>
        )}
        {state === 'wrong' && (
          <span
            className="inline-flex items-center justify-center w-7 h-7 rounded-full"
            style={{ backgroundColor: tokens.wrongBorder, color: '#4A2200' }}
            aria-label="Incorrect answer"
          >
            <X className="w-4 h-4 stroke-[3]" aria-hidden="true" />
          </span>
        )}
      </div>
    </button>
  );
};

export default OptionCard;
