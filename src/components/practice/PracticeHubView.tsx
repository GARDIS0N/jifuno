import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { cbeApi } from '../../services/cbeApi.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getPublishedQuestsForGrade } from '../../data/curriculum/index.js';

interface Props {
  student: StudentProfile;
  onStartPractice: (questId?: string) => void;
  language?: 'en' | 'sw';
}

export const PracticeHubView: React.FC<Props> = ({
  student,
  onStartPractice,
  language = 'en'
}) => {
  const [dueItems, setDueItems] = useState<any[]>([]);
  const gradeUI = useGradeUI();
  const gradeQuests = getPublishedQuestsForGrade(student?.gradeId || 'grade-4');
  const primaryPracticeQuestId = gradeQuests[0]?.id;
  const reviewPracticeQuestId = gradeQuests[1]?.id || gradeQuests[0]?.id;
  const challengePracticeQuestId = gradeQuests[2]?.id || gradeQuests[0]?.id;

  useEffect(() => {
    if (student?.id) {
      cbeApi.getReviewQueue(student.id)
        .then(items => setDueItems(items))
        .catch(() => setDueItems([]));
    }
  }, [student?.id]);

  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] rounded-[18px]'
    : gradeUI.isGrade4
    ? 'border-2 border-line shadow-card rounded-card'
    : 'border-2 border-line shadow-card rounded-card';

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 text-left py-4 px-2 sm:px-0">
      {/* Header Banner */}
      <div className={`p-6 bg-card border-2 flex items-center justify-between gap-4 ${cardBorderClass}`}>
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-on-cta bg-cta px-2.5 py-0.5 rounded-md">
            Mazoezi ya Kila Siku • Practice Hub
          </span>
          <h2 className="text-2xl font-black text-foreground mt-1.5">
            {language === 'sw' ? 'Jenga Umahiri Wako' : 'Strengthen Your Skills'}
          </h2>
          <p className="text-xs text-muted mt-1 leading-relaxed">
            {language === 'sw'
              ? 'Fanya mazoezi bila shinikizo la kupoteza pointi. Pata mioyo ukikamilisha!'
              : 'Targeted practice to restore hearts, review mistakes, and master CBC core competencies.'}
          </p>
        </div>

        <div className={`w-16 h-16 flex items-center justify-center text-4xl shrink-0 bg-surface border-2 border-line ${
          gradeUI.isGrade5
            ? 'rounded-[12px] border-[2px] border-[#0D0D0D]'
            : gradeUI.isGrade6
            ? 'rounded-[14px]'
            : 'rounded-2xl'
        }`}>
          🎯
        </div>
      </div>

      {/* Practice Modes */}
      <div className="space-y-4">
        {/* Mode 1: Refill Hearts Practice */}
        <div className={`p-5 bg-card border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBorderClass}`}>
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 bg-error-soft border border-error-soft-border flex items-center justify-center text-2xl shrink-0 ${
              gradeUI.isGrade5 ? 'rounded-[10px]' : gradeUI.isGrade6 ? 'rounded-[12px]' : 'rounded-2xl'
            }`}>
              ❤️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-foreground">
                  {language === 'sw' ? 'Mazoezi ya Kujaza Nishati' : 'Buddy Energy Refill'}
                </h4>
                <span className="text-[10px] bg-reward-soft text-reward-soft-text font-bold px-2 py-0.5 rounded-full border border-reward-soft-border">
                  +5 Sparks
                </span>
              </div>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                {language === 'sw'
                  ? 'Kamilisha maswali 3 rahisi ya marudio kujaza nishati zote 5 za rafiki yako.'
                  : 'Complete a short 3-question revision mini-lesson to refill all 5 Buddy Energy sparks.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!primaryPracticeQuestId}
            onClick={() => {
              if (!primaryPracticeQuestId) return;
              sound.playClick();
              onStartPractice(primaryPracticeQuestId);
            }}
            className={`px-5 py-2.5 bg-error hover:opacity-90 disabled:opacity-50 text-white font-black text-xs transition-all cursor-pointer disabled:cursor-not-allowed shadow-md shrink-0 active:scale-95 text-center min-h-[44px] ${
              gradeUI.isGrade5
                ? 'rounded-[10px] border-[2px] border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]'
                : gradeUI.isGrade6
                ? 'rounded-[12px]'
                : 'rounded-2xl'
            }`}
          >
            {primaryPracticeQuestId
              ? `${language === 'sw' ? 'Anza Mazoezi' : 'Practise Now'} ➔`
              : (language === 'sw' ? 'Inasubiri Ukaguzi wa KICD' : 'Pending KICD Review')}
          </button>
        </div>

        {/* Mode 2: Mistake Review */}
        <div className={`p-5 bg-card border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBorderClass}`}>
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 bg-reward-soft border border-reward-soft-border flex items-center justify-center text-2xl shrink-0 ${
              gradeUI.isGrade5 ? 'rounded-[10px]' : gradeUI.isGrade6 ? 'rounded-[12px]' : 'rounded-2xl'
            }`}>
              🔄
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-foreground">
                  {language === 'sw' ? 'Kurekebisha Makosa (Mistake Review)' : 'Mistake Review'}
                </h4>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  dueItems.length > 0
                    ? 'bg-reward-soft text-reward-soft-text border-reward-soft-border'
                    : 'bg-success-soft text-success-soft-text border-success-soft-border'
                }`}>
                  {dueItems.length > 0
                    ? (language === 'sw' ? `${dueItems.length} za kurudia` : `${dueItems.length} due for review`)
                    : (language === 'sw' ? 'Hakuna makosa! 🎉' : 'All caught up! 🎉')}
                </span>
              </div>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                {language === 'sw'
                  ? 'Rudia maswali uliyokosea kwa mfumo wa siku 1, 3, na 7 hadi ufikie umahiri kamili.'
                  : 'Scheduled reviews (+1, +3, +7 days) for mistakes until you reach full CBC mastery.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!reviewPracticeQuestId}
            onClick={() => {
              if (!reviewPracticeQuestId) return;
              sound.playClick();
              onStartPractice(reviewPracticeQuestId);
            }}
            className={`px-5 py-2.5 bg-reward hover:opacity-90 disabled:opacity-50 text-foreground border-2 border-line font-black text-xs transition-all cursor-pointer disabled:cursor-not-allowed shadow-md shrink-0 active:scale-95 text-center min-h-[44px] ${
              gradeUI.isGrade5
                ? 'rounded-[10px] border-[2px] border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]'
                : gradeUI.isGrade6
                ? 'rounded-[12px]'
                : 'rounded-2xl'
            }`}
          >
            {!reviewPracticeQuestId
              ? (language === 'sw' ? 'Inasubiri Ukaguzi wa KICD' : 'Pending KICD Review')
              : language === 'sw'
                ? (dueItems.length > 0 ? `Pitia Makosa (${dueItems.length}) ➔` : 'Mazoezi ya Kawaida ➔')
                : (dueItems.length > 0 ? `Review Mistakes (${dueItems.length}) ➔` : 'Practice Mode ➔')}
          </button>
        </div>

        {/* Mode 3: Daily CBC Challenge */}
        <div className={`p-5 bg-card border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBorderClass}`}>
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 bg-primary-soft border border-primary-soft-border flex items-center justify-center text-2xl shrink-0 ${
              gradeUI.isGrade5 ? 'rounded-[10px]' : gradeUI.isGrade6 ? 'rounded-[12px]' : 'rounded-2xl'
            }`}>
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-foreground">
                  {language === 'sw' ? 'Changamoto ya Siku' : 'Daily Savanna Challenge'}
                </h4>
                <span className="text-[10px] bg-primary-soft text-primary-soft-text font-bold px-2 py-0.5 rounded-full border border-primary-soft-border">
                  +25 XP • +10 Shilingi
                </span>
              </div>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                {language === 'sw'
                  ? 'Msururu wa haraka wa maswali ya hesabu na sayansi kwa kasi ya sekunde 60.'
                  : 'A rapid-fire mix of practical math and science questions to boost your reflexes.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!challengePracticeQuestId}
            onClick={() => {
              if (!challengePracticeQuestId) return;
              sound.playClick();
              onStartPractice(challengePracticeQuestId);
            }}
            className={`px-5 py-2.5 bg-cta hover:opacity-90 disabled:opacity-50 text-on-cta font-black text-xs transition-all cursor-pointer disabled:cursor-not-allowed shadow-md shrink-0 active:scale-95 text-center min-h-[44px] ${
              gradeUI.isGrade5
                ? 'rounded-[10px] border-[2px] border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]'
                : gradeUI.isGrade6
                ? 'rounded-[12px]'
                : 'rounded-2xl'
            }`}
          >
            {challengePracticeQuestId
              ? `${language === 'sw' ? 'Jaribu Sasa' : 'Start Challenge'} ➔`
              : (language === 'sw' ? 'Inasubiri Ukaguzi wa KICD' : 'Pending KICD Review')}
          </button>
        </div>
      </div>
    </div>
  );
};
