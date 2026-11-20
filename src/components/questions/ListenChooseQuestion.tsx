import React, { useMemo, useState } from 'react';
import { Volume2, Play } from 'lucide-react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { getCorrectOptionId } from '../../utils/answerValidation.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { OptionCard, OptionCardState } from '../ui/OptionCard.js';

interface Props {
  question: Question;
  selectedAnswer: any; // optionId
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
  showResult?: boolean;
  attemptId?: string;
}

export const ListenChooseQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
  showResult = false,
  attemptId
}) => {
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(gradeUI.grade);
  const [isPlaying, setIsPlaying] = useState(false);
  const [localAttemptId] = useState(() => `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
  const effectiveAttemptId = attemptId || localAttemptId;

  const displayOptions = useMemo(() => {
    return getShuffledOptions(
      question.options || [],
      `${effectiveAttemptId}_${question.id}`,
      question
    );
  }, [question.options, effectiveAttemptId, question.id, question.type]);

  const correctOptionId = getCorrectOptionId(question);
  const audioData = question.audioSpeechPrompt;

  const handlePlayAudio = () => {
    sound.playClick();
    if (!audioData?.textToSpeak) return;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(audioData.textToSpeak);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.lang = audioData.language || 'en-KE';

      utterance.onstart = () => setIsPlaying(true);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      window.speechSynthesis.speak(utterance);
    } else {
      setIsPlaying(true);
      setTimeout(() => setIsPlaying(false), 1500);
    }
  };

  return (
    <div className="space-y-5">
      <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      {/* Chunky Audio Play Button */}
      <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-card border-2 border-line space-y-2.5 text-center">
        <button
          type="button"
          onClick={handlePlayAudio}
          style={{
            backgroundColor: tokens.primary,
            color: tokens.primaryText,
            borderTopColor: tokens.primaryEdge,
            borderLeftColor: tokens.primaryEdge,
            borderRightColor: tokens.primaryEdge,
            borderBottomColor: tokens.primaryEdge
          }}
          className="w-20 h-20 rounded-2xl border-2 border-b-[5px] flex items-center justify-center transition-transform active:translate-y-[3px] active:border-b-[2px] cursor-pointer"
          aria-label="Play spoken sentence"
        >
          {isPlaying ? <Volume2 className="w-9 h-9" aria-hidden="true" /> : <Play className="w-9 h-9 fill-current" aria-hidden="true" />}
        </button>
        <span className="text-sm font-extrabold text-foreground">
          {isPlaying ? 'Listening carefully...' : 'Tap to Listen'}
        </span>
      </div>

      {/* Answer Options */}
      <div className="space-y-3">
        {displayOptions.map((opt, idx) => {
          const isSelected = selectedAnswer === opt.id;
          const letter = String.fromCharCode(65 + idx);
          let cardState: OptionCardState = 'default';
          if (showResult) {
            if (opt.id === correctOptionId) cardState = 'correct';
            else if (isSelected) cardState = 'wrong';
          } else if (isSelected) {
            cardState = 'selected';
          }

          return (
            <OptionCard
              key={opt.id}
              grade={gradeUI.grade}
              state={cardState}
              leading={letter}
              disabled={disabled}
              onClick={() => {
                sound.playClick();
                onSelectAnswer(opt.id);
              }}
            >
              {opt.text}
            </OptionCard>
          );
        })}
      </div>
    </div>
  );
};
