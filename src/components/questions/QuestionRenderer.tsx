import React, { useState } from 'react';
import { Question } from '../../types/cbe.js';
import { MultipleChoiceQuestion } from './MultipleChoiceQuestion.js';
import { TrueFalseQuestion } from './TrueFalseQuestion.js';
import { MatchingQuestion } from './MatchingQuestion.js';
import { OrderingQuestion } from './OrderingQuestion.js';
import { FillBlankQuestion } from './FillBlankQuestion.js';
import { ScenarioQuestion } from './ScenarioQuestion.js';
import { NumberEntryQuestion } from './NumberEntryQuestion.js';
import { ImageLabelQuestion } from './ImageLabelQuestion.js';
import { ListenChooseQuestion } from './ListenChooseQuestion.js';
import { ReadingComprehensionQuestion } from './ReadingComprehensionQuestion.js';
import { WordBuilderQuestion } from './WordBuilderQuestion.js';
import { KenyanMoneyQuestion } from './KenyanMoneyQuestion.js';
import { sound } from '../../utils/soundEffects.js';
import { Language, getSavedLanguage } from '../../utils/i18n.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { ChunkyButton } from '../ui/ChunkyButton.js';

interface Props {
  question: Question;
  selectedAnswer: any;
  onSelectAnswer: (ans: any) => void;
  onSubmitAnswer?: () => void;
  disabled?: boolean;
  showResult?: boolean;
  showExplanation?: boolean;
  isCorrect?: boolean;
  attemptId?: string;
  language?: Language;
}

export const QuestionRenderer: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  onSubmitAnswer,
  disabled = false,
  showResult = false,
  showExplanation = false,
  isCorrect,
  attemptId,
  language = getSavedLanguage()
}) => {
  const gradeUI = useGradeUI();
  const renderQuestionType = () => {
    switch (question.type) {
      case 'MULTIPLE_CHOICE':
        return (
          <MultipleChoiceQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            showResult={showResult}
            attemptId={attemptId}
          />
        );
      case 'TRUE_FALSE':
        return (
          <TrueFalseQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            showResult={showResult}
          />
        );
      case 'MATCHING':
        return (
          <MatchingQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            attemptId={attemptId}
            language={language}
          />
        );
      case 'ORDERING':
        return (
          <OrderingQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            language={language}
          />
        );
      case 'FILL_BLANK':
        return (
          <FillBlankQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
          />
        );
      case 'SHORT_ANSWER':
      case 'PROBLEM_SOLVING':
      case 'APPLICATION_REASONING':
        if (Array.isArray(question.options) && question.options.length > 0) {
          return (
            <MultipleChoiceQuestion
              question={question}
              selectedAnswer={selectedAnswer}
              onSelectAnswer={onSelectAnswer}
              disabled={disabled}
              showResult={showResult}
              attemptId={attemptId}
            />
          );
        }
        return (
          <FillBlankQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
          />
        );
      case 'SCENARIO':
        return (
          <ScenarioQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            showResult={showResult}
            attemptId={attemptId}
          />
        );
      case 'NUMBER_ENTRY':
        return (
          <NumberEntryQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
          />
        );
      case 'IMAGE_LABEL': {
        const hasRealAsset = Boolean(
          question.imageLabelData?.imageUrl &&
          !question.imageLabelData.imageUrl.includes('placeholder') &&
          !question.imageLabelData.imageUrl.startsWith('/images/curriculum/')
        );
        if (!hasRealAsset) {
          return (
            <MultipleChoiceQuestion
              question={question}
              selectedAnswer={selectedAnswer}
              onSelectAnswer={onSelectAnswer}
              disabled={disabled}
              showResult={showResult}
              attemptId={attemptId}
            />
          );
        }
        return (
          <ImageLabelQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            showResult={showResult}
          />
        );
      }
      case 'LISTEN_CHOOSE':
        return (
          <ListenChooseQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            showResult={showResult}
            attemptId={attemptId}
          />
        );
      case 'READING_COMPREHENSION':
        return (
          <ReadingComprehensionQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            showResult={showResult}
            attemptId={attemptId}
          />
        );
      case 'WORD_BUILDER':
        return (
          <WordBuilderQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            language={language}
          />
        );
      case 'KENYAN_MONEY':
        return (
          <KenyanMoneyQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
          />
        );
      default:
        return (
          <MultipleChoiceQuestion
            question={question}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={onSelectAnswer}
            disabled={disabled}
            showResult={showResult}
            attemptId={attemptId}
          />
        );
    }
  };

  const hasAnswer = selectedAnswer !== null && selectedAnswer !== undefined && selectedAnswer !== '';

  const isKiswahili = Boolean(
    question.subStrandId?.includes('kisw') ||
    question.id?.includes('-kisw-')
  );

  return (
    <div className="space-y-4">
      {/* Primary Question Content */}
      <div className="py-1">
        {renderQuestionType()}
      </div>

      {/* Post-Answer Feedback & Explanation */}
      {showExplanation && (
        <div
          className={`p-4 md:p-5 rounded-3xl border-2 space-y-2.5 animate-fadeIn shadow-md ${
            isCorrect
              ? 'border-emerald-500 bg-[#E8F8F0] text-[#1E1B4B]'
              : 'border-[#F5B301] bg-[#FFF8EB] text-[#1E1B4B]'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm font-black">
            <span className="text-xl">{isCorrect ? '🎉' : '💭'}</span>
            <span className={isCorrect ? 'text-[#0E7A3D]' : 'text-[#B45309]'}>
              {isCorrect ? 'Hongera! Nicely done!' : 'Almost! Try again:'}
            </span>
          </div>
          <p className="text-xs md:text-sm text-[#1E1B4B] font-medium leading-relaxed">
            {isKiswahili ? (question.swahiliExplanation || question.explanation) : question.explanation}
          </p>

          {question.kenyanCulturalContext && (
            <div className="pt-2 text-[11px] text-[#6B6488] font-medium flex items-center gap-1.5">
              <span>🇰🇪</span>
              <span><strong>Kenyan CBC Context:</strong> {question.kenyanCulturalContext}</span>
            </div>
          )}
        </div>
      )}

      {/* Submit Action */}
      {!showExplanation && onSubmitAnswer && (
        <div className="pt-2">
          <ChunkyButton
            grade={gradeUI.grade}
            variant={disabled || !hasAnswer ? 'disabled' : 'primary'}
            disabled={disabled || !hasAnswer}
            onClick={() => {
              sound.playClick();
              onSubmitAnswer();
            }}
          >
            {language === 'sw' ? 'WASILISHA JIBU' : 'CHECK ANSWER'}
          </ChunkyButton>
        </div>
      )}
    </div>
  );
};
