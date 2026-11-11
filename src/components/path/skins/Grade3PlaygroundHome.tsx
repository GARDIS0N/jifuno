import React from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../../types/cbe.js';
import { CurriculumSubject, CurriculumQuest } from '../../../data/curriculum/index.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { StreakFlame } from '../../common/StreakFlame.js';
import { useReducedMotionPreference } from '../../../utils/motion.js';
import { sound } from '../../../utils/soundEffects.js';
import { grade3Motion } from '../../../motion/motionPresets.js';

interface Props {
  student: StudentProfile;
  subjects: CurriculumSubject[];
  activeSubject: CurriculumSubject;
  nextQuest: CurriculumQuest | null;
  onSelectSubject: (id: string) => void;
  onStartQuest: (id: string) => void;
  language?: 'en' | 'sw';
}

const subjectTokens = ['--tile-1', '--tile-2', '--tile-3', '--tile-4', '--tile-5'];

export const Grade3PlaygroundHome: React.FC<Props> = ({
  student, subjects, activeSubject, nextQuest, onSelectSubject, onStartQuest, language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const name = (student as any).name || student.fullName || 'Mwanafunzi';

  return (
    <motion.main {...grade3Motion.screenTransition(reducedMotion)} className="grade3-home mx-auto w-full max-w-2xl space-y-4 px-3 py-2 text-left sm:px-0">
      <header className="grade3-panel flex items-center justify-between gap-2 rounded-[28px] border p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grade3-avatar flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 text-2xl" aria-hidden="true">🦜</div>
          <div className="min-w-0">
            <p className="grade3-accent text-base font-extrabold uppercase tracking-wider">Grade 3 Champion</p>
            <h1 className="grade3-title truncate text-2xl font-extrabold leading-tight">Habari, {name}!</h1>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div className="grade3-chip flex min-h-10 items-center gap-1.5 rounded-full border px-3 font-extrabold" aria-label={`${student.xp || 150} XP`}>
            <span aria-hidden="true">⭐</span><span>{student.xp || 150} XP</span>
          </div>
          <div className="grade3-chip flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 text-sm font-bold">
            <StreakFlame streakDays={student.streakDays || 3} /><span>{student.streakDays || 3} day streak</span>
          </div>
        </div>
      </header>

      <section className="grade3-hero relative overflow-hidden rounded-[28px] border p-5 pt-8" aria-label="Next lesson">
        <motion.div {...grade3Motion.kasukuBob(reducedMotion)} className="grade3-mascot absolute -top-1 right-2 z-20 sm:right-5">
          <Kasuku mood="happy" size={104} peeking />
        </motion.div>
        <div className="relative z-10 max-w-[68%] space-y-3 sm:max-w-[72%]">
          <p className="grade3-accent text-base font-extrabold uppercase tracking-wide">{language === 'sw' ? 'Somo Linalofuata' : 'Ready for your next quest?'}</p>
          <h2 className="grade3-title text-xl font-extrabold leading-tight sm:text-2xl">
            {nextQuest ? (language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title) : 'Pick a subject to begin'}
          </h2>
          {nextQuest && <p className="grade3-muted text-base font-semibold">{language === 'sw' ? 'Tuzo: +20 XP' : 'Reward: +20 XP and stars'}</p>}
        </div>
        {nextQuest && <motion.button type="button" whileTap={reducedMotion ? undefined : { scale: 0.92, rotate: [-1, 1, 0] }} whileHover={reducedMotion ? undefined : { scale: 1.02 }} onClick={() => { sound.playClick(); onStartQuest(nextQuest.id); }} className="grade3-cta relative z-10 mt-4 min-h-14 w-full rounded-full px-5 text-lg font-extrabold">
          {language === 'sw' ? 'CHEZA SASA' : 'PLAY NOW'} <span aria-hidden="true">→</span>
        </motion.button>}
      </section>

      <section aria-labelledby="grade3-subjects-title" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="grade3-subjects-title" className="grade3-title text-lg font-extrabold">{language === 'sw' ? 'Chagua Somo' : 'Pick a subject'}</h2>
          <span className="grade3-muted text-base">{subjects.length} {language === 'sw' ? 'masomo' : 'subjects'}</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {subjects.map((subject, index) => {
            const selected = subject.id === activeSubject?.id;
            const kiswahili = subject.id.toLowerCase().includes('kisw');
            return <motion.button key={subject.id} type="button" whileTap={reducedMotion ? undefined : { scale: 0.97 }} onClick={() => { sound.playClick(); onSelectSubject(subject.id); }} aria-pressed={selected}
              className={`grade3-subject flex min-h-[124px] flex-col items-start justify-between rounded-[26px] border p-3 text-left active:scale-[0.98] sm:min-h-[144px] sm:p-4 ${selected ? 'is-selected' : ''}`}
              style={{ '--subject-tile': kiswahili ? 'var(--tile-2)' : `var(${subjectTokens[index % subjectTokens.length]})` } as React.CSSProperties}>
              <span className="grade3-subject-icon flex h-11 w-11 items-center justify-center rounded-2xl"><SubjectIcon subject={subject.id} grade="3" size={24} /></span>
              <span className="grade3-subject-name text-base font-extrabold leading-tight">{language === 'sw' ? subject.title?.sw || subject.title?.en : subject.title?.en}</span>
            </motion.button>;
          })}
        </div>
      </section>
    </motion.main>
  );
};
