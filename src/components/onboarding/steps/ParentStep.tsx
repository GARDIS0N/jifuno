import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { DEMO_MODE_ENABLED } from '../../../utils/demoMode.js';
import { springTransition } from '../../../utils/motion.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';

export type ParentSubStep = 'PHONE' | 'PIN' | 'CONSENT';
export type ParentConfirmationChoice = 'yes' | 'no' | null;

export interface ParentStepProps {
  language: 'en' | 'sw';
  parentSubStep: ParentSubStep;
  parentStepError: string | null;
  learnerName: string;
  parentPhone: string;
  isConfirmingPin: boolean;
  activePin: string;
  pinLength: number;
  isSubmitting: boolean;
  initialParentChoice?: ParentConfirmationChoice;
  onChangeLearnerName: (name: string) => void;
  onChangeParentPhone: (phone: string) => void;
  onPhoneContinue: (e?: React.FormEvent) => void;
  onPinDigit: (digit: string) => void;
  onPinBackspace: () => void;
  onParentSave: () => void;
  onFinishAsGuest: () => void;
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
}

export const ParentStep: React.FC<ParentStepProps> = ({
  language,
  parentSubStep,
  parentStepError,
  learnerName,
  parentPhone,
  isConfirmingPin,
  activePin,
  pinLength,
  isSubmitting,
  initialParentChoice = null,
  onChangeLearnerName,
  onChangeParentPhone,
  onPhoneContinue,
  onPinDigit,
  onPinBackspace,
  onParentSave,
  onFinishAsGuest,
  onNavigateLegal
}) => {
  const [parentChoice, setParentChoice] = useState<ParentConfirmationChoice>(initialParentChoice);

  useEffect(() => {
    if (parentSubStep !== 'CONSENT') {
      setParentChoice(initialParentChoice);
    }
  }, [parentSubStep, initialParentChoice]);

  return (
  <motion.div
    key={`parent-step-${parentSubStep}`}
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={springTransition}
    className="space-y-4"
  >
    <div className="bg-app-card border border-app-line rounded-2xl p-5 shadow-xl text-app-text space-y-4 font-sans">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-app-surface border border-app-line text-app-primary text-xs font-bold">
          <span>👨‍👩‍👧</span>
          <span>{language === 'sw' ? 'Sehemu ya Mzazi / Mlezi' : 'Parent / Guardian Zone'}</span>
        </div>
        <div
          className="flex items-center justify-center gap-1.5"
          aria-label={
            language === 'sw'
              ? `Hatua ${['PHONE', 'PIN', 'CONSENT'].indexOf(parentSubStep) + 1} kati ya 3`
              : `Step ${['PHONE', 'PIN', 'CONSENT'].indexOf(parentSubStep) + 1} of 3`
          }
        >
          {(['PHONE', 'PIN', 'CONSENT'] as ParentSubStep[]).map(s => (
            <span
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s === parentSubStep ? 'w-6 bg-app-primary' : 'w-1.5 bg-app-line'
              }`}
            />
          ))}
        </div>
      </div>

      {parentStepError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-error-soft border border-app-line text-error-soft-text text-xs font-bold flex items-center gap-2"
        >
          <span>⚠️</span>
          <span>{parentStepError}</span>
        </div>
      )}

      {parentSubStep === 'PHONE' && (
        <form onSubmit={onPhoneContinue} className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-app-text">
              {language === 'sw' ? 'Nambari ya simu ya mzazi' : "What's the parent's phone number?"}
            </h2>
            <p className="text-xs text-app-text-muted">
              {language === 'sw'
                ? 'Tunaitumia kuhifadhi maendeleo ya mwanafunzi'
                : "We use it to save your child's progress"}
            </p>
          </div>

          {!learnerName.trim() && (
            <div>
              <label htmlFor="parent-step-child-name" className="block text-xs font-bold text-app-text mb-1">
                {language === 'sw' ? 'Jina la Kwanza la Mwanafunzi' : "Child's First Name or Nickname"}
              </label>
              <input
                id="parent-step-child-name"
                type="text"
                value={learnerName}
                onChange={e => onChangeLearnerName(e.target.value)}
                placeholder={language === 'sw' ? 'Mfano: Amina' : 'e.g. Amina'}
                className="w-full min-h-[50px] px-4 rounded-xl bg-app-surface border border-app-line text-app-text placeholder:text-app-text-muted text-base focus:outline-none focus:border-app-primary transition-colors"
                maxLength={30}
              />
            </div>
          )}

          <div className="relative">
            <label htmlFor="parent-phone" className="sr-only">
              {language === 'sw' ? 'Nambari ya Simu ya Mzazi (Kenya)' : 'Parent Phone Number (Kenya)'}
            </label>
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-app-text-muted">
              🇰🇪 +254
            </span>
            <input
              id="parent-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              autoFocus
              value={parentPhone}
              onChange={e => onChangeParentPhone(e.target.value)}
              placeholder="0712 345 678"
              className="w-full min-h-[56px] pl-20 pr-4 rounded-xl bg-app-surface border-2 border-app-line text-app-text placeholder:text-app-text-muted text-base sm:text-lg font-bold focus:outline-none focus:border-app-primary transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-app-surface text-[11px] text-app-text-muted border border-app-line">
            <span>🔒</span>
            <span>
              {language === 'sw'
                ? 'M-Pesa tayari. Tunalinda akaunti yako kwa siri.'
                : 'M-Pesa ready. Zero spam. Phone is used solely for secure account access.'}
            </span>
          </div>

          <ChunkyButton type="submit" grade="6" variant="primary">
            {language === 'sw' ? 'Endelea' : 'Continue'}
          </ChunkyButton>

          {DEMO_MODE_ENABLED && (
            <button
              type="button"
              onClick={onFinishAsGuest}
              className="w-full py-2 min-h-[44px] text-xs font-bold text-app-text-muted hover:text-app-text transition-colors cursor-pointer"
            >
              {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
            </button>
          )}
        </form>
      )}

      {parentSubStep === 'PIN' && (
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-app-text">
              {isConfirmingPin
                ? language === 'sw' ? 'Weka PIN tena' : 'Type the PIN again'
                : language === 'sw' ? 'Tengeneza PIN ya mzazi' : 'Make a 4-digit parent PIN'}
            </h2>
            <p className="text-xs text-app-text-muted">
              {language === 'sw'
                ? 'PIN hii itatumika kurejesha au kuingia kwenye simu nyingine'
                : 'Used to sign in or recover progress on other devices'}
            </p>
          </div>

          <div
            className="flex items-center justify-center gap-4 py-2"
            role="img"
            aria-label={
              language === 'sw'
                ? `${activePin.length} kati ya ${pinLength} tarakimu`
                : `${activePin.length} of ${pinLength} digits entered`
            }
          >
            {Array.from({ length: pinLength }).map((_, i) => (
              <span
                key={i}
                className={`w-5 h-5 rounded-full border-2 transition-all ${
                  i < activePin.length
                    ? 'bg-app-primary border-app-primary scale-110'
                    : 'bg-app-surface border-app-line'
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
              <button
                key={d}
                type="button"
                onClick={() => onPinDigit(d)}
                className="min-h-[58px] rounded-xl bg-app-surface hover:bg-app-surface/80 text-app-text text-2xl font-black active:scale-95 transition-all cursor-pointer border border-app-line"
              >
                {d}
              </button>
            ))}
            <span aria-hidden="true" />
            <button
              type="button"
              onClick={() => onPinDigit('0')}
              className="min-h-[58px] rounded-xl bg-app-surface hover:bg-app-surface/80 text-app-text text-2xl font-black active:scale-95 transition-all cursor-pointer border border-app-line"
            >
              0
            </button>
            <button
              type="button"
              onClick={onPinBackspace}
              aria-label={language === 'sw' ? 'Futa tarakimu' : 'Delete last digit'}
              className="min-h-[58px] rounded-xl bg-app-surface hover:bg-app-surface/80 text-app-text text-2xl font-black active:scale-95 transition-all cursor-pointer border border-app-line"
            >
              ⌫
            </button>
          </div>

          <p className="text-[11px] text-app-text-muted text-center">
            🔒 {language === 'sw'
              ? 'PIN inalinda ripoti na malipo ya mwanafunzi.'
              : 'PIN protects learning reports and account settings.'}
          </p>

          {DEMO_MODE_ENABLED && (
            <button
              type="button"
              onClick={onFinishAsGuest}
              className="w-full py-2 min-h-[44px] text-xs font-bold text-app-text-muted hover:text-app-text transition-colors cursor-pointer"
            >
              {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
            </button>
          )}
        </div>
      )}

      {parentSubStep === 'CONSENT' && (
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-app-text">
              {language === 'sw' ? 'Je, wewe ni mzazi au mlezi?' : 'Are you a parent or guardian?'}
            </h2>
            <p className="text-xs text-app-text-muted">
              {language === 'sw'
                ? 'Mzazi au mlezi anahitaji kuthibitisha kabla ya kuhifadhi.'
                : 'A parent or guardian needs to confirm before saving progress.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3" role="group" aria-label={language === 'sw' ? 'Uthibitisho wa mzazi au mlezi' : 'Parent or guardian confirmation'}>
            <button
              type="button"
              aria-pressed={parentChoice === 'yes'}
              disabled={isSubmitting}
              onClick={() => setParentChoice('yes')}
              className={`min-h-[52px] rounded-xl border-2 font-black text-base transition-all cursor-pointer ${
                parentChoice === 'yes'
                  ? 'bg-app-primary text-white border-app-primary shadow-md'
                  : 'bg-app-surface text-app-text border-app-line hover:border-app-primary'
              }`}
            >
              {language === 'sw' ? 'Ndiyo' : 'Yes'}
            </button>
            <button
              type="button"
              aria-pressed={parentChoice === 'no'}
              disabled={isSubmitting}
              onClick={() => setParentChoice('no')}
              className={`min-h-[52px] rounded-xl border-2 font-black text-base transition-all cursor-pointer ${
                parentChoice === 'no'
                  ? 'bg-app-text text-app-card border-app-text shadow-md'
                  : 'bg-app-surface text-app-text border-app-line hover:border-app-primary'
              }`}
            >
              {language === 'sw' ? 'Hapana' : 'No'}
            </button>
          </div>

          {parentChoice === 'yes' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-app-surface border border-app-line space-y-1.5 text-center">
                <p className="text-sm text-app-text leading-snug">
                  {language === 'sw'
                    ? 'Kwa kukubali, unatoa ruhusa ya kuhifadhi maendeleo ya mwanao kwa usalama kwenye Jifuno kulingana na Sheria ya Ulinzi wa Data ya Kenya.'
                    : "By agreeing, you give permission to save your child's learning progress safely on Jifuno under Kenya's Data Protection Act."}
                </p>
                <p className="text-[11px] text-app-primary font-semibold">
                  {language === 'sw' ? 'Hakuna matangazo. Hatutumii wala kuuza data.' : 'Zero ads. Minimum data. Progress only.'}
                </p>
                {onNavigateLegal && (
                  <div className="flex items-center justify-center gap-3 pt-1 text-[11px] font-bold text-app-text-muted">
                    <button
                      type="button"
                      onClick={() => onNavigateLegal('privacy')}
                      className="underline hover:text-app-primary cursor-pointer"
                    >
                      {language === 'sw' ? 'Sera ya Faragha' : 'Privacy Policy'}
                    </button>
                    <span aria-hidden="true">•</span>
                    <button
                      type="button"
                      onClick={() => onNavigateLegal('terms')}
                      className="underline hover:text-app-primary cursor-pointer"
                    >
                      {language === 'sw' ? 'Masharti ya Matumizi' : 'Terms of Use'}
                    </button>
                  </div>
                )}
              </div>

              <ChunkyButton
                type="button"
                grade="6"
                variant={isSubmitting ? 'disabled' : 'primary'}
                disabled={isSubmitting}
                onClick={onParentSave}
              >
                {isSubmitting
                  ? language === 'sw'
                    ? 'Inahifadhi...'
                    : 'Saving...'
                  : language === 'sw'
                  ? 'Nakubali na kuhifadhi'
                  : 'I agree & save progress'}
              </ChunkyButton>
            </div>
          )}

          {parentChoice === 'no' && (
            <div
              role="status"
              className="p-4 rounded-xl bg-app-surface border border-app-line space-y-3 text-center"
            >
              <p className="text-sm font-bold text-app-text leading-snug">
                {language === 'sw'
                  ? 'Tafadhali mpe mzazi au mlezi simu hii akusaidie kuhifadhi maendeleo yako.'
                  : 'Please hand this device to a parent or guardian so they can finish saving your progress.'}
              </p>
              <p className="text-xs text-app-text-muted">
                {language === 'sw'
                  ? 'Hatuwezi kuhifadhi akaunti bila idhini ya mzazi au mlezi.'
                  : 'We only save your account once a parent or guardian agrees.'}
              </p>
              <button
                type="button"
                onClick={() => setParentChoice('yes')}
                className="w-full min-h-[46px] px-4 rounded-xl border-2 border-app-primary text-app-primary font-extrabold text-sm hover:bg-app-primary/10 transition-colors cursor-pointer"
              >
                {language === 'sw' ? 'Mzazi au mlezi yuko hapa sasa' : 'A parent or guardian is here now'}
              </button>
            </div>
          )}

          {DEMO_MODE_ENABLED && (
            <button
              type="button"
              onClick={onFinishAsGuest}
              className="w-full py-2 min-h-[44px] text-xs font-bold text-app-text-muted hover:text-app-text transition-colors cursor-pointer"
            >
              {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
            </button>
          )}
        </div>
      )}
    </div>
  </motion.div>
  );
};
