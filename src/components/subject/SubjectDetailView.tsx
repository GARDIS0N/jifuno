import React, { useState } from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../types/cbe.js';
import {
  getCurriculumGrade,
  CurriculumSubject,
  CurriculumStrand,
  CurriculumSubStrand,
  CurriculumQuest
} from '../../data/curriculum/index.js';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { CurriculumIcon } from '../common/CurriculumIcon';
import { CoinIcon } from '../common/CoinIcon.js';
import { useGradeUI } from '../../utils/themeManager.js';

interface Props {
  subjectId: string;
  student: StudentProfile;
  onBack: () => void;
  onStartQuest: (questId: string) => void;
}

export const SubjectDetailView: React.FC<Props> = ({
  subjectId,
  student,
  onBack,
  onStartQuest
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();
  const grade = getCurriculumGrade(student.gradeId) || null;
  const subject: CurriculumSubject | undefined = grade
    ? grade.subjects.find((s: CurriculumSubject) => s.id === subjectId) || grade.subjects[0]
    : undefined;

  const [expandedStrandIds, setExpandedStrandIds] = useState<string[]>([
    subject?.strands[0]?.id || ''
  ]);

  if (!grade || !subject) {
    return (
      <div className="max-w-xl mx-auto p-6 bg-card border border-line rounded-3xl text-center space-y-4">
        <h2 className="text-xl font-black text-foreground">
          {student.gradeId.replace('grade-', 'Grade ')} lessons are coming soon
        </h2>
        <p className="text-sm text-muted-foreground">
          We are verifying official KICD-aligned lessons for this grade so you only see grade-appropriate questions.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-primary text-white font-bold cursor-pointer"
        >
          Back
        </button>
      </div>
    );
  }

  const toggleStrand = (strandId: string) => {
    sound.playClick();
    setExpandedStrandIds(prev =>
      prev.includes(strandId) ? prev.filter(id => id !== strandId) : [...prev, strandId]
    );
  };

  const getMascotReaction = (sub: CurriculumSubject) => {
    if (gradeUI.isGrade5) {
      return { mascot: '⚡', quote: 'High intensity CBC challenge! Clear all missions to dominate the board.' };
    }
    if (gradeUI.isGrade6) {
      return { mascot: '📊', quote: 'Systematic competency progression. Target 100% strand accuracy.' };
    }
    if (gradeUI.isGrade4) {
      return { mascot: '🦊', quote: 'Mbweha says: Read the story clues carefully and discover the answers!' };
    }
    if (sub.id.includes('math')) return { mascot: '🦜', quote: 'Twende! Kasuku loves counting seeds and solving puzzles!' };
    if (sub.id.includes('kiswahili')) return { mascot: '🦁', quote: 'Lugha yetu, fahari yetu! Karibu tusome Kiswahili kitukufu.' };
    if (sub.id.includes('english')) return { mascot: '🦉', quote: 'Words give us wings! Read stories, build fluency, and soar.' };
    if (sub.id.includes('science')) return { mascot: '🔬', quote: 'Young scientists! Observe nature, test experiments, and discover.' };
    if (sub.id.includes('agri')) return { mascot: '🌱', quote: 'Shamba letu! Learn to nurture seedlings and care for our soil.' };
    if (sub.id.includes('social')) return { mascot: '🧭', quote: 'Tembea Kenya! Explore our counties, history, and beautiful land.' };
    if (sub.id.includes('creative')) return { mascot: '🎨', quote: 'Sanaa na Muziki! Express rhythm, drawing, and vibrant colors.' };
    return { mascot: '🌟', quote: 'Every CBC quest brings you closer to your dreams. You can do this!' };
  };

  const mascotReaction = getMascotReaction(subject);

  // Grade-aware container styles
  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] rounded-[18px]'
    : gradeUI.isGrade4
    ? 'border-2 border-line shadow-card rounded-card'
    : 'border-2 border-line shadow-card rounded-card';

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto pb-10">
      {/* Top Breadcrumb & Return */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onBack();
          }}
          className={`flex items-center gap-2 px-4 py-2 bg-card border-2 border-line hover:bg-surface text-xs font-bold text-foreground transition-all cursor-pointer min-h-[44px] ${
            gradeUI.isGrade5
              ? 'rounded-[12px] border-[2px] border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]'
              : gradeUI.isGrade6
              ? 'rounded-[14px] border border-[#D6D6E2]'
              : 'rounded-full'
          }`}
        >
          <span>←</span>
          <span>Back to Subject Hub / Nyuma</span>
        </button>

        <span className={`text-xs font-bold px-3 py-1 border ${
          gradeUI.isGrade5
            ? 'rounded-[10px] bg-[#FFD60A] text-[#0D0D0D] border-[2px] border-[#0D0D0D] font-black'
            : gradeUI.isGrade6
            ? 'rounded-[12px] bg-surface text-foreground border border-line'
            : 'rounded-full bg-surface text-foreground border-line'
        }`}>
          {grade.name.en} • {grade.name.sw}
        </span>
      </div>

      {/* Subject Hero Header */}
      <motion.div
        initial={reducedMotion ? {} : { opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reducedMotion ? { duration: 0 } : springTransition}
        className={`p-6 md:p-8 bg-card relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${cardBorderClass}`}
      >
        <div className="flex items-center gap-5">
          <div
            className={`w-18 h-18 flex items-center justify-center shrink-0 border-2 ${
              gradeUI.isGrade5
                ? 'rounded-[14px] border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D]'
                : gradeUI.isGrade6
                ? 'rounded-[16px] border border-line'
                : 'rounded-2xl'
            }`}
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--line)'
            }}
          >
            <CurriculumIcon name={subject.icon} size={36} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span
                className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-cta text-on-cta"
              >
                KICD LEARNING AREA
              </span>
              <span className="text-xs text-muted font-mono font-bold">
                Order: #{subject.order}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-foreground mt-1">
              {subject.title.en}
            </h2>
            <p className="text-sm text-primary font-bold italic">
              {subject.title.sw}
            </p>
            <p className="text-xs text-muted mt-2 max-w-xl leading-relaxed">
              {subject.description.en}
            </p>
          </div>
        </div>

        {/* Mascot / Reaction Speech Bubble */}
        <div className={`p-4 flex items-center gap-3.5 max-w-xs shrink-0 ${
          gradeUI.isGrade5
            ? 'rounded-[14px] bg-surface border-[2px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D]'
            : gradeUI.isGrade6
            ? 'rounded-[14px] bg-surface border border-line'
            : 'rounded-2xl bg-surface border border-line shadow-sm'
        }`}>
          <span className="text-3xl shrink-0">{mascotReaction.mascot}</span>
          <p className="text-xs text-foreground font-medium leading-relaxed italic">
            "{mascotReaction.quote}"
          </p>
        </div>
      </motion.div>

      {/* Strands & Winding Sub-strand Quest Paths */}
      <div className="space-y-5">
        <h3 className="text-base font-black text-foreground flex items-center gap-2">
          <span>📚</span>
          <span>
            Curriculum Strands & Quests ({subject.strands.length} {subject.strands.length === 1 ? 'Strand' : 'Strands'})
          </span>
        </h3>

        {subject.strands.map((strand: CurriculumStrand, sIdx: number) => {
          const isExpanded = expandedStrandIds.includes(strand.id);

          return (
            <motion.div
              key={strand.id}
              initial={reducedMotion ? {} : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: sIdx * 0.05 }}
              className={`bg-card overflow-hidden ${cardBorderClass}`}
            >
              {/* Strand Accordion Header */}
              <button
                type="button"
                onClick={() => toggleStrand(strand.id)}
                className="w-full p-4 md:p-5 flex items-center justify-between text-left hover:bg-surface transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 flex items-center justify-center shrink-0 border ${
                    gradeUI.isGrade5
                      ? 'rounded-[10px] bg-surface border-[2px] border-[#0D0D0D]'
                      : gradeUI.isGrade6
                      ? 'rounded-[12px] bg-surface border border-line text-foreground'
                      : 'rounded-xl bg-surface border-line text-foreground'
                  }`}>
                    <CurriculumIcon name={strand.icon} size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-cta">
                        Strand {sIdx + 1}
                      </span>
                      {strand.sourceStatus.includes('TODO') && (
                        <span className="text-[10px] bg-reward text-foreground border border-line px-2 py-0.2 rounded-md font-bold">
                          KICD Draft
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-black text-foreground">{strand.title.en}</h4>
                    <p className="text-xs text-muted italic">{strand.title.sw}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted hidden sm:inline">
                    {strand.subStrands.length} {strand.subStrands.length === 1 ? 'Sub-strand' : 'Sub-strands'}
                  </span>
                  <span className="text-base text-muted">
                    {isExpanded ? '▲' : '▼'}
                  </span>
                </div>
              </button>

              {/* Strand Details & Winding Node Trail */}
              {isExpanded && (
                <div className="p-4 md:p-6 border-t border-line bg-card space-y-6">
                  <p className="text-xs text-foreground leading-relaxed max-w-3xl">
                    {strand.description.en}
                  </p>

                  {/* Sub-strands List */}
                  {strand.subStrands.map((subStrand: CurriculumSubStrand, ssIdx: number) => (
                    <div
                      key={subStrand.id}
                      className={`p-4 md:p-5 space-y-4 bg-surface/50 border border-line ${
                        gradeUI.isGrade5
                          ? 'rounded-[12px] border-[2px] border-[#0D0D0D]'
                          : gradeUI.isGrade6
                          ? 'rounded-[14px]'
                          : 'rounded-2xl'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
                        <div>
                          <div className="text-[10px] font-mono text-cta uppercase tracking-wider font-bold">
                            Sub-strand {sIdx + 1}.{ssIdx + 1}
                          </div>
                          <h5 className="text-sm font-bold text-foreground">
                            {subStrand.title.en}
                          </h5>
                          <p className="text-xs text-muted italic">
                            {subStrand.title.sw}
                          </p>
                        </div>
                        <span className="text-xs text-muted font-bold">
                          {subStrand.quests.length} {subStrand.quests.length === 1 ? 'Quest' : 'Quests'}
                        </span>
                      </div>

                      {/* Quests Winding Nodes Path */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                        {subStrand.quests.map((quest: CurriculumQuest, qIdx: number) => {
                          const isCompleted = student.completedMissionIds?.includes(quest.id);
                          const isFirst = qIdx === 0;
                          const prevQuest = qIdx > 0 ? subStrand.quests[qIdx - 1] : null;
                          const isUnlocked = isFirst || isCompleted || (prevQuest && student.completedMissionIds?.includes(prevQuest.id));

                          return (
                            <div
                              key={quest.id}
                              className={`p-4 border-2 transition-all flex flex-col justify-between gap-3 ${
                                gradeUI.isGrade5
                                  ? 'rounded-[12px] border-[2px] border-[#0D0D0D]'
                                  : gradeUI.isGrade6
                                  ? 'rounded-[14px] border border-line'
                                  : 'rounded-2xl border-line'
                              } ${
                                isCompleted
                                  ? 'bg-card border-reward text-foreground shadow-sm'
                                  : isUnlocked
                                  ? 'bg-card border-cta text-foreground shadow-sm'
                                  : 'bg-card/60 border-line text-muted opacity-60'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  {/* Node status avatar */}
                                  <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-base font-black shrink-0 ${
                                      isCompleted
                                        ? 'bg-reward text-foreground font-black'
                                        : isUnlocked
                                        ? 'bg-cta text-on-cta animate-pulse font-black'
                                        : 'bg-surface text-muted'
                                    }`}
                                  >
                                    {isCompleted ? '⭐' : isUnlocked ? '▶' : '🔒'}
                                  </div>
                                  <div>
                                    <h6 className="text-xs font-black text-foreground">
                                      {quest.title.en}
                                    </h6>
                                    <p className="text-[11px] text-muted italic">
                                      {quest.title.sw}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 text-[10px] font-bold shrink-0">
                                  <span className="text-primary font-black">⚡ +{quest.xpReward}</span>
                                  <span className="text-reward-foreground bg-reward px-1.5 py-0.5 rounded font-black inline-flex items-center gap-1">
                                    <CoinIcon size={12} />
                                    <span>+{quest.coinReward}</span>
                                  </span>
                                </div>
                              </div>

                              <p className="text-[11px] text-muted leading-relaxed line-clamp-2">
                                {quest.storyContext.en}
                              </p>

                              {/* Competency & Action Footer */}
                              <div className="flex items-center justify-between pt-2 border-t border-line">
                                <span className="text-[10px] text-muted truncate max-w-[150px] font-bold">
                                  🎯 {quest.cbeCompetencies[0] || 'Learning'}
                                </span>

                                <button
                                  type="button"
                                  disabled={!isUnlocked}
                                  onClick={() => {
                                    sound.playClick();
                                    onStartQuest(quest.id);
                                  }}
                                  className={`px-3.5 py-1.5 font-black text-xs transition-all cursor-pointer min-h-[44px] ${
                                    gradeUI.isGrade5
                                      ? 'rounded-[10px] border-[2px] border-[#0D0D0D]'
                                      : gradeUI.isGrade6
                                      ? 'rounded-[12px]'
                                      : 'rounded-xl'
                                  } ${
                                    isCompleted
                                      ? 'bg-reward hover:opacity-90 text-foreground shadow-sm'
                                      : isUnlocked
                                      ? 'bg-cta hover:opacity-90 text-on-cta shadow-md'
                                      : 'bg-surface text-muted cursor-not-allowed'
                                  }`}
                                >
                                  {isCompleted ? 'Replay ↺' : isUnlocked ? 'Play Now ➔' : 'Locked 🔒'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
