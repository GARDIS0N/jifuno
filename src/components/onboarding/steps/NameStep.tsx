import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import {
  FRIENDLY_NICKNAMES,
  validateChildNickname,
  getNicknameErrorMessage
} from '../../../utils/nicknameFilter.js';
import {
  Buddy,
  BuddyAccessory,
  BUDDY_META,
  getBuddyForGrade
} from '../../mascot/Buddy.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';

export interface NameStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  learnerName: string;
  buddyAccessory?: BuddyAccessory;
  language: 'en' | 'sw';
  onChangeName: (name: string) => void;
  onChangeAccessory?: (accessory: BuddyAccessory) => void;
  onConfirmName: (e?: React.FormEvent) => void;
  onSkipName: () => void;
}

const ACCESSORY_OPTIONS: Array<{ id: BuddyAccessory; labelEn: string; labelSw: string }> = [
  { id: 'none', labelEn: 'Classic', labelSw: 'Kawaida' },
  { id: 'scarf', labelEn: 'Scarf', labelSw: 'Skafu' },
  { id: 'cap', labelEn: 'Cap', labelSw: 'Kofia' },
  { id: 'sunglasses', labelEn: 'Shades', labelSw: 'Miwani' }
];

/**
 * Onboarding Chapter 2: Meet your buddy (Prompt 6).
 * - Chosen buddy says a short hello (Read Aloud plays automatically in Grade 3, on tap in 4-6).
 * - Child picks one accessory (scarf, cap, sunglasses) layered live onto the buddy.
 * - Child chooses from friendly nicknames or types a short one checked by validateChildNickname.
 */
export const NameStep: React.FC<NameStepProps> = ({
  gradeNum,
  learnerName,
  buddyAccessory = 'none',
  language,
  onChangeName,
  onChangeAccessory,
  onConfirmName,
  onSkipName
}) => {
  const tokens = getGradeUiTokens(gradeNum);
  const buddyId = getBuddyForGrade(gradeNum);
  const buddyMeta = BUDDY_META[buddyId];
  const [isSpeaking, setIsSpeaking] = useState(false);

  const greetingLine =
    language === 'sw'
      ? `Hujambo! Mimi ni ${buddyMeta.name}. Tutajifunza pamoja!`
      : `Jambo! I am ${buddyMeta.name}, your study buddy. Let's learn together!`;

  const speakGreeting = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(greetingLine);
      utterance.lang = language === 'sw' ? 'sw-KE' : 'en-KE';
      utterance.rate = gradeNum === '3' ? 0.85 : 0.95;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  }, [greetingLine, language, gradeNum]);

  useEffect(() => {
    if (gradeNum === '3') {
      speakGreeting();
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [gradeNum, speakGreeting]);

  const rawTrimmed = learnerName.trim();
  const validation = validateChildNickname(learnerName);
  const showError = rawTrimmed.length > 0 && !validation.valid;
  const canContinue = rawTrimmed.length > 0 && validation.valid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canContinue) return;
    onConfirmName(e);
  };

  return (
    <motion.div
      key="name-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      {/* Buddy Greeting + Read Aloud button */}
      <div className="flex flex-col items-center text-center gap-2">
        <Buddy
          character={buddyId}
          emotion="cheering"
          size={104}
          accessory={buddyAccessory}
        />

        <div
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            color: tokens.neutralText
          }}
          className="w-full rounded-2xl border-2 px-4 py-3 flex items-center justify-between gap-3 text-left"
        >
          <p className="text-sm sm:text-base font-bold leading-snug flex-1">
            {greetingLine}
          </p>
          <button
            type="button"
            onClick={speakGreeting}
            aria-label={language === 'sw' ? 'Sikiliza salamu' : 'Read buddy greeting aloud'}
            style={{
              backgroundColor: isSpeaking ? tokens.primary : tokens.surfaceBg,
              color: isSpeaking ? tokens.primaryText : tokens.headingText,
              borderColor: tokens.neutralBorder,
              minHeight: 48,
              minWidth: 48
            }}
            className="rounded-xl border-2 px-3 flex items-center justify-center gap-1.5 font-extrabold text-xs shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline">
              {language === 'sw' ? 'Sikia' : 'Read Aloud'}
            </span>
          </button>
        </div>
      </div>

      {/* Accessory Picker */}
      {onChangeAccessory && (
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: tokens.mutedText }}>
            {language === 'sw' ? `Chagua vazi la ${buddyMeta.name}` : `Pick an accessory for ${buddyMeta.name}`}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {ACCESSORY_OPTIONS.map((opt) => {
              const active = buddyAccessory === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeAccessory(opt.id)}
                  style={{
                    backgroundColor: active ? tokens.selectedBg : tokens.neutralBg,
                    borderColor: active ? tokens.selectedBorder : tokens.neutralBorder,
                    color: active ? tokens.selectedText : tokens.neutralText,
                    minHeight: 48
                  }}
                  className="rounded-xl border-2 px-2 py-2 text-xs font-extrabold cursor-pointer transition-transform active:translate-y-[1px]"
                >
                  {language === 'sw' ? opt.labelSw : opt.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Nickname Suggestions + Safe Short Input */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: tokens.mutedText }}>
            {language === 'sw' ? 'Chagua jina la utani' : 'Pick a fun nickname'}
          </div>
          <div className="flex flex-wrap gap-2">
            {FRIENDLY_NICKNAMES.map((nick) => {
              const active = rawTrimmed.toLowerCase() === nick.toLowerCase();
              return (
                <button
                  key={nick}
                  type="button"
                  onClick={() => onChangeName(nick)}
                  style={{
                    backgroundColor: active ? tokens.selectedBg : tokens.neutralBg,
                    borderColor: active ? tokens.selectedBorder : tokens.neutralBorder,
                    color: active ? tokens.selectedText : tokens.neutralText,
                    minHeight: 44
                  }}
                  className="px-3.5 py-1.5 rounded-full border-2 text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  {nick}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="learner-name" className="sr-only">
            {language === 'sw' ? 'Jina fupi la utani' : 'Choose a short nickname'}
          </label>
          <input
            id="learner-name"
            type="text"
            value={learnerName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder={language === 'sw' ? 'Au andika jina fupi (mfano: Simba)' : 'Or type a short nickname (e.g. Simba)'}
            maxLength={32}
            autoComplete="off"
            style={{
              backgroundColor: tokens.neutralBg,
              borderColor: showError
                ? tokens.wrongBorder
                : canContinue
                ? tokens.selectedBorder
                : tokens.neutralBorder,
              color: tokens.neutralText,
              minHeight: tokens.minTouchTarget
            }}
            className="w-full px-4 rounded-[16px] border-2 border-b-[4px] text-base sm:text-lg font-extrabold text-center focus:outline-none placeholder:opacity-60"
          />
          {showError && (
            <p
              role="alert"
              style={{
                backgroundColor: tokens.wrongBg,
                borderColor: tokens.wrongBorder,
                color: tokens.wrongText
              }}
              className="mt-2 px-3 py-2 rounded-xl border-2 text-xs font-extrabold text-left"
            >
              {getNicknameErrorMessage(validation.reason, language)}
            </p>
          )}
        </div>

        <ChunkyButton
          type="submit"
          grade={gradeNum}
          variant={canContinue ? 'primary' : 'disabled'}
          disabled={!canContinue}
        >
          {language === 'sw' ? 'Endelea' : 'Continue'}
        </ChunkyButton>

        <button
          type="button"
          onClick={onSkipName}
          style={{ color: tokens.mutedText }}
          className="w-full py-2 min-h-[48px] text-sm font-extrabold underline-offset-2 hover:underline cursor-pointer"
        >
          {language === 'sw' ? 'Ruka kwa sasa' : 'Skip for now'}
        </button>
      </form>
    </motion.div>
  );
};
