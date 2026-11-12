/**
 * Jifuno "For You" Personalised Learning Discovery Experience
 *
 * Categorized discovery hub:
 * 1. Recommended For You (Top Hero Pick with transparent pedagogical explanation)
 * 2. Recommended Revision (Spaced repetition items due today)
 * 3. Topics to Improve (Foundational prerequisites & weak topics)
 * 4. Continue Learning (Next steps along CBC syllabus)
 * 5. Your Next Challenge (Level 3 challenges & boss quests)
 * 6. Curriculum Learning Games (Interactive puzzles matching student's interests)
 * 7. Recently Mastered Topics (Progress celebrations)
 *
 * Adheres strictly to:
 * - Grade-specific skins and theme tokens (Grades 3, 4, 5, 6).
 * - Mobile-first responsive layouts (360px+ width).
 * - Transparent educational reasons on every card.
 * - Zero infinite scroll or engagement manipulation.
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import {
  recommendationEngine,
  RecommendationCatalog,
  EducationalRecommendationItem
} from '../../services/recommendationEngine.js';
import { learnerIntelligenceService, LearnerIntelligenceProfile } from '../../services/learnerIntelligenceService.js';
import { learningEventsService } from '../../services/learningEventsService.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { Mbweha } from '../mascot/Mbweha.js';

interface Props {
  student: StudentProfile;
  onStartQuest: (questId: string) => void;
  language?: 'en' | 'sw';
}

export const ForYouDiscoveryView: React.FC<Props> = ({
  student,
  onStartQuest,
  language = 'en'
}) => {
  const gradeUI = useGradeUI();
  const reducedMotion = useReducedMotionPreference();

  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState<RecommendationCatalog | null>(null);
  const [profile, setProfile] = useState<LearnerIntelligenceProfile | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const learnerProfile = await learnerIntelligenceService.getLearnerProfile(
          student.id,
          student.gradeId || 'grade-4'
        );
        const userInterests = (student as any).interests || [];
        const recCatalog = await recommendationEngine.generateCatalog({
          profile: learnerProfile,
          userInterests
        });

        if (isMounted) {
          setProfile(learnerProfile);
          setCatalog(recCatalog);
          setLoading(false);

          // Track impressions for top hero recommendation
          learningEventsService.trackLearningEvent({
            learnerId: student.id,
            eventType: 'RECOMMENDATION_IMPRESSED',
            gradeId: student.gradeId || 'grade-4',
            questId: recCatalog.heroRecommendation?.questId,
            payload: {
              category: recCatalog.heroRecommendation?.category,
              score: recCatalog.heroRecommendation?.score
            }
          }).catch(() => {});
        }
      } catch (err) {
        console.warn('[ForYouView] Recommendation catalog generation exception:', err);
        if (isMounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [student.id, student.gradeId]);

  const handleSelectRecommendation = (item: EducationalRecommendationItem) => {
    sound.playClick();
    learningEventsService.trackLearningEvent({
      learnerId: student.id,
      eventType: 'RECOMMENDATION_CLICKED',
      gradeId: student.gradeId || 'grade-4',
      subjectId: item.subjectId,
      strandId: item.strandId,
      questId: item.questId,
      payload: {
        category: item.category,
        score: item.score,
        reason: item.reason.en
      }
    }).catch(() => {});

    // Track voluntary preference if subject chosen willingly
    learnerIntelligenceService.recordVoluntaryPreference(student.id, item.subjectId);

    onStartQuest(item.questId);
  };

  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-foreground shadow-[5px_5px_0_var(--color-foreground)] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-line shadow-card rounded-[18px]'
    : gradeUI.isGrade4
    ? 'border-2 border-line shadow-card rounded-card'
    : 'border-2 border-line shadow-card rounded-card';

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 py-8 px-4 text-left animate-pulse">
        <div className="h-44 bg-card/60 rounded-3xl border-2 border-line" />
        <div className="h-32 bg-card/40 rounded-2xl border border-line" />
        <div className="h-32 bg-card/40 rounded-2xl border border-line" />
      </div>
    );
  }

  if (!catalog) {
    return null;
  }

  const hero = catalog.heroRecommendation;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 py-4 px-3 sm:px-4 text-left select-none">
      {/* 1. Header Banner with Grade Mascot */}
      <div className={`relative overflow-hidden p-6 md:p-8 bg-card border-2 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${cardBorderClass}`}>
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-black bg-cta text-on-cta shadow-sm uppercase tracking-wide">
              {language === 'sw' ? 'Kwako Wewe' : 'For You'}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-surface border border-line text-foreground">
              {language === 'sw' ? 'Mfumo Mahiri wa CBC' : 'Adaptive CBC Path'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            {language === 'sw'
              ? `Jambo, ${student.fullName || 'Mwanafunzi'}! Masomo Yako Maalum`
              : `Hello, ${student.fullName || 'Learner'}! Your Personalised Mix`}
          </h1>

          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            {language === 'sw'
              ? 'Mapendekezo yaliyochaguliwa kulingana na uwezo wako, mada zinazohitaji marudio, na mchepuo wako wa CBC.'
              : 'Handpicked learning activities tailored to your mastery, upcoming revisions, and curriculum goals.'}
          </p>
        </div>

        {/* Mascot representation */}
        <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center self-center md:self-auto">
          {gradeUI.isGrade3 ? (
            <Kasuku mood="happy" size={100} speechText="Wewe ni hodari!" />
          ) : (
            <Mbweha mood="cheering" size={100} speechText="Twende kazi!" />
          )}
        </div>
      </div>

      {/* 2. Top Hero Recommendation Card */}
      {hero && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-wider text-muted flex items-center gap-2">
              <span>🌟</span>
              <span>{language === 'sw' ? 'Pendekezo Kuu Kwako' : 'Top Recommendation For You'}</span>
            </h3>
            <span className="text-xs font-bold text-cta">
              {hero.badgeText ? (language === 'sw' ? hero.badgeText.sw : hero.badgeText.en) : 'Top Pick'}
            </span>
          </div>

          <motion.div
            whileHover={reducedMotion ? {} : { scale: 1.01 }}
            whileTap={reducedMotion ? {} : { scale: 0.99 }}
            onClick={() => handleSelectRecommendation(hero)}
            className={`p-6 bg-gradient-to-br from-card via-card to-surface border-2 transition-all cursor-pointer ${cardBorderClass}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-primary text-white">
                    {language === 'sw' ? hero.subjectTitle.sw : hero.subjectTitle.en}
                  </span>
                  <span className="text-xs font-bold text-muted">
                    • {language === 'sw' ? (hero.strandTitle.sw || hero.strandTitle.en) : hero.strandTitle.en}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-foreground">
                  {language === 'sw' ? (hero.questTitle.sw || hero.questTitle.en) : hero.questTitle.en}
                </h2>

                {/* Transparent Pedagogical Reason */}
                <div className="p-3 bg-surface border border-line rounded-xl flex items-start gap-2.5 text-xs text-foreground">
                  <span className="text-base shrink-0">💡</span>
                  <p className="leading-relaxed font-medium">
                    <strong className="font-bold text-cta">
                      {language === 'sw' ? 'Kwa Nini Hili? ' : 'Why this? '}
                    </strong>
                    {language === 'sw' ? hero.reason.sw : hero.reason.en}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-line">
                <div className="flex items-center gap-3 text-xs font-bold text-muted">
                  <span className="flex items-center gap-1">
                    <span>⏱️</span>
                    <span>{hero.estimatedMinutes} min</span>
                  </span>
                  <span className="flex items-center gap-1 text-reward">
                    <span>🪙</span>
                    <span>+{hero.coinReward}</span>
                  </span>
                  <span className="flex items-center gap-1 text-cta">
                    <span>⚡</span>
                    <span>+{hero.xpReward} XP</span>
                  </span>
                </div>

                <button
                  type="button"
                  className="px-6 py-3 rounded-2xl bg-cta hover:bg-cta-hover text-on-cta font-black text-sm shadow-[0_4px_0_var(--color-cta-shadow)] cursor-pointer transition-transform active:translate-y-1"
                >
                  {language === 'sw' ? 'Anza Sasa' : 'Start Now'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* 3. Recommended Revision (Spaced Repetition) */}
      {catalog.recommendedRevision.length > 0 && (
        <RecommendationSection
          title={language === 'sw' ? 'Marudio Yanayopendekezwa' : 'Recommended Revision'}
          subtitle={language === 'sw' ? 'Weka mada zilizopita zikiwa safi kwenye kumbukumbu' : 'Lock previous topics into long-term memory'}
          icon="🔁"
          items={catalog.recommendedRevision}
          language={language}
          cardBorderClass={cardBorderClass}
          onSelect={handleSelectRecommendation}
        />
      )}

      {/* 4. Topics to Improve (Foundational Scaffolding) */}
      {catalog.practiceWeakTopics.length > 0 && (
        <RecommendationSection
          title={language === 'sw' ? 'Mada za Kuimarisha' : 'Topics to Improve'}
          subtitle={language === 'sw' ? 'Misingi thabiti ili kufungua umahiri wa juu' : 'Strengthen foundational building blocks'}
          icon="🛠️"
          items={catalog.practiceWeakTopics}
          language={language}
          cardBorderClass={cardBorderClass}
          onSelect={handleSelectRecommendation}
        />
      )}

      {/* 5. Continue Learning (Curriculum Progression) */}
      {catalog.continueLearning.length > 0 && (
        <RecommendationSection
          title={language === 'sw' ? 'Endelea Kujifunza' : 'Continue Learning'}
          subtitle={language === 'sw' ? 'Hatua inayofuata kwenye mtaala wako wa darasa' : 'Next steps on your grade syllabus'}
          icon="📚"
          items={catalog.continueLearning}
          language={language}
          cardBorderClass={cardBorderClass}
          onSelect={handleSelectRecommendation}
        />
      )}

      {/* 6. Your Next Challenge (Level 3 & Boss Challenges) */}
      {catalog.nextChallenges.length > 0 && (
        <RecommendationSection
          title={language === 'sw' ? 'Changamoto Yako Inayofuata' : 'Your Next Challenge'}
          subtitle={language === 'sw' ? 'Pima umahiri wako kwa maswali yenye nyota za ziada' : 'Test your skills with bonus star challenges'}
          icon="🏆"
          items={catalog.nextChallenges}
          language={language}
          cardBorderClass={cardBorderClass}
          onSelect={handleSelectRecommendation}
        />
      )}

      {/* 7. Curriculum Learning Games */}
      {catalog.curriculumGames.length > 0 && (
        <RecommendationSection
          title={language === 'sw' ? 'Michezo ya Masomo' : 'Curriculum Learning Games'}
          subtitle={language === 'sw' ? 'Jifunze kwa vitendo na mafumbo shirikishi' : 'Learn through puzzles and interactive games'}
          icon="🎮"
          items={catalog.curriculumGames}
          language={language}
          cardBorderClass={cardBorderClass}
          onSelect={handleSelectRecommendation}
        />
      )}

      {/* 8. Recently Mastered Topics Celebration */}
      {profile && profile.masteredStrandIds.length > 0 && (
        <div className={`p-6 bg-card border-2 ${cardBorderClass} space-y-4`}>
          <div className="flex items-center gap-2">
            <span className="text-xl">🎓</span>
            <h3 className="text-lg font-black text-foreground">
              {language === 'sw' ? 'Mada Ulizozimudu Hivi Karibuni' : 'Recently Mastered Topics'}
            </h3>
          </div>
          <p className="text-xs text-muted">
            {language === 'sw'
              ? 'Hongera sana! Umedhihirisha umahiri wa juu katika mada hizi za CBC:'
              : 'Outstanding effort! You have demonstrated proficient mastery in these CBC strands:'}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {profile.masteredStrandIds.slice(0, 6).map(strandId => {
              const mastery = profile.strandMasteries[strandId];
              return (
                <div
                  key={strandId}
                  className="px-3.5 py-1.5 rounded-full bg-success/10 border border-success/30 text-success text-xs font-black flex items-center gap-1.5"
                >
                  <span>✓</span>
                  <span>{mastery?.strandTitle || strandId}</span>
                  <span className="text-[10px] opacity-75">({mastery?.masteryPercentage || 85}%)</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface SectionProps {
  title: string;
  subtitle: string;
  icon: string;
  items: EducationalRecommendationItem[];
  language: 'en' | 'sw';
  cardBorderClass: string;
  onSelect: (item: EducationalRecommendationItem) => void;
}

const RecommendationSection: React.FC<SectionProps> = ({
  title,
  subtitle,
  icon,
  items,
  language,
  cardBorderClass,
  onSelect
}) => {
  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <h3 className="text-base sm:text-lg font-black text-foreground">{title}</h3>
        </div>
        <p className="text-xs text-muted">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map(item => (
          <div
            key={item.id}
            onClick={() => onSelect(item)}
            className={`p-4 bg-card border-2 hover:border-primary transition-all cursor-pointer flex flex-col justify-between gap-3 ${cardBorderClass}`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-surface border border-line text-muted">
                  {language === 'sw' ? item.subjectTitle.sw : item.subjectTitle.en}
                </span>
                {item.badgeText && (
                  <span className="text-[10px] font-bold text-cta">
                    {language === 'sw' ? item.badgeText.sw : item.badgeText.en}
                  </span>
                )}
              </div>

              <h4 className="text-sm font-black text-foreground line-clamp-1">
                {language === 'sw' ? (item.questTitle.sw || item.questTitle.en) : item.questTitle.en}
              </h4>

              <p className="text-xs text-muted leading-relaxed line-clamp-2">
                {language === 'sw' ? item.reason.sw : item.reason.en}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line text-[11px] font-bold text-muted">
              <span>⏱️ {item.estimatedMinutes} min</span>
              <span className="text-reward">🪙 +{item.coinReward}</span>
              <span className="text-cta">⚡ +{item.xpReward} XP</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
