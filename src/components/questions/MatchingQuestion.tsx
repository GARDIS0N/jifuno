import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Question, QuestionMatchingPair } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledMatchingRightPairs } from '../../utils/optionShuffler.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { Language, getSavedLanguage } from '../../utils/i18n.js';

interface Props {
  question: Question;
  selectedAnswer: { leftId: string; rightId: string }[] | null;
  onSelectAnswer: (answer: { leftId: string; rightId: string }[]) => void;
  disabled?: boolean;
  attemptId?: string;
  language?: Language;
}

export const MatchingQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
  attemptId,
  language = getSavedLanguage()
}) => {
  const isKiswahili = Boolean(
    question.subStrandId?.includes('kisw') ||
    question.id?.includes('-kisw-')
  );

  // True when question was delivered via server-graded matching_left / matching_right
  // without exposing true leftId->rightId pairings to the browser.
  const isServerGradedMatching = Boolean(
    Array.isArray((question as any).matching_left) &&
    Array.isArray((question as any).matching_right) &&
    !question.matchingPairs &&
    !(question as any).matching_pairs
  );

  // Robust pair resolution supporting camelCase matchingPairs, snake_case matching_pairs,
  // legacy pairs, or server-graded decoupled matching_left + matching_right arrays.
  const rawPairs: QuestionMatchingPair[] = useMemo(() => {
    if (isServerGradedMatching) {
      const lefts: any[] = (question as any).matching_left || [];
      const rights: any[] = (question as any).matching_right || [];
      const len = Math.min(lefts.length, rights.length);
      return Array.from({ length: len }, (_, idx) => ({
        leftId: lefts[idx]?.leftId || `pair-${idx + 1}-l`,
        leftText: lefts[idx]?.leftText || `Item ${idx + 1}`,
        rightId: rights[idx]?.rightId || `pair-${idx + 1}-r`,
        rightText: rights[idx]?.rightText || `Description ${idx + 1}`
      }));
    }
    const list = question.matchingPairs || (question as any).matching_pairs || (question as any).pairs || [];
    if (!Array.isArray(list)) return [];
    return list.map((p: any, idx: number) => ({
      leftId: p.leftId || p.left || `pair-${idx + 1}-l`,
      leftText: p.leftText || p.left || `Item ${idx + 1}`,
      rightId: p.rightId || p.right || `pair-${idx + 1}-r`,
      rightText: p.rightText || p.right || `Description ${idx + 1}`
    }));
  }, [question, isServerGradedMatching]);

  const [localAttemptId] = useState(() => `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
  const effectiveAttemptId = attemptId || localAttemptId;

  // Right column seeded shuffle so pairs never horizontally align 1-to-1
  const shuffledRightPairs = useMemo(() => {
    return getShuffledMatchingRightPairs(
      rawPairs,
      `${effectiveAttemptId}_${question.id}`
    );
  }, [rawPairs, effectiveAttemptId, question.id]);

  // Track matched (disappeared) item IDs
  const [matchedLeftIds, setMatchedLeftIds] = useState<Set<string>>(() => new Set());
  const [matchedRightIds, setMatchedRightIds] = useState<Set<string>>(() => new Set());

  // Current active selections and temporary states
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [correctingPair, setCorrectingPair] = useState<{ leftId: string; rightId: string } | null>(null);
  const [shakingPair, setShakingPair] = useState<{ leftId: string; rightId: string } | null>(null);

  // Track completed match pairs for final answer submission
  const [completedMatches, setCompletedMatches] = useState<{ leftId: string; rightId: string }[]>(() => {
    return selectedAnswer || [];
  });

  const handleLeftClick = (leftId: string) => {
    if (disabled || matchedLeftIds.has(leftId) || shakingPair !== null || correctingPair !== null) return;
    sound.playClick();

    if (selectedLeft === leftId) {
      setSelectedLeft(null);
    } else {
      setSelectedLeft(leftId);
    }
  };

  const handleRightClick = (rightId: string) => {
    if (disabled || matchedRightIds.has(rightId) || shakingPair !== null || correctingPair !== null) return;
    sound.playClick();

    if (!selectedLeft) {
      // Learner tapped right without a left item selected: briefly prompt left tap
      setSelectedRight(rightId);
      setTimeout(() => setSelectedRight(null), 800);
      return;
    }

    const currentLeft = selectedLeft;
    setSelectedRight(rightId);

    // In server-graded mode, the browser does NOT hold the answer key: record the
    // learner's chosen pair and let the server evaluate all pairs on submission.
    const isCorrectPair = isServerGradedMatching
      ? true
      : rawPairs.some(p => p.leftId === currentLeft && p.rightId === rightId);

    if (isCorrectPair) {
      sound.playCorrect();
      setCorrectingPair({ leftId: currentLeft, rightId });

      const newMatches = [...completedMatches.filter(m => m.leftId !== currentLeft), { leftId: currentLeft, rightId }];
      setCompletedMatches(newMatches);
      onSelectAnswer(newMatches);

      // Flash green, then disappear after 550ms
      setTimeout(() => {
        setMatchedLeftIds(prev => new Set([...prev, currentLeft]));
        setMatchedRightIds(prev => new Set([...prev, rightId]));
        setCorrectingPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 550);
    } else {
      sound.playIncorrect();
      setShakingPair({ leftId: currentLeft, rightId });

      // Shake and reset after 650ms
      setTimeout(() => {
        setShakingPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 650);
    }
  };

  const allMatched = rawPairs.length > 0 && matchedLeftIds.size === rawPairs.length;

  return (
    <div className="w-full space-y-4">
      {/* Scenario / Story Context */}
      {question.storyScenario && (
        <div className="bg-card border-2 border-line rounded-2xl p-3.5 text-sm text-foreground flex items-start gap-2.5 shadow-sm">
          <span className="text-lg">📖</span>
          <span className="leading-relaxed">{question.storyScenario}</span>
        </div>
      )}

      {/* Question Prompt */}
      <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      {/* Interactive Helper Banner */}
      <div className="flex items-center justify-between text-xs sm:text-sm font-bold px-1">
        <p className="text-primary font-bold flex items-center gap-1.5">
          <span>👉</span>
          <span>
            {allMatched
              ? (language === 'sw' ? 'Hongera! Umeoanisha zote!' : 'Excellent! All pairs matched!')
              : (language === 'sw'
                ? 'Gusa neno upande wa kushoto, kisha gusa maelezo yanayolingana upande wa kulia!'
                : 'Tap a tile on the left, then tap its matching tile on the right!')}
          </span>
        </p>
        <span className="text-foreground font-extrabold bg-surface border border-line px-2.5 py-1 rounded-xl">
          {matchedLeftIds.size}/{rawPairs.length}
        </span>
      </div>

      {/* Two Columns of Large Tiles */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 pt-1">
        {/* Left Column (Terms) */}
        <div className="space-y-2.5">
          <div className="text-[11px] sm:text-xs uppercase font-black text-[#6B6488] tracking-wider px-1">
            {isKiswahili ? 'Mada (Kushoto)' : 'Terms (Left)'}
          </div>
          <div className="space-y-2">
            <AnimatePresence>
              {rawPairs.map(pair => {
                const isMatched = matchedLeftIds.has(pair.leftId);
                const isSelected = selectedLeft === pair.leftId;
                const isCorrect = correctingPair?.leftId === pair.leftId;
                const isShaking = shakingPair?.leftId === pair.leftId;

                if (isMatched) return null;

                return (
                  <motion.button
                    key={pair.leftId}
                    type="button"
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{
                      opacity: 1,
                      scale: isShaking ? [1, 0.96, 1.04, 0.96, 1] : 1,
                      x: isShaking ? [-6, 6, -5, 5, 0] : 0
                    }}
                    exit={{ opacity: 0, scale: 0.8, y: -8 }}
                    transition={{ duration: 0.25 }}
                    disabled={disabled || isCorrect || isShaking}
                    onClick={() => handleLeftClick(pair.leftId)}
                    className={`w-full p-2.5 sm:p-4 rounded-2xl border-2 text-left font-bold transition-all flex items-center justify-between min-h-[56px] cursor-pointer shadow-md active:scale-98 select-none ${
                      isCorrect
                        ? 'border-success bg-success text-white ring-4 ring-success/80 shadow-md'
                        : isShaking
                        ? 'border-error bg-error text-white ring-2 ring-error shadow-md'
                        : isSelected
                        ? 'border-cta bg-surface text-foreground ring-4 ring-cta/60 shadow-md'
                        : 'border-line bg-card text-foreground hover:border-cta hover:bg-surface shadow-sm'
                    }`}
                  >
                    <span className="text-xs sm:text-base font-black leading-snug">
                      <VocabularyExplainer text={pair.leftText} />
                    </span>
                    {isCorrect ? (
                      <span className="text-white text-base sm:text-lg font-black animate-bounce ml-1 shrink-0">✓</span>
                    ) : isSelected ? (
                      <span className="text-cta text-[10px] uppercase font-black bg-surface px-1.5 py-0.5 rounded border border-cta ml-1 shrink-0 hidden xs:inline">
                        ●
                      </span>
                    ) : null}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column (Descriptions) */}
        <div className="space-y-2.5">
          <div className="text-[11px] sm:text-xs uppercase font-black text-[#6B6488] tracking-wider px-1">
            {isKiswahili ? 'Maelezo (Kulia)' : 'Descriptions (Right)'}
          </div>
          <div className="space-y-2">
            <AnimatePresence>
              {shuffledRightPairs.map(pair => {
                const isMatched = matchedRightIds.has(pair.rightId);
                const isSelected = selectedRight === pair.rightId;
                const isCorrect = correctingPair?.rightId === pair.rightId;
                const isShaking = shakingPair?.rightId === pair.rightId;

                if (isMatched) return null;

                return (
                  <motion.button
                    key={pair.rightId}
                    type="button"
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{
                      opacity: 1,
                      scale: isShaking ? [1, 0.96, 1.04, 0.96, 1] : 1,
                      x: isShaking ? [-6, 6, -5, 5, 0] : 0
                    }}
                    exit={{ opacity: 0, scale: 0.8, y: -8 }}
                    transition={{ duration: 0.25 }}
                    disabled={disabled || isCorrect || isShaking}
                    onClick={() => handleRightClick(pair.rightId)}
                    className={`w-full p-2.5 sm:p-4 rounded-2xl border-2 text-left font-bold transition-all flex items-center justify-between min-h-[56px] cursor-pointer shadow-md active:scale-98 select-none ${
                      isCorrect
                        ? 'border-success bg-success text-white ring-4 ring-success/80 shadow-md'
                        : isShaking
                        ? 'border-error bg-error text-white ring-2 ring-error shadow-md'
                        : isSelected && !selectedLeft
                        ? 'border-cta bg-surface text-foreground'
                        : selectedLeft
                        ? 'border-dashed border-cta/80 hover:border-cta bg-card text-foreground hover:bg-surface'
                        : 'border-line bg-card text-foreground hover:border-cta hover:bg-surface shadow-sm'
                    }`}
                  >
                    <span className="text-xs sm:text-base font-medium leading-snug">
                      <VocabularyExplainer text={pair.rightText} />
                    </span>
                    {isCorrect ? (
                      <span className="text-white text-base sm:text-lg font-black animate-bounce ml-1 shrink-0">✓</span>
                    ) : null}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Completion Banner */}
      {allMatched && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 rounded-2xl bg-success-soft border-2 border-success-soft-border text-center space-y-1 shadow-lg"
        >
          <div className="text-2xl">🎉</div>
          <p className="text-success-soft-text font-black text-base">
            {language === 'sw' ? 'Hongera! Umeoanisha vizuri!' : 'All pairs matched successfully!'}
          </p>
          <p className="text-success-soft-text text-xs font-bold">
            {language === 'sw' ? 'Bonyeza ENDELEA hapa chini' : 'Tap CHECK ANSWER or CONTINUE below'}
          </p>
        </motion.div>
      )}
    </div>
  );
};
