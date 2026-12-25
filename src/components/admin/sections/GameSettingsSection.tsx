import React, { useEffect, useState } from 'react';
import { RefreshCw, Save, Sliders } from 'lucide-react';
import {
  adminService,
  AdminServiceError,
  GameSettingsConfig
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminSectionSkeleton,
  ConfirmDialog,
  ErrorState
} from '../ui/AdminPrimitives.js';

interface Props {
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const SETTING_FIELDS: Array<{
  key: keyof GameSettingsConfig;
  label: string;
  help: string;
  min: number;
  max: number;
  unit: string;
}> = [
  {
    key: 'baseXpPerCorrect',
    label: 'Base XP per Correct Answer',
    help: 'Core experience points earned for each correctly answered question (recommended: 5–25).',
    min: 1,
    max: 100,
    unit: 'XP'
  },
  {
    key: 'speedBonusXp',
    label: 'Speed / Effort Bonus XP',
    help: 'Additional XP awarded for fast or persistent completion (recommended: 0–15).',
    min: 0,
    max: 50,
    unit: 'XP'
  },
  {
    key: 'streakBonusXp',
    label: 'Daily Streak Bonus XP',
    help: 'Extra XP multiplier granted when a learner extends their daily streak.',
    min: 0,
    max: 100,
    unit: 'XP'
  },
  {
    key: 'maxHearts',
    label: 'Maximum Learner Hearts',
    help: 'Maximum heart capacity before Practice Mode kicks in (risky if set below 3).',
    min: 1,
    max: 10,
    unit: 'hearts'
  },
  {
    key: 'heartRegenMinutes',
    label: 'Heart Regeneration Interval',
    help: 'Minutes required to regenerate 1 heart (risky if set above 60 minutes).',
    min: 5,
    max: 180,
    unit: 'minutes'
  }
];

const GameSettingsSection: React.FC<Props> = ({ onToast }) => {
  const [original, setOriginal] = useState<GameSettingsConfig | null>(null);
  const [draft, setDraft] = useState<GameSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    const res = await adminService.getGameSettings();
    if (res.error) setError(res.error);
    setOriginal(res.settings);
    setDraft(res.settings);
    setLoading(false);
  };

  useEffect(() => {
    loadSettings();
  }, []);

  if (loading || !draft || !original) return <AdminSectionSkeleton rows={5} />;
  if (error) {
    return (
      <ErrorState
        message={error.message}
        onRetry={error.isAccessDenied ? undefined : loadSettings}
      />
    );
  }

  const validationErrors: string[] = [];
  for (const field of SETTING_FIELDS) {
    const val = draft[field.key];
    if (!Number.isFinite(val) || val < field.min || val > field.max) {
      validationErrors.push(`${field.label} must be between ${field.min} and ${field.max}.`);
    }
  }

  const hasChanges = SETTING_FIELDS.some(f => draft[f.key] !== original[f.key]);
  const isRiskyChange =
    draft.maxHearts < 3 ||
    draft.heartRegenMinutes > 60 ||
    Math.abs(draft.baseXpPerCorrect - original.baseXpPerCorrect) >= 15;

  const handleConfirmSave = async () => {
    setSaving(true);
    const res = await adminService.updateGameSettings(draft);
    setSaving(false);
    setConfirmOpen(false);
    if (res.error) {
      onToast(res.error.message, 'error');
    } else {
      setOriginal(draft);
      onToast('Game settings saved and written to the audit log.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Game Settings
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Tune XP pacing and heart mechanics stored in <code className="font-mono">public.game_settings</code>. Every change is audited.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSettings}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reload
        </button>
      </div>

      <AdminCard
        title="Economy & Progression Parameters"
        subtitle="Changes take effect immediately for active learners after confirmation"
        actions={
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Sliders className="w-3.5 h-3.5" />
            Validated
          </span>
        }
      >
        <div className="space-y-5 max-w-2xl">
          {SETTING_FIELDS.map(field => (
            <div
              key={field.key}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0">
                <label
                  htmlFor={`setting-${field.key}`}
                  className="block text-sm font-bold text-slate-900 dark:text-white"
                >
                  {field.label}
                </label>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{field.help}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  id={`setting-${field.key}`}
                  type="number"
                  min={field.min}
                  max={field.max}
                  value={draft[field.key]}
                  onChange={e =>
                    setDraft({
                      ...draft,
                      [field.key]: Number(e.target.value)
                    })
                  }
                  className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-bold text-right tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 w-14">
                  {field.unit}
                </span>
              </div>
            </div>
          ))}

          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-900 dark:text-rose-200 space-y-1"
            >
              {validationErrors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={!hasChanges}
              onClick={() => setDraft(original)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40"
            >
              Reset Unsaved Changes
            </button>
            <button
              type="button"
              disabled={!hasChanges || validationErrors.length > 0}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-40"
            >
              <Save className="w-3.5 h-3.5" />
              Save Game Settings
            </button>
          </div>
        </div>
      </AdminCard>

      <ConfirmDialog
        open={confirmOpen}
        title={isRiskyChange ? 'Confirm Risky Game Settings Change' : 'Save Game Settings?'}
        description={
          isRiskyChange
            ? 'You are making a significant change to learner hearts or XP pacing. Please confirm you want to apply this globally and record it in the audit log.'
            : 'These updated values will be written to public.game_settings and logged in admin_audit_log.'
        }
        confirmLabel="Apply & Log Changes"
        tone={isRiskyChange ? 'danger' : 'primary'}
        busy={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSave}
      />
    </div>
  );
};

export default GameSettingsSection;
