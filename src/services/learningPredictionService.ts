/**
 * Jifuno Pedagogical Learning Prediction & Gap Detection Service
 *
 * Capabilities:
 * - Traverses the Kenyan CBC curriculum prerequisite dependency graph.
 * - Detects foundational learning gaps when a learner struggles in downstream concepts.
 * - Generates early intervention recommendations with child-friendly pedagogical explanations.
 * - Non-diagnostic: Indicators are treated strictly as helpful learning pointers,
 *   never as permanent labels or diagnoses.
 * - $0 AI Cost: Completely deterministic graph traversal and statistical analysis.
 */

import {
  ALL_CURRICULUM_GRADES,
  getCurriculumGrade,
  getSubject,
  getStrand,
  getSubStrand,
  getQuest,
  CurriculumSubject,
  CurriculumStrand,
  CurriculumSubStrand,
  CurriculumQuest
} from '../data/curriculum/index.js';
import { StrandMastery } from '../types/cbe.js';

export interface LearningGapDiagnostic {
  id: string;
  learnerId: string;
  targetStrandId: string;
  targetStrandTitle: { en: string; sw?: string };
  prerequisiteStrandId: string;
  prerequisiteStrandTitle: { en: string; sw?: string };
  recommendedQuestId: string;
  recommendedQuestTitle: { en: string; sw?: string };
  confidenceScore: number; // 0.0 to 1.0
  pedagogicalReason: {
    en: string;
    sw: string;
  };
  indicatorType: 'PREREQUISITE_FOUNDATION' | 'CONCEPTUAL_REINFORCEMENT' | 'REVISION_CHECK';
  detectedAt: string;
}

// Built-in foundational prerequisite mappings for Kenyan CBC competencies
// when explicit curriculum nodes cross grade boundaries (e.g. Grade 4 Multiplication -> Grade 3 Addition)
const CBC_FOUNDATIONAL_PREREQUISITES: Record<
  string,
  { prereqStrandId: string; reasonEn: string; reasonSw: string }
> = {
  // Real curriculum strand IDs
  'strand-math-numbers': {
    prereqStrandId: 'strand-math-g3-numbers',
    reasonEn: 'Strengthening addition and skip-counting foundations makes multi-digit numbers and operations much easier to master!',
    reasonSw: 'Kuimarisha misingi ya kujumlisha hufanya nambari na shughuli zake kuwa rahisi kuelewa!'
  },
  'strand-eng-listening-reading': {
    prereqStrandId: 'strand-eng-g3-phonics',
    reasonEn: 'Practising phonics and key vocabulary words first will make reading comprehension smooth and fun.',
    reasonSw: 'Kujifunza sauti na msamiati kwanza hufanya kusoma na kuelewa kuwa rahisi na yenye kufurahisha.'
  },
  'strand-kisw-sarufi': {
    prereqStrandId: 'strand-kisw-g3-sauti',
    reasonEn: 'Practising sound patterns and syllable building makes sentence grammar feel natural and easy.',
    reasonSw: 'Kufanya mazoezi ya sauti na silabi hufanya sarufi ya sentensi kuwa nyepesi na rahisi.'
  },
  // Generic competency aliases
  'g4-math-multiplication': {
    prereqStrandId: 'g3-math-addition',
    reasonEn: 'Strengthening addition and skip-counting foundations makes multiplication much easier to master!',
    reasonSw: 'Kuimarisha misingi ya kujumlisha hufanya kuzidisha kuwa rahisi kuelewa!'
  },
  'g4-math-division': {
    prereqStrandId: 'g4-math-multiplication',
    reasonEn: 'Reviewing multiplication tables provides the building blocks for smooth division.',
    reasonSw: 'Kupitia majedwali ya kuzidisha hutoa msingi wa kugawa kwa urahisi.'
  },
  'g4-math-fractions': {
    prereqStrandId: 'g4-math-division',
    reasonEn: "Fractions build on sharing and division. Let's practice sharing equal parts!",
    reasonSw: 'Sehemu hujengwa juu ya kugawa kwa usawa. Hebu tufanye mazoezi ya kugawa sawasawa!'
  },
  'g5-math-fractions': {
    prereqStrandId: 'g4-math-fractions',
    reasonEn: 'Reviewing basic fractions helps you understand equivalent fractions with ease.',
    reasonSw: 'Kupitia sehemu za kimsingi husaidia kuelewa sehemu sawa kwa urahisi.'
  },
  'g5-math-decimals': {
    prereqStrandId: 'g4-math-place-value',
    reasonEn: "Decimals connect directly to tenths and place value. Let's review place values first!",
    reasonSw: 'Desimali zimeunganishwa moja kwa moja na thamani ya nafasi. Hebu tupitie thamani kwanza!'
  },
  'g4-eng-reading': {
    prereqStrandId: 'g3-eng-vocabulary',
    reasonEn: 'Practising key vocabulary words first will make reading comprehension smooth and fun.',
    reasonSw: 'Kujifunza msamiati kwanza hufanya kusoma na kuelewa kuwa rahisi na yenye kufurahisha.'
  },
  'g4-eng-writing': {
    prereqStrandId: 'g3-eng-sentence-structures',
    reasonEn: 'Sentence building exercises will help you write complete stories with confidence.',
    reasonSw: 'Mazoezi ya kuunda sentensi yatakusaidia kuandika hadithi kwa ujasiri.'
  },
  'g4-kisw-kusoma': {
    prereqStrandId: 'g3-kisw-msamiati',
    reasonEn: 'Building your Kiswahili vocabulary gives you confidence when reading passages.',
    reasonSw: 'Kukuza msamiati wako wa Kiswahili kunakupa ujasiri mkubwa unaposoma vifungu.'
  },
  'g4-sci-matter': {
    prereqStrandId: 'g3-sci-environment',
    reasonEn: 'Reviewing properties of everyday materials helps understand states of matter.',
    reasonSw: 'Kupitia sifa za vitu vya kila siku husaidia kuelewa hali mbalimbali za maada.'
  }
};

export class LearningPredictionService {
  /**
   * Evaluates historical performance and identifies prerequisite gaps requiring early intervention.
   */
  public predictLearningGaps(params: {
    learnerId: string;
    gradeId?: string;
    strandMasteries: Record<string, StrandMastery>;
  }): LearningGapDiagnostic[] {
    const { learnerId, strandMasteries } = params;
    const diagnostics: LearningGapDiagnostic[] = [];

    // 1. Inspect all recorded strand masteries where learner is currently struggling
    for (const [strandId, mastery] of Object.entries(strandMasteries)) {
      // Trigger evaluation when learner has at least 2 attempts and mastery is below 65%
      if (mastery.totalAttempts >= 2 && mastery.masteryPercentage < 65) {
        // A. Check explicit mapped CBC foundational prerequisite
        const mapped = this.findFoundationalPrerequisite(strandId);
        if (mapped) {
          const prereqMastery = strandMasteries[mapped.prereqStrandId];
          // If prerequisite is also weak (<70%) or not yet completed, flag intervention
          if (!prereqMastery || prereqMastery.masteryPercentage < 70) {
            const targetStrand = getStrand(strandId);
            const prereqStrand = getStrand(mapped.prereqStrandId);
            const remedialQuest = this.findFirstQuestForStrand(mapped.prereqStrandId);

            const confidence = prereqMastery
              ? Math.min(0.95, (100 - prereqMastery.masteryPercentage) / 100)
              : 0.85;

            diagnostics.push({
              id: `gap-${learnerId}-${strandId}-${mapped.prereqStrandId}`,
              learnerId,
              targetStrandId: strandId,
              targetStrandTitle: targetStrand?.title || { en: strandId },
              prerequisiteStrandId: mapped.prereqStrandId,
              prerequisiteStrandTitle: prereqStrand?.title || { en: mapped.prereqStrandId },
              recommendedQuestId: remedialQuest.id,
              recommendedQuestTitle: remedialQuest.title,
              confidenceScore: Number(confidence.toFixed(2)),
              pedagogicalReason: {
                en: mapped.reasonEn,
                sw: mapped.reasonSw
              },
              indicatorType: 'PREREQUISITE_FOUNDATION',
              detectedAt: new Date().toISOString()
            });
          }
        }

        // B. Check curriculum-defined prerequisiteIds
        const currentStrand = getStrand(strandId);
        if (currentStrand && currentStrand.prerequisiteIds && currentStrand.prerequisiteIds.length > 0) {
          for (const prereqId of currentStrand.prerequisiteIds) {
            const prereqMastery = strandMasteries[prereqId];
            if (!prereqMastery || prereqMastery.masteryPercentage < 70) {
              const prereqStrand = getStrand(prereqId);
              const remedialQuest = this.findFirstQuestForStrand(prereqId);

              if (!diagnostics.some(d => d.prerequisiteStrandId === prereqId)) {
                diagnostics.push({
                  id: `gap-${learnerId}-${strandId}-${prereqId}`,
                  learnerId,
                  targetStrandId: strandId,
                  targetStrandTitle: currentStrand.title,
                  prerequisiteStrandId: prereqId,
                  prerequisiteStrandTitle: prereqStrand?.title || { en: prereqId },
                  recommendedQuestId: remedialQuest.id,
                  recommendedQuestTitle: remedialQuest.title,
                  confidenceScore: 0.80,
                  pedagogicalReason: {
                    en: `Strengthening ${prereqStrand?.title?.en || 'the foundation'} will unlock progress in ${currentStrand.title.en}!`,
                    sw: `Kuimarisha ${prereqStrand?.title?.sw || 'msingi'} kutafungua njia ya maendeleo katika ${currentStrand.title.sw || currentStrand.title.en}!`
                  },
                  indicatorType: 'PREREQUISITE_FOUNDATION',
                  detectedAt: new Date().toISOString()
                });
              }
            }
          }
        }
      }
    }

    return diagnostics;
  }

  private findFoundationalPrerequisite(
    strandId: string
  ): { prereqStrandId: string; reasonEn: string; reasonSw: string } | undefined {
    if (CBC_FOUNDATIONAL_PREREQUISITES[strandId]) {
      return CBC_FOUNDATIONAL_PREREQUISITES[strandId];
    }
    for (const [key, val] of Object.entries(CBC_FOUNDATIONAL_PREREQUISITES)) {
      if (strandId.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(strandId.toLowerCase())) {
        return val;
      }
    }
    return undefined;
  }

  private findFirstQuestForStrand(strandId: string): CurriculumQuest {
    const strand = getStrand(strandId);
    if (strand && strand.subStrands && strand.subStrands.length > 0) {
      for (const sub of strand.subStrands) {
        if (sub.quests && sub.quests.length > 0) {
          return sub.quests[0];
        }
      }
    }
    return {
      id: `quest-${strandId}-remedial`,
      subStrandId: strandId,
      order: 1,
      title: { en: 'Foundational Practice Quest', sw: 'Mazoezi ya Kimsingi' },
      storyContext: { en: 'Build confidence with bite-sized foundational steps.', sw: 'Jenga ujasiri kwa hatua ndogo za kimsingi.' },
      characterName: 'Rafiki',
      characterAvatar: 'owl',
      difficulty: 1,
      estimatedMinutes: 4,
      xpReward: 20,
      coinReward: 8,
      cbeCompetencies: ['Critical thinking and problem solving'],
      cbeValues: ['Responsibility'],
      prerequisiteQuestIds: [],
      questions: [],
      sourceStatus: 'OFFICIAL_KICD'
    };
  }
}

export const learningPredictionService = new LearningPredictionService();
