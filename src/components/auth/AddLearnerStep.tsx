import React, { useState } from 'react';
import { UserPlus, CheckCircle2, Sparkles, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import { parentService } from '../../services/parentService.js';

export interface AddLearnerStepProps {
  existingLearners: StudentProfile[];
  onLearnerCreated: (learner: StudentProfile) => void;
  onFinishSetup: (allLearners: StudentProfile[]) => void;
}

const LEARNER_AVATARS = [
  { id: '🦁', label: 'Simba (Lion)' },
  { id: '🐆', label: 'Duma (Cheetah)' },
  { id: '🐘', label: 'Ndovu (Elephant)' },
  { id: '🦒', label: 'Twiga (Giraffe)' },
  { id: '🦓', label: 'Pundamilia (Zebra)' },
  { id: '🦉', label: 'Bundi (Wise Owl)' },
  { id: '🦅', label: 'Tai (Eagle)' },
  { id: '🐒', label: 'Kima (Monkey)' }
];

const GRADE_OPTIONS = [
  { id: 'grade-3', label: 'Grade 3' },
  { id: 'grade-4', label: 'Grade 4' },
  { id: 'grade-5', label: 'Grade 5' },
  { id: 'grade-6', label: 'Grade 6' }
];

export const AddLearnerStep: React.FC<AddLearnerStepProps> = ({
  existingLearners,
  onLearnerCreated,
  onFinishSetup
}) => {
  const [learners, setLearners] = useState<StudentProfile[]>(existingLearners);
  const [firstName, setFirstName] = useState('');
  const [gradeId, setGradeId] = useState('grade-4');
  const [avatar, setAvatar] = useState('🦁');
  const [learnerPin, setLearnerPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justAddedMessage, setJustAddedMessage] = useState<string | null>(null);

  const validateAndSaveLearner = async (): Promise<StudentProfile | null> => {
    setError(null);
    const cleanName = firstName.trim();
    if (!cleanName) {
      setError("Please enter your child's first name or nickname.");
      return null;
    }
    const cleanPin = learnerPin.replace(/\D/g, '').trim();
    if (cleanPin.length !== 4) {
      setError('Please set a 4-digit Learner PIN so your child can open their profile safely.');
      return null;
    }

    setLoading(true);
    try {
      const created = await parentService.createLearnerProfile({
        fullName: cleanName,
        gradeId,
        avatar,
        learnerPin: cleanPin
      });
      const nextList = [...learners, created];
      setLearners(nextList);
      onLearnerCreated(created);
      setJustAddedMessage(`${created.fullName} (${created.gradeId.replace('grade-', 'Grade ')}) added!`);
      setFirstName('');
      setLearnerPin('');
      return created;
    } catch (err: any) {
      setError(err?.message || 'Unable to create learner profile. Please try again.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleAddAnother = async (e: React.FormEvent) => {
    e.preventDefault();
    await validateAndSaveLearner();
  };

  const handleFinish = async () => {
    setError(null);
    if (firstName.trim()) {
      const saved = await validateAndSaveLearner();
      if (!saved) return;
      onFinishSetup([...learners, saved]);
      return;
    }
    if (learners.length === 0) {
      setError('Please add at least one learner profile before finishing setup.');
      return;
    }
    onFinishSetup(learners);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Step 4 of 4 • Family Learner Setup
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Add Learner Profile
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Create a learning profile for your child. No separate child email is needed.
        </p>
      </div>

      {learners.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Linked Learners ({learners.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {learners.map(l => (
              <div
                key={l.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 shadow-xs text-xs font-bold text-slate-800"
              >
                <span className="text-base">{l.avatar || '🦁'}</span>
                <span>{l.fullName}</span>
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  {l.gradeId.replace('grade-', 'G')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {justAddedMessage && !error && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{justAddedMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleAddAnother} className="space-y-4">
        <div>
          <label
            htmlFor="learner-first-name"
            className="block text-xs font-bold text-slate-700 mb-1.5"
          >
            Learner&apos;s First Name or Nickname
          </label>
          <input
            id="learner-first-name"
            type="text"
            value={firstName}
            onChange={e => {
              setFirstName(e.target.value);
              if (justAddedMessage) setJustAddedMessage(null);
            }}
            placeholder="e.g. Amina or Baraka"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Select Grade (CBC Grades 3–6)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {GRADE_OPTIONS.map(g => {
              const active = gradeId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGradeId(g.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Choose Avatar
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {LEARNER_AVATARS.map(item => {
              const selected = avatar === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAvatar(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className={`h-11 rounded-xl flex items-center justify-center text-xl border transition-all ${
                    selected
                      ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400/40 scale-105'
                      : 'bg-slate-50 border-slate-200 hover:bg-white'
                  }`}
                >
                  {item.id}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="learner-pin-input"
            className="block text-xs font-bold text-slate-700 mb-1"
          >
            4-Digit Learner PIN
          </label>
          <p className="text-[11px] text-slate-500 mb-1.5">
            Your child will enter this 4-digit PIN when tapping their avatar to start learning.
          </p>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="learner-pin-input"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={learnerPin}
              onChange={e => setLearnerPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4-digit PIN (e.g. 1234)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-3 px-4 rounded-xl border-2 border-emerald-600 bg-emerald-50/60 hover:bg-emerald-50 text-emerald-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add another learner</span>
          </button>

          <button
            type="button"
            onClick={handleFinish}
            disabled={loading}
            className="flex-1 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <span>{ loading ? 'Saving...' : 'Finish setup' }</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
