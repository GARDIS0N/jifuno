import React, { useState, useEffect } from 'react';
import { Mission, Lesson, Question, LearningSessionResult } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { QuestionRenderer } from '../questions/QuestionRenderer.js';
import { resolveCorrectAnswerText } from '../../utils/answerValidation.js';
import { AITutorModal } from '../tutor/AITutorModal.js';
import { CelebrationModal } from '../common/CelebrationModal.js';
import { CoinIcon } from '../common/CoinIcon.js';

interface Props {
  isOpen: boolean;
  missionId: string | null;
  studentId: string;
  studentName?: string;
  gradeName?: string;
  onClose: () => void;
  onMissionCompleted: (result: LearningSessionResult) => void;
}

type SessionStage = 'INTRO' | 'PLAYING' | 'FEEDBACK' | 'SUMMARY';

export const LearningSessionModal: React.FC<Props> = ({
  isOpen,
  missionId,
  studentId,
  studentName = 'Amina',
  gradeName = 'Grade 4',
  onClose,
  onMissionCompleted
}) => {
  const [stage, setStage] = useState<SessionStage>('INTRO');
  const [loading, setLoading] = useState(true);
  const [mission, setMission] = useState<Mission | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);

  // User input tracking
  const [currentAnswer, setCurrentAnswer] = useState<any>(null);
  const [answersList, setAnswersList] = useState<{
    questionId: string;
    selectedAnswer: any;
    timeSpentSeconds: number;
    usedHint: boolean;
  }[]>([]);

  // Feedback state for current question
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect?: boolean;
    explanation?: string;
    socraticHint?: string;
  } | null>(null);

  // Completed session result
  const [sessionResult, setSessionResult] = useState<LearningSessionResult | null>(null);
  const [questionReviews, setQuestionReviews] = useState<any[]>([]);

  // Socratic Tutor Modal
  const [isTutorOpen, setIsTutorOpen] = useState(false);

  useEffect(() => {
    if (isOpen && missionId) {
      loadMissionData(missionId);
    }
  }, [isOpen, missionId]);

  const loadMissionData = async (mId: string) => {
    setLoading(true);
    setStage('INTRO');
    setCurrentIdx(0);
    setCurrentAnswer(null);
    setAnswersList([]);
    setLastFeedback(null);
    setSessionResult(null);

    try {
      const data = await cbeApi.getMissionDetails(mId);
      setMission(data.mission);
      setLesson(data.lesson || null);
      setQuestions(data.questions);
    } catch (err) {
      console.error('Failed to load mission details:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !missionId) return null;

  const currentQ = questions[currentIdx];

  const handleStartQuestions = () => {
    sound.playClick();
    setStage('PLAYING');
  };

  const handleCheckAnswer = () => {
    if (currentAnswer === null || currentAnswer === undefined || currentAnswer === '') return;
    sound.playClick();

    // Record answer
    const newAnswers = [
      ...answersList,
      {
        questionId: currentQ.id,
        selectedAnswer: currentAnswer,
        timeSpentSeconds: 15,
        usedHint: false
      }
    ];
    setAnswersList(newAnswers);

    // Phase 17: Do not expose pre-submission explanation before server session grading
    setLastFeedback({
      explanation: 'Answer recorded. Verified feedback and explanations unlock after server grading.',
      socraticHint: currentQ.socraticHint
    });
    setStage('FEEDBACK');
  };

  const handleNextQuestion = async () => {
    sound.playClick();
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(currentIdx + 1);
      setCurrentAnswer(null);
      setLastFeedback(null);
      setStage('PLAYING');
    } else {
      // Completed all questions -> submit session to server!
      setLoading(true);
      try {
        const submission = await cbeApi.submitSession({
          studentId,
          missionId: mission!.id,
          answers: answersList
        });

        if (submission.result.leveledUp) {
          sound.playLevelUp();
        } else if (submission.result.scorePercentage >= 60) {
          sound.playCorrect();
        } else {
          sound.playIncorrect();
        }

        if (submission.result.scorePercentage >= 60 || submission.result.leveledUp) {
          setIsCelebrationOpen(true);
        }

        setSessionResult(submission.result);
        setQuestionReviews(submission.questionReviews);
        setStage('SUMMARY');
        onMissionCompleted(submission.result);
      } catch (err) {
        console.error('Session submission error:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-card border-2 border-line rounded-3xl w-full max-w-2xl min-h-[520px] max-h-[92vh] flex flex-col shadow-2xl overflow-hidden relative text-foreground">
        {/* Top Navigation HUD */}
        <div className="bg-surface border-b border-line p-3.5 px-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="text-muted hover:text-foreground text-sm font-bold flex items-center gap-1 cursor-pointer"
            >
              ✕ Exit
            </button>
            <div className="h-4 w-[1px] bg-line" />
            <span className="text-xs md:text-sm font-bold text-foreground truncate max-w-[200px]">
              {mission?.title || 'Learning Mission'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {stage === 'PLAYING' && (
              <div className="flex items-center gap-1.5 text-xs text-foreground font-bold bg-card px-2.5 py-1 rounded-full border border-line">
                <span>Q {currentIdx + 1} of {questions.length}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsTutorOpen(true)}
              className="flex items-center gap-1.5 text-xs bg-reward border border-line text-foreground font-black px-3 py-1 rounded-full transition-all cursor-pointer shadow-sm"
            >
              <span>🦉</span>
              <span className="hidden sm:inline">Ask Mwalimu</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 flex flex-col justify-center">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-bold text-[#0E7A3D]">Loading your adventure...</p>
            </div>
          ) : stage === 'INTRO' && mission ? (
            /* STAGE 1: INTRO & CONCEPT LEARN */
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center gap-4 bg-surface border border-line rounded-2xl p-4">
                <div className="w-16 h-16 rounded-2xl bg-reward border-2 border-line flex items-center justify-center text-4xl shadow-md shrink-0">
                  {mission.characterAvatar === 'cheetah' ? '🐆' : mission.characterAvatar === 'lion' ? '🦁' : '🦉'}
                </div>
                <div>
                  <div className="text-xs text-primary font-black uppercase tracking-wider">
                    Mission Briefing with {mission.characterName}
                  </div>
                  <h2 className="text-xl font-black text-foreground">
                    {mission.id?.includes('kisw') && mission.swahiliTitle ? mission.swahiliTitle : mission.title}
                  </h2>
                </div>
              </div>

              {/* Story Context */}
              <div className="bg-card border-2 border-line rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-cta uppercase tracking-wider">
                  🌱 Story Context
                </h4>
                <p className="text-sm text-foreground leading-relaxed">
                  {mission.storyContext}
                </p>
                {lesson?.conceptIntro && (
                  <p className="text-sm text-muted leading-relaxed border-t border-line pt-2">
                    {lesson.conceptIntro}
                  </p>
                )}
              </div>

              {/* Kenyan Context & Vocabulary */}
              {lesson?.didYouKnowKenyanFact && (
                <div className="bg-reward-soft border border-reward-soft-border rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-reward-soft-text">
                  <span className="text-lg">🇰🇪</span>
                  <div>
                    <span className="font-bold">Kenyan CBE Insight: </span>
                    {lesson.didYouKnowKenyanFact}
                  </div>
                </div>
              )}

              {/* Rewards Preview */}
              <div className="flex items-center justify-between p-3.5 bg-surface border border-line rounded-2xl text-xs font-bold">
                <span className="text-muted">Mission Rewards:</span>
                <div className="flex items-center gap-3">
                  <span className="text-primary font-black">+{mission.xpReward} XP ⚡</span>
                  <span className="text-reward-foreground font-black inline-flex items-center gap-1">
                    <span>+{mission.coinReward} Coins</span>
                    <CoinIcon size={15} />
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartQuestions}
                className="w-full py-4 rounded-2xl bg-cta text-on-cta font-black text-lg tracking-wide shadow-xl transition-all transform active:scale-98 cursor-pointer flex items-center justify-center gap-2 min-h-[56px]"
              >
                <span>LET'S PLAY!</span>
                <span>🚀</span>
              </button>
            </div>
          ) : (stage === 'PLAYING' || stage === 'FEEDBACK') && currentQ ? (
            /* STAGE 2: QUESTION CHALLENGE & FEEDBACK */
            <div className="space-y-6 animate-fade-in">
              {/* Progress bar */}
              <div className="w-full bg-surface rounded-full h-3 overflow-hidden border border-line">
                <div
                  className="bg-cta h-full transition-all duration-300"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>

              {/* Question Renderer */}
              <QuestionRenderer
                question={currentQ}
                selectedAnswer={currentAnswer}
                onSelectAnswer={setCurrentAnswer}
                disabled={stage === 'FEEDBACK'}
                attemptId={`session_${mission?.id}_${currentIdx}`}
              />

              {/* Feedback Drawer */}
              {stage === 'FEEDBACK' && lastFeedback && (
                <div className="bg-[#E8F8F0] border-2 border-emerald-500 rounded-2xl p-4 space-y-2 animate-fade-in shadow-md">
                  <div className="flex items-center gap-2 text-[#0E7A3D] font-bold text-sm">
                    <span className="text-lg">💡</span>
                    <span>Explanation & CBE Learning Concept:</span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#1E1B4B]">
                    Correct Answer: {resolveCorrectAnswerText(currentQ)}
                  </p>
                  <p className="text-xs md:text-sm text-[#4A4A6A] leading-relaxed">
                    {lastFeedback.explanation}
                  </p>
                </div>
              )}
            </div>
          ) : stage === 'SUMMARY' && sessionResult ? (
            /* STAGE 3: SUMMARY & REWARD SCREEN */
            <div className="space-y-6 text-center py-4 animate-fade-in">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-5xl shadow-xl shadow-amber-950/20">
                {sessionResult.scorePercentage >= 80 ? '🏆' : '🌟'}
              </div>

              <div>
                <h2 className="text-2xl md:text-3xl font-black text-[#1E1B4B]">
                  {sessionResult.scorePercentage >= 80 ? 'Hongera Sana! Great Job!' : 'Mission Completed!'}
                </h2>
                <p className="text-sm text-[#0E7A3D] font-bold mt-1">
                  You scored {sessionResult.scorePercentage}% ({sessionResult.correctAnswersCount}/{sessionResult.totalQuestions} correct)
                </p>
              </div>

              {/* Level Up Banner */}
              {sessionResult.leveledUp && (
                <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-black font-black p-3.5 rounded-2xl shadow-xl animate-pulse text-sm md:text-base">
                  🎉 LEVEL UP! You reached Level {sessionResult.newLevel}!
                </div>
              )}

              {/* Stats Rewards */}
              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                <div className="bg-card border-2 border-line rounded-2xl p-4 shadow-sm">
                  <span className="text-xs text-[#6B6488] uppercase font-bold">XP Earned</span>
                  <div className="text-2xl font-black text-[#0E7A3D] mt-1">
                    +{sessionResult.xpEarned} ⚡
                  </div>
                </div>
                <div className="bg-card border-2 border-line rounded-2xl p-4 shadow-sm">
                  <span className="text-xs text-[#6B6488] uppercase font-bold">Coins Earned</span>
                  <div className="text-2xl font-black text-[#B45309] mt-1 inline-flex items-center justify-center gap-1.5">
                    <span>+{sessionResult.coinsEarned}</span>
                    <CoinIcon size={22} />
                  </div>
                </div>
              </div>

              {/* Newly Unlocked Achievements */}
              {sessionResult.unlockedAchievements.length > 0 && (
                <div className="bg-card border-2 border-[#F5B301] rounded-2xl p-4 text-left space-y-2 shadow-sm">
                  <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">
                    🎖️ New Achievement Unlocked!
                  </span>
                  {sessionResult.unlockedAchievements.map(ach => (
                    <div key={ach.id} className="flex items-center gap-3">
                      <span className="text-2xl">🏅</span>
                      <div>
                        <h4 className="text-sm font-bold text-[#1E1B4B]">{ach.title}</h4>
                        <p className="text-xs text-[#6B6488]">{ach.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Questions Review Accordion */}
              <div className="text-left bg-card border border-line rounded-2xl p-4 space-y-3 shadow-sm">
                <h4 className="text-xs font-bold text-[#6B6488] uppercase tracking-wider">
                  Review & Competency Feedback ({questionReviews.length} questions)
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {questionReviews.map((rev, idx) => (
                    <div
                      key={rev.questionId}
                      className={`p-2.5 rounded-xl border text-xs leading-relaxed ${
                        rev.isCorrect
                          ? 'border-emerald-500/40 bg-[#E8F8F0] text-[#1E1B4B]'
                          : 'border-amber-500/40 bg-[#FFF8EB] text-[#1E1B4B]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold mb-1">
                        <span className={rev.isCorrect ? 'text-[#0E7A3D]' : 'text-[#B45309]'}>
                          {rev.isCorrect ? '✅ Question ' + (idx + 1) + ' Correct' : '💡 Question ' + (idx + 1) + ' Review'}
                        </span>
                      </div>
                      <p className="text-[#4A4A6A]">{rev.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onClose();
                }}
                className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base shadow-xl transition-all cursor-pointer"
              >
                RETURN TO WORLD MAP 🗺️
              </button>
            </div>
          ) : null}
        </div>

        {/* Bottom Action Footer for Question Playing */}
        {(stage === 'PLAYING' || stage === 'FEEDBACK') && (
          <div className="bg-surface border-t border-line p-4 px-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsTutorOpen(true)}
              className="text-xs text-primary font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>💡 Need a hint? Ask Mwalimu</span>
            </button>

            {stage === 'PLAYING' ? (
              <button
                type="button"
                disabled={currentAnswer === null || currentAnswer === undefined || currentAnswer === ''}
                onClick={handleCheckAnswer}
                className="px-6 py-3 rounded-xl bg-cta text-on-cta font-black text-sm shadow-md disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer min-h-[44px]"
              >
                CHECK ANSWER
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-6 py-3 rounded-xl bg-cta text-on-cta font-black text-sm shadow-md transition-all cursor-pointer flex items-center gap-1.5 min-h-[44px]"
              >
                <span>{currentIdx + 1 < questions.length ? 'NEXT QUESTION' : 'SEE RESULTS'}</span>
                <span>➔</span>
              </button>
            )}
          </div>
        )}

        {/* Embedded Socratic AI Tutor Modal */}
        <AITutorModal
          isOpen={isTutorOpen}
          onClose={() => setIsTutorOpen(false)}
          studentName={studentName}
          gradeName={gradeName}
          activeQuestion={stage === 'PLAYING' || stage === 'FEEDBACK' ? currentQ : null}
          activeTopic={mission?.title}
        />

        {/* Quest Completion & Level-Up Confetti Celebration Modal */}
        {sessionResult && (
          <CelebrationModal
            isOpen={isCelebrationOpen}
            onClose={() => setIsCelebrationOpen(false)}
            title={sessionResult.leveledUp ? 'Hongera Sana! Level Up!' : 'Hongera Sana! Quest Cleared!'}
            subtitle={`You earned +${sessionResult.xpEarned} XP and +${sessionResult.coinsEarned} Shilingi Coins!`}
            xpEarned={sessionResult.xpEarned}
            coinsEarned={sessionResult.coinsEarned}
            currentXp={420 + sessionResult.xpEarned}
            currentLevel={sessionResult.newLevel || 3}
            leveledUp={sessionResult.leveledUp}
          />
        )}
      </div>
    </div>
  );
};
