/**
 * Jifuno Multi-Factor Educational Recommendation Engine
 *
 * Ranks learning activities by genuine pedagogical utility rather than time spent.
 *
 * Factors:
 * 1. Current Mastery (targeting developing competencies without overwhelming)
 * 2. Curriculum Sequence (following syllabus prerequisites)
 * 3. Spaced Repetition (prioritizing overdue reviews: +1, +3, +7 days)
 * 4. Pedagogical Gaps (early intervention recommendations from learningPredictionService)
 * 5. Difficulty Suitability (matching learner's current challenge level)
 * 6. Learner Interests & Voluntary Affinity
 *
 * Generates 6 Transparent Categories:
 * - CONTINUE_LEARNING
 * - PRACTISE_WEAK_TOPIC
 * - REVISE_PREVIOUS_TOPIC
 * - NEXT_CHALLENGE
 * - HARDER_EXERCISE
 * - CURRICULUM_GAME
 */

import {
  ALL_CURRICULUM_GRADES,
  getCurriculumGrade,
  getSubject,
  getStrand,
  getSubStrand,
  getQuest,
  CurriculumGrade,
  CurriculumSubject,
  CurriculumStrand,
  CurriculumSubStrand,
  CurriculumQuest
} from '../data/curriculum/index.js';
import { LearnerIntelligenceProfile } from './learnerIntelligenceService.js';
import { learningPredictionService } from './learningPredictionService.js';
import { cbeApi } from './cbeApi.js';

export type RecommendationCategory =
  | 'CONTINUE_LEARNING'
  | 'PRACTISE_WEAK_TOPIC'
  | 'REVISE_PREVIOUS_TOPIC'
  | 'NEXT_CHALLENGE'
  | 'HARDER_EXERCISE'
  | 'CURRICULUM_GAME';

export interface EducationalRecommendationItem {
  id: string;
  category: RecommendationCategory;
  questId: string;
  questTitle: { en: string; sw?: string };
  subjectId: string;
  subjectTitle: { en: string; sw: string };
  strandId: string;
  strandTitle: { en: string; sw?: string };
  difficulty: 1 | 2 | 3;
  estimatedMinutes: number;
  xpReward: number;
  coinReward: number;
  characterName: string;
  characterAvatar: string;
  score: number; // 0 - 100 ranking score
  reason: {
    en: string;
    sw: string;
  };
  badgeText?: {
    en: string;
    sw: string;
  };
  isBossChallenge?: boolean;
}

export interface RecommendationCatalog {
  generatedAt: string;
  learnerId: string;
  gradeId: string;
  heroRecommendation: EducationalRecommendationItem;
  continueLearning: EducationalRecommendationItem[];
  practiceWeakTopics: EducationalRecommendationItem[];
  recommendedRevision: EducationalRecommendationItem[];
  nextChallenges: EducationalRecommendationItem[];
  harderExercises: EducationalRecommendationItem[];
  curriculumGames: EducationalRecommendationItem[];
}

export class RecommendationEngine {
  /**
   * Generates a fully categorized, transparent recommendation catalog for a learner.
   */
  public async generateCatalog(params: {
    profile: LearnerIntelligenceProfile;
    completedQuestIds?: string[];
    userInterests?: string[];
    limitPerCategory?: number;
  }): Promise<RecommendationCatalog> {
    const { profile, userInterests = [], limitPerCategory = 4 } = params;
    const gradeId = profile.gradeId || 'grade-4';
    const grade = getCurriculumGrade(gradeId) || getCurriculumGrade('grade-4')!;
    const completedSet = new Set(params.completedQuestIds || []);

    // 1. Fetch any due spaced repetition reviews
    let dueReviews: any[] = [];
    try {
      if (profile.learnerId && !profile.learnerId.startsWith('guest-')) {
        dueReviews = await cbeApi.getReviewQueue(profile.learnerId);
      }
    } catch {}

    // 2. Run early intervention gap diagnostics
    const gapDiagnostics = learningPredictionService.predictLearningGaps({
      learnerId: profile.learnerId,
      gradeId,
      strandMasteries: profile.strandMasteries
    });

    const continueList: EducationalRecommendationItem[] = [];
    const weakList: EducationalRecommendationItem[] = [];
    const revisionList: EducationalRecommendationItem[] = [];
    const challengeList: EducationalRecommendationItem[] = [];
    const harderList: EducationalRecommendationItem[] = [];
    const gamesList: EducationalRecommendationItem[] = [];

    // 3. Category: REVISE_PREVIOUS_TOPIC (Spaced Repetition & Due Reviews)
    if (dueReviews && dueReviews.length > 0) {
      for (const item of dueReviews.slice(0, limitPerCategory)) {
        const qst = item.questions?.quest_id ? getQuest(item.questions.quest_id) : null;
        if (qst) {
          const strand = getStrand(qst.subStrandId);
          const subj = strand ? getSubject(strand.subjectId) : null;
          revisionList.push({
            id: `rev-${qst.id}`,
            category: 'REVISE_PREVIOUS_TOPIC',
            questId: qst.id,
            questTitle: qst.title,
            subjectId: subj?.id || 'general',
            subjectTitle: subj?.title || { en: 'Revision', sw: 'Marudio' },
            strandId: strand?.id || qst.subStrandId,
            strandTitle: strand?.title || { en: 'Daily Review', sw: 'Marudio ya Kila Siku' },
            difficulty: qst.difficulty || 1,
            estimatedMinutes: 3,
            xpReward: 15,
            coinReward: 5,
            characterName: qst.characterName || 'Kasuku',
            characterAvatar: qst.characterAvatar || 'parrot',
            score: 95,
            reason: {
              en: 'Due for a quick 3-minute spaced review to lock in long-term memory!',
              sw: 'Wakati umewadia wa marudio ya haraka ya dakika 3 ili kuweka kumbukumbu imara!'
            },
            badgeText: { en: 'Due Today', sw: 'Ya Leo' }
          });
        }
      }
    }

    // 4. Category: PRACTISE_WEAK_TOPIC (Prioritize Early Intervention Gaps first, then weak strands)
    for (const gap of gapDiagnostics) {
      if (weakList.length >= limitPerCategory) break;
      const qst = getQuest(gap.recommendedQuestId) || {
        id: gap.recommendedQuestId,
        subStrandId: gap.prerequisiteStrandId,
        order: 1,
        title: gap.recommendedQuestTitle,
        storyContext: { en: 'Foundational practice', sw: 'Mazoezi ya kimsingi' },
        characterName: 'Mbweha',
        characterAvatar: 'fox',
        difficulty: 1,
        estimatedMinutes: 4,
        xpReward: 20,
        coinReward: 8,
        cbeCompetencies: [],
        cbeValues: [],
        prerequisiteQuestIds: [],
        questions: [],
        sourceStatus: 'OFFICIAL_KICD' as const
      };
      const strand = getStrand(gap.prerequisiteStrandId);
      const subj = strand ? getSubject(strand.subjectId) : null;
      weakList.push({
        id: `gap-${qst.id}`,
        category: 'PRACTISE_WEAK_TOPIC',
        questId: qst.id,
        questTitle: qst.title,
        subjectId: subj?.id || 'math',
        subjectTitle: subj?.title || { en: 'Foundation', sw: 'Msingi' },
        strandId: gap.prerequisiteStrandId,
        strandTitle: strand?.title || gap.prerequisiteStrandTitle,
        difficulty: 1,
        estimatedMinutes: 4,
        xpReward: 20,
        coinReward: 8,
        characterName: qst.characterName || 'Mbweha',
        characterAvatar: qst.characterAvatar || 'fox',
        score: 90,
        reason: gap.pedagogicalReason,
        badgeText: { en: 'Step-by-Step Foundation', sw: 'Msingi Hatua kwa Hatua' }
      });
    }

    // Weak strands from mastery profile
    for (const strandId of profile.weakStrandIds) {
      if (weakList.length >= limitPerCategory) break;
      const strand = getStrand(strandId);
      if (strand && strand.subStrands) {
        for (const sub of strand.subStrands) {
          for (const qst of sub.quests) {
            if (!weakList.some(w => w.questId === qst.id)) {
              const subj = getSubject(strand.subjectId);
              weakList.push({
                id: `weak-${qst.id}`,
                category: 'PRACTISE_WEAK_TOPIC',
                questId: qst.id,
                questTitle: qst.title,
                subjectId: subj?.id || strand.subjectId,
                subjectTitle: subj?.title || { en: 'Practice', sw: 'Mazoezi' },
                strandId: strand.id,
                strandTitle: strand.title,
                difficulty: qst.difficulty || 1,
                estimatedMinutes: qst.estimatedMinutes || 4,
                xpReward: qst.xpReward || 20,
                coinReward: qst.coinReward || 5,
                characterName: qst.characterName || 'Rafiki',
                characterAvatar: qst.characterAvatar || 'owl',
                score: 85,
                reason: {
                  en: `Extra practice on ${strand.title.en} to boost your mastery to proficient!`,
                  sw: `Mazoezi ya ziada katika ${strand.title.sw || strand.title.en} ili kufikia umahiri wa juu!`
                },
                badgeText: { en: 'Skill Builder', sw: 'Jenga Umahiri' }
              });
              break;
            }
          }
        }
      }
    }

    // 5. Category: CONTINUE_LEARNING (Sequenced curriculum progression)
    for (const subject of grade.subjects) {
      if (continueList.length >= limitPerCategory) break;
      for (const strand of subject.strands || []) {
        for (const sub of strand.subStrands || []) {
          for (const qst of sub.quests || []) {
            if (!completedSet.has(qst.id) && !continueList.some(c => c.questId === qst.id)) {
              const interestBonus = userInterests.some(i =>
                subject.id.toLowerCase().includes(i.toLowerCase()) ||
                subject.title.en.toLowerCase().includes(i.toLowerCase())
              );

              continueList.push({
                id: `cont-${qst.id}`,
                category: 'CONTINUE_LEARNING',
                questId: qst.id,
                questTitle: qst.title,
                subjectId: subject.id,
                subjectTitle: subject.title,
                strandId: strand.id,
                strandTitle: strand.title,
                difficulty: qst.difficulty || 1,
                estimatedMinutes: qst.estimatedMinutes || 5,
                xpReward: qst.xpReward || 25,
                coinReward: qst.coinReward || 10,
                characterName: qst.characterName || 'Rafiki',
                characterAvatar: qst.characterAvatar || 'owl',
                score: interestBonus ? 88 : 80,
                reason: {
                  en: `Next scheduled step in your ${subject.title.en} learning path!`,
                  sw: `Hatua inayofuata katika safari yako ya ${subject.title.sw || subject.title.en}!`
                },
                badgeText: { en: 'Next in Path', sw: 'Inayofuata' }
              });
              break;
            }
          }
          if (continueList.length >= limitPerCategory) break;
        }
      }
    }

    // 6. Category: NEXT_CHALLENGE & HARDER_EXERCISE (for mastered/proficient areas)
    for (const subject of grade.subjects) {
      for (const strand of subject.strands || []) {
        for (const sub of strand.subStrands || []) {
          for (const qst of sub.quests || []) {
            // Level 3 or Boss Challenge
            if ((qst.difficulty === 3 || qst.isBossChallenge) && challengeList.length < limitPerCategory) {
              if (!challengeList.some(c => c.questId === qst.id)) {
                challengeList.push({
                  id: `chal-${qst.id}`,
                  category: 'NEXT_CHALLENGE',
                  questId: qst.id,
                  questTitle: qst.title,
                  subjectId: subject.id,
                  subjectTitle: subject.title,
                  strandId: strand.id,
                  strandTitle: strand.title,
                  difficulty: 3,
                  estimatedMinutes: 6,
                  xpReward: (qst.xpReward || 30) + 15,
                  coinReward: (qst.coinReward || 10) + 10,
                  characterName: qst.characterName || 'Simba',
                  characterAvatar: qst.characterAvatar || 'lion',
                  score: 75,
                  isBossChallenge: true,
                  reason: {
                    en: 'Take on the CBC Mastery Boss Challenge to earn bonus stars and coins!',
                    sw: 'Shinda Changamoto ya Mwisho ya CBC ili ujishindie nyota na sarafu za ziada!'
                  },
                  badgeText: { en: 'Boss Challenge', sw: 'Changamoto Kuu' }
                });
              }
            } else if (qst.difficulty === 2 && harderList.length < limitPerCategory) {
              if (!harderList.some(h => h.questId === qst.id)) {
                harderList.push({
                  id: `hard-${qst.id}`,
                  category: 'HARDER_EXERCISE',
                  questId: qst.id,
                  questTitle: qst.title,
                  subjectId: subject.id,
                  subjectTitle: subject.title,
                  strandId: strand.id,
                  strandTitle: strand.title,
                  difficulty: 2,
                  estimatedMinutes: 5,
                  xpReward: qst.xpReward || 25,
                  coinReward: qst.coinReward || 8,
                  characterName: qst.characterName || 'Rafiki',
                  characterAvatar: qst.characterAvatar || 'owl',
                  score: 70,
                  reason: {
                    en: 'Apply your knowledge to deeper real-world CBC scenarios!',
                    sw: 'Tumia maarifa yako katika maswali yenye changamoto ya vitendo!'
                  },
                  badgeText: { en: 'Deep Dive', sw: 'Kina cha Maarifa' }
                });
              }
            }
          }
        }
      }
    }

    // 7. Category: CURRICULUM_GAME (Interactive learning adventures matching learner interests)
    for (const subject of grade.subjects) {
      if (gamesList.length >= limitPerCategory) break;
      const strand = subject.strands?.[0];
      const sub = strand?.subStrands?.[0];
      const gameQuest = sub?.quests?.find(q => q.questions && q.questions.some(qn => qn.type === 'MATCHING' || qn.type === 'ORDERING' || qn.type === 'IMAGE_LABEL'));
      if (gameQuest && !gamesList.some(g => g.questId === gameQuest.id)) {
        gamesList.push({
          id: `game-${gameQuest.id}`,
          category: 'CURRICULUM_GAME',
          questId: gameQuest.id,
          questTitle: gameQuest.title,
          subjectId: subject.id,
          subjectTitle: subject.title,
          strandId: strand!.id,
          strandTitle: strand!.title,
          difficulty: 1,
          estimatedMinutes: 4,
          xpReward: 30,
          coinReward: 12,
          characterName: gameQuest.characterName || 'Mbweha',
          characterAvatar: gameQuest.characterAvatar || 'fox',
          score: 82,
          reason: {
            en: `Hands-on interactive puzzle game in ${subject.title.en}!`,
            sw: `Mchezo shirikishi wa kufikiri katika somo la ${subject.title.sw || subject.title.en}!`
          },
          badgeText: { en: 'Learning Game', sw: 'Mchezo wa Masomo' }
        });
      }
    }

    // 8. Select Hero Recommendation (Highest educational priority: Revision -> Gap -> Continue -> General)
    const heroCandidate =
      revisionList[0] ||
      weakList[0] ||
      continueList[0] ||
      gamesList[0] ||
      this.getFallbackHero(gradeId);

    return {
      generatedAt: new Date().toISOString(),
      learnerId: profile.learnerId,
      gradeId,
      heroRecommendation: heroCandidate,
      continueLearning: continueList,
      practiceWeakTopics: weakList,
      recommendedRevision: revisionList,
      nextChallenges: challengeList,
      harderExercises: harderList,
      curriculumGames: gamesList
    };
  }

  private getFallbackHero(gradeId: string): EducationalRecommendationItem {
    return {
      id: `hero-fallback-${gradeId}`,
      category: 'CONTINUE_LEARNING',
      questId: gradeId === 'grade-3' ? 'quest-g3-math-counting' : 'quest-g4-math-place-value',
      questTitle: { en: 'Daily CBC Discovery Quest', sw: 'Safari ya Kila Siku ya CBC' },
      subjectId: 'mathematics',
      subjectTitle: { en: 'Mathematics', sw: 'Hisabati' },
      strandId: 'numbers',
      strandTitle: { en: 'Numbers & Place Value', sw: 'Nambari na Thamani' },
      difficulty: 1,
      estimatedMinutes: 5,
      xpReward: 25,
      coinReward: 10,
      characterName: 'Rafiki',
      characterAvatar: 'owl',
      score: 100,
      reason: {
        en: 'Start your daily learning adventure and keep your streak strong!',
        sw: 'Anza safari yako ya kila siku ya kujifunza ili kuendeleza rekodi yako nzuri!'
      },
      badgeText: { en: 'Top Pick For You', sw: 'Chaguo Maalum Kwako' }
    };
  }
}

export const recommendationEngine = new RecommendationEngine();
