import React, { useMemo, useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';

interface Props {
  question: Question;
  selectedAnswer: any; // optionId
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
  attemptId?: string;
}

export const ListenChooseQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
  attemptId
}) => {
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

  const audioData = question.audioSpeechPrompt;

  const handlePlayAudio = () => {
    sound.playClick();
    if (!audioData?.textToSpeak) return;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(audioData.textToSpeak);
      utterance.rate = 0.9; // clear, gentle child pace
      utterance.pitch = 1.0;
      utterance.lang = audioData.language || 'en-KE';

      utterance.onstart = () => setIsPlaying(true);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      window.speechSynthesis.speak(utterance);
    } else {
      // Fallback alert / notification if speech synthesis is unsupported
      setIsPlaying(true);
      setTimeout(() => setIsPlaying(false), 1500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Prompt */}
      <div className="space-y-2">
        <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug">
          <VocabularyExplainer text={question.prompt} />
        </h3>
      </div>

      {/* Audio Play Button Hero */}
      <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-card border-2 border-line space-y-3 text-center shadow-sm">
        <button
          type="button"
          onClick={handlePlayAudio}
          className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl shadow-lg transition-all cursor-pointer active:scale-95 ${
            isPlaying
              ? 'bg-reward text-reward-foreground ring-8 ring-reward/30 animate-pulse'
              : 'bg-reward hover:brightness-105 text-reward-foreground'
          }`}
          aria-label="Play spoken sentence"
        >
          {isPlaying ? '🔊' : '▶️'}
        </button>
        <span className="text-xs font-black text-foreground">
          {isPlaying ? 'Listening carefully...' : 'Tap to Listen'}
        </span>
        <span className="text-[11px] font-semibold text-muted-foreground">
          Pronunciation speed tuned for CBC learners
        </span>
      </div>

      {/* Answer Options */}
      <div className="space-y-3">
        {displayOptions.map(opt => {
          const isSelected = selectedAnswer === opt.id;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                sound.playClick();
                onSelectAnswer(opt.id);
              }}
              className={`w-full p-4 rounded-2xl border-2 text-left font-bold transition-all cursor-pointer flex items-center justify-between min-h-[56px] ${
                isSelected
                  ? 'border-primary bg-primary-soft text-foreground shadow-md ring-2 ring-primary/40'
                  : 'border-line bg-card text-foreground hover:border-primary hover:bg-surface shadow-sm'
              } disabled:opacity-70`}
            >
              <span className="text-lg font-bold text-foreground leading-snug">{opt.text}</span>
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border shrink-0 ${
                  isSelected
                    ? 'border-primary bg-primary text-white font-black'
                    : 'border-line bg-surface text-muted-foreground'
                }`}
              >
                {isSelected ? '✓' : ''}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
