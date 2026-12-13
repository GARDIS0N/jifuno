import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Eye,
  Flag,
  History,
  Play,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle
} from 'lucide-react';
import {
  adminService,
  AdminRoleAssignment,
  QuestionReviewAction,
  QuestionReviewEventItem
} from '../../services/adminService.js';
import { normalizeContentQuestion } from '../../data/curriculum/contentAdapter.js';
import { evaluateAnswer } from '../../utils/answerValidation.js';
import {
  getChecklistProgress,
  REVIEW_CHECKLIST_SECTIONS,
  ReviewQuestionRow,
  validateReviewQuestion
} from '../../utils/questionReviewValidator.js';
import { QuestionRenderer } from '../questions/QuestionRenderer.js';
import { ConfirmDialog, StatusBadge, toneForStatus } from './ui/AdminPrimitives.js';

interface Props {
  question: ReviewQuestionRow;
  events: QuestionReviewEventItem[];
  adminUsers: AdminRoleAssignment[];
  canReview: boolean;
  canPublish: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

function formatVerifiedAnswer(q: ReviewQuestionRow): string {
  switch (q.type) {
    case 'MULTIPLE_CHOICE':
    case 'SCENARIO':
    case 'IMAGE_LABEL':
    case 'LISTEN_CHOOSE':
    case 'READING_COMPREHENSION': {
      const match = (q.options || []).find(o => o.id === q.correct_option_id);
      return match ? `${match.id}: ${match.text}` : String(q.correct_option_id || '—');
    }
    case 'TRUE_FALSE':
      return q.correct_boolean === true ? 'TRUE' : q.correct_boolean === false ? 'FALSE' : '—';
    case 'FILL_BLANK':
    case 'WORD_BUILDER':
      return (q.fill_blank_answers || []).join(' | ') || '—';
    case 'NUMBER_ENTRY':
    case 'KENYAN_MONEY': {
      const na = q.metadata?.numericAnswer;
      const metaStr = na && na.value !== undefined ? `${na.value}${na.unit ? ` ${na.unit}` : ''} (tol ±${na.tolerance ?? 0})` : '';
      const fillStr = (q.fill_blank_answers || []).join(', ');
      return [metaStr, fillStr ? `Accepted: [${fillStr}]` : ''].filter(Boolean).join(' • ') || '—';
    }
    case 'MATCHING':
      return (q.matching_pairs || []).map(p => `${p.leftText} → ${p.rightText}`).join(' ; ') || '—';
    case 'ORDERING': {
      const byId = new Map((q.options || []).map(o => [o.id, o.text]));
      return (q.correct_order_ids || []).map((id, i) => `${i + 1}. ${byId.get(id) || id}`).join(' → ') || '—';
    }
    default:
      return '—';
  }
}

export const QuestionReviewWorkspace: React.FC<Props> = ({
  question,
  events,
  adminUsers,
  canReview,
  canPublish,
  onRefresh,
  onToast
}) => {
  const [activeTab, setActiveTab] = useState<'PREVIEW' | 'CHECKLIST' | 'EDIT' | 'METADATA' | 'HISTORY'>('PREVIEW');
  const [busy, setBusy] = useState(false);

  // Interactive Learner Preview state (reuses real learner QuestionRenderer + evaluateAnswer)
  const [learnerAnswer, setLearnerAnswer] = useState<any>(null);
  const [previewSubmitted, setPreviewSubmitted] = useState(false);
  const [previewIsCorrect, setPreviewIsCorrect] = useState<boolean | undefined>(undefined);

  // Checklist draft state
  const [checklist, setChecklist] = useState<Record<string, boolean>>(question.review_checklist || {});

  // Reassign reviewer state
  const [assignTarget, setAssignTarget] = useState<string>(question.assigned_reviewer_id || '');

  // Reason modal state
  const [confirmAction, setConfirmAction] = useState<{
    action: QuestionReviewAction;
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'primary' | 'danger';
    requireReason: boolean;
  } | null>(null);

  // Inline content edit form state
  const [editPrompt, setEditPrompt] = useState(question.prompt || '');
  const [editScenario, setEditScenario] = useState(question.story_scenario || '');
  const [editDifficulty, setEditDifficulty] = useState(question.difficulty || 'MEDIUM');
  const [editExplanation, setEditExplanation] = useState(question.explanation || '');
  const [editHint, setEditHint] = useState(question.hint || '');
  const [editCorrectOptionId, setEditCorrectOptionId] = useState(question.correct_option_id || '');
  const [editCorrectBoolean, setEditCorrectBoolean] = useState<boolean>(question.correct_boolean === true);
  const [editFillBlankText, setEditFillBlankText] = useState((question.fill_blank_answers || []).join(', '));
  const [editBlankTemplate, setEditBlankTemplate] = useState(question.blank_template || '');
  const [editOptionsJson, setEditOptionsJson] = useState(JSON.stringify(question.options || [], null, 2));
  const [editMatchingJson, setEditMatchingJson] = useState(JSON.stringify(question.matching_pairs || [], null, 2));
  const [editOrderIdsText, setEditOrderIdsText] = useState((question.correct_order_ids || []).join(', '));
  const [editNumericValue, setEditNumericValue] = useState(
    question.metadata?.numericAnswer?.value !== undefined ? String(question.metadata.numericAnswer.value) : ''
  );
  const [editNumericUnit, setEditNumericUnit] = useState(String(question.metadata?.numericAnswer?.unit ?? ''));
  const [editNumericTolerance, setEditNumericTolerance] = useState(
    String(question.metadata?.numericAnswer?.tolerance ?? 0)
  );
  const [editReason, setEditReason] = useState('');

  // Reset local preview & forms when selected question changes
  useEffect(() => {
    setLearnerAnswer(null);
    setPreviewSubmitted(false);
    setPreviewIsCorrect(undefined);
    setChecklist(question.review_checklist || {});
    setAssignTarget(question.assigned_reviewer_id || '');
    setEditPrompt(question.prompt || '');
    setEditScenario(question.story_scenario || '');
    setEditDifficulty(question.difficulty || 'MEDIUM');
    setEditExplanation(question.explanation || '');
    setEditHint(question.hint || '');
    setEditCorrectOptionId(question.correct_option_id || '');
    setEditCorrectBoolean(question.correct_boolean === true);
    setEditFillBlankText((question.fill_blank_answers || []).join(', '));
    setEditBlankTemplate(question.blank_template || '');
    setEditOptionsJson(JSON.stringify(question.options || [], null, 2));
    setEditMatchingJson(JSON.stringify(question.matching_pairs || [], null, 2));
    setEditOrderIdsText((question.correct_order_ids || []).join(', '));
    setEditNumericValue(
      question.metadata?.numericAnswer?.value !== undefined ? String(question.metadata.numericAnswer.value) : ''
    );
    setEditNumericUnit(String(question.metadata?.numericAnswer?.unit ?? ''));
    setEditNumericTolerance(String(question.metadata?.numericAnswer?.tolerance ?? 0));
    setEditReason('');
  }, [question.id, question.updated_at]);

  const validation = useMemo(() => validateReviewQuestion(question), [question]);
  const checklistProgress = useMemo(() => getChecklistProgress(checklist), [checklist]);

  const normalizedLearnerQuestion = useMemo(() => {
    try {
      return normalizeContentQuestion(question, question.sub_strand_id);
    } catch {
      return null;
    }
  }, [question]);

  const handleTestLearnerAnswer = () => {
    if (!normalizedLearnerQuestion) return;
    const ok = evaluateAnswer(normalizedLearnerQuestion, learnerAnswer);
    setPreviewIsCorrect(ok);
    setPreviewSubmitted(true);
  };

  const handleResetPreview = () => {
    setLearnerAnswer(null);
    setPreviewSubmitted(false);
    setPreviewIsCorrect(undefined);
  };

  const runTransition = async (action: QuestionReviewAction, reason?: string, extra?: { assignedTo?: string; curriculumFlag?: boolean }) => {
    setBusy(true);
    const res = await adminService.transitionQuestionReview(question.id, action, {
      reason,
      checklist,
      assignedTo: extra?.assignedTo,
      curriculumFlag: extra?.curriculumFlag,
      expectedUpdatedAt: question.updated_at || null
    });
    setBusy(false);
    setConfirmAction(null);
    if (!res.success || res.error) {
      onToast(res.error?.message || `Failed to run ${action}.`, 'error');
      return;
    }
    onToast(`Action ${action} recorded for ${question.id}.`, 'success');
    await onRefresh();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedOptions = question.options || [];
    let parsedMatching = question.matching_pairs || [];
    try {
      if (['MULTIPLE_CHOICE', 'SCENARIO', 'ORDERING', 'IMAGE_LABEL', 'LISTEN_CHOOSE', 'READING_COMPREHENSION'].includes(question.type)) {
        parsedOptions = JSON.parse(editOptionsJson);
      }
      if (question.type === 'MATCHING') {
        parsedMatching = JSON.parse(editMatchingJson);
      }
    } catch {
      onToast('Invalid JSON in options or matching_pairs.', 'error');
      return;
    }

    const patch: Record<string, unknown> = {
      prompt: editPrompt.trim(),
      story_scenario: editScenario.trim() || null,
      difficulty: editDifficulty,
      explanation: editExplanation.trim(),
      hint: editHint.trim()
    };

    if (['MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE', 'READING_COMPREHENSION'].includes(question.type)) {
      patch.options = parsedOptions;
      patch.correct_option_id = editCorrectOptionId.trim();
    } else if (question.type === 'TRUE_FALSE') {
      patch.correct_boolean = editCorrectBoolean;
    } else if (question.type === 'FILL_BLANK' || question.type === 'WORD_BUILDER') {
      patch.fill_blank_answers = editFillBlankText.split(',').map(s => s.trim()).filter(Boolean);
      patch.blank_template = editBlankTemplate.trim() || null;
    } else if (question.type === 'NUMBER_ENTRY' || question.type === 'KENYAN_MONEY') {
      const answers = editFillBlankText.split(',').map(s => s.trim()).filter(Boolean);
      patch.fill_blank_answers = answers;
      patch.blank_template = editBlankTemplate.trim() || null;
      const numVal = Number(editNumericValue);
      const tolVal = Number(editNumericTolerance);
      patch.metadata = {
        ...(question.metadata || {}),
        numericAnswer: {
          value: Number.isFinite(numVal) ? numVal : 0,
          tolerance: Number.isFinite(tolVal) && tolVal >= 0 ? tolVal : 0,
          unit: editNumericUnit.trim()
        }
      };
    } else if (question.type === 'MATCHING') {
      patch.matching_pairs = parsedMatching;
    } else if (question.type === 'ORDERING') {
      patch.options = parsedOptions;
      patch.correct_order_ids = editOrderIdsText.split(',').map(s => s.trim()).filter(Boolean);
    }

    setBusy(true);
    const res = await adminService.updateReviewQuestionContent(
      question.id,
      patch,
      editReason || 'Edited during admin review',
      question.updated_at || null
    );
    setBusy(false);
    if (!res.success || res.error) {
      onToast(res.error?.message || 'Failed to save content edit.', 'error');
      return;
    }
    onToast('Question updated and logged in review history.', 'success');
    setEditReason('');
    setActiveTab('PREVIEW');
    await onRefresh();
  };

  return (
    <div className="space-y-4 text-sm" data-testid="question-review-workspace">
      {/* Header status strip */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
          {question.id}
        </span>
        <StatusBadge label={`Review: ${question.review_status}`} tone={toneForStatus(question.review_status)} />
        <StatusBadge label={`Content: ${question.content_status}`} tone={toneForStatus(question.content_status)} />
        <StatusBadge label={`Verification: ${question.verification_status}`} tone={toneForStatus(question.verification_status)} />
        <StatusBadge label={question.type} tone="neutral" />
        <StatusBadge label={question.difficulty} tone="gold" />
        {question.curriculum_mapping_flagged && (
          <StatusBadge label="Curriculum Mapping Flagged" tone="red" />
        )}
      </div>

      {/* Curriculum breadcrumb */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 space-y-1">
        <div className="font-semibold text-slate-900 dark:text-white">
          {question.grade_id.toUpperCase()} &rsaquo; {question.learning_area_name || 'Learning Area'} &rsaquo;{' '}
          {question.strand_title || 'Strand'} &rsaquo; {question.sub_strand_title || question.sub_strand_id}
        </div>
        {question.learning_outcome_description && (
          <div className="text-[11px] text-slate-600 dark:text-slate-400">
            <span className="font-bold">Learning Outcome:</span> {question.learning_outcome_description}
          </div>
        )}
      </div>

      {/* Structural & Renderer Validation Banner */}
      <div
        className={`rounded-lg border px-3 py-2.5 text-xs ${
          validation.valid
            ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
            : 'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2 font-bold">
          <span className="inline-flex items-center gap-1.5">
            {validation.valid ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {validation.valid
              ? 'Technical & Learner-Renderer Checks Passed (Educational correctness still requires human verification)'
              : `${validation.errors.length} Structural / Grading Error(s) Detected`}
          </span>
          <span className="text-[11px] font-semibold">
            QA Checklist: {checklistProgress.checked}/{checklistProgress.total}
          </span>
        </div>
        {validation.errors.length > 0 && (
          <ul className="mt-1.5 list-disc pl-5 space-y-0.5">
            {validation.errors.map((e, i) => (
              <li key={i}>
                <span className="font-mono font-semibold">{e.code}</span>: {e.message}
              </li>
            ))}
          </ul>
        )}
        {validation.warnings.length > 0 && (
          <ul className="mt-1.5 list-disc pl-5 space-y-0.5 text-amber-800 dark:text-amber-300">
            {validation.warnings.map((w, i) => (
              <li key={i}>
                <span className="font-mono font-semibold">{w.code}</span>: {w.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'PREVIEW', label: 'Learner Preview', icon: <Eye className="w-3.5 h-3.5" /> },
          { id: 'CHECKLIST', label: `QA Checklist (${checklistProgress.checked}/${checklistProgress.total})`, icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
          { id: 'EDIT', label: 'Edit Content', icon: <Edit3 className="w-3.5 h-3.5" /> },
          { id: 'METADATA', label: 'Full Metadata', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
          { id: 'HISTORY', label: `History (${events.length})`, icon: <History className="w-3.5 h-3.5" /> }
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              activeTab === t.id
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Interactive Learner Preview (reusing exact learner QuestionRenderer + evaluateAnswer) */}
      {activeTab === 'PREVIEW' && (
        <div className="space-y-4">
          <div className="rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-4">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                Live Learner Renderer Preview ({question.type})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetPreview}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleTestLearnerAnswer}
                  disabled={!normalizedLearnerQuestion || learnerAnswer === null || learnerAnswer === ''}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  Test Answer
                </button>
              </div>
            </div>

            {normalizedLearnerQuestion ? (
              <QuestionRenderer
                question={normalizedLearnerQuestion}
                selectedAnswer={learnerAnswer}
                onSelectAnswer={ans => {
                  setLearnerAnswer(ans);
                  setPreviewSubmitted(false);
                }}
                onSubmitAnswer={handleTestLearnerAnswer}
                disabled={false}
                showResult={previewSubmitted}
                showExplanation={previewSubmitted}
                isCorrect={previewIsCorrect}
                attemptId={`admin-preview-${question.id}`}
              />
            ) : (
              <p className="text-xs text-rose-700 dark:text-rose-300">
                Could not normalize this question for the learner renderer. Inspect errors above.
              </p>
            )}
          </div>

          {/* Clear side-by-side distinction: Learner Selected vs Verified Correct Answer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3">
              <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Learner&apos;s Selected Answer (Preview)
              </div>
              <div className="mt-1 text-xs font-mono text-slate-900 dark:text-slate-100 break-words">
                {learnerAnswer === null || learnerAnswer === undefined || learnerAnswer === ''
                  ? 'None selected yet'
                  : typeof learnerAnswer === 'object'
                    ? JSON.stringify(learnerAnswer)
                    : String(learnerAnswer)}
              </div>
              {previewSubmitted && (
                <div className={`mt-1.5 text-xs font-bold ${previewIsCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  Grading verdict: {previewIsCorrect ? 'CORRECT' : 'INCORRECT'}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3">
              <div className="text-[11px] font-bold uppercase text-emerald-900 dark:text-emerald-300">
                Stored Answer Key (For Reviewer)
              </div>
              <div className="mt-1 text-xs font-semibold text-emerald-950 dark:text-emerald-100 break-words">
                {formatVerifiedAnswer(question)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Explanation</div>
              <p className="mt-1 text-xs text-slate-800 dark:text-slate-200">{question.explanation || '—'}</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Hint</div>
              <p className="mt-1 text-xs text-slate-800 dark:text-slate-200">{question.hint || '—'}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 5-Pillar Educational QA Checklist */}
      {activeTab === 'CHECKLIST' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Assess all 5 pillars manually. Structural validation never automatically verifies educational accuracy.
            </p>
            {canReview && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runTransition('SAVE_DRAFT', 'Saved QA checklist draft')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft
              </button>
            )}
          </div>
          <div className="space-y-3">
            {REVIEW_CHECKLIST_SECTIONS.map(sec => (
              <div key={sec.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mb-2">{sec.title}</h4>
                <div className="space-y-1.5">
                  {sec.items.map(item => (
                    <label key={item.id} className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canReview}
                        checked={checklist[item.id] === true}
                        onChange={e => setChecklist(prev => ({ ...prev, [item.id]: e.target.checked }))}
                        className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Inline Content Editor */}
      {activeTab === 'EDIT' && (
        <form onSubmit={handleSaveEdit} className="space-y-3">
          {!canReview && (
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-2.5 text-xs text-amber-900 dark:text-amber-200">
              Your role is read-only. Content editing is disabled.
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Question Prompt</label>
            <textarea
              rows={3}
              disabled={!canReview}
              value={editPrompt}
              onChange={e => setEditPrompt(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          {question.type === 'SCENARIO' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Story Scenario</label>
              <textarea
                rows={2}
                disabled={!canReview}
                value={editScenario}
                onChange={e => setEditScenario(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Difficulty</label>
              <select
                disabled={!canReview}
                value={editDifficulty}
                onChange={e => setEditDifficulty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>
            </div>

            {['MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE', 'READING_COMPREHENSION'].includes(question.type) && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Correct Option ID</label>
                <input
                  type="text"
                  disabled={!canReview}
                  value={editCorrectOptionId}
                  onChange={e => setEditCorrectOptionId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            {question.type === 'TRUE_FALSE' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Correct Boolean</label>
                <select
                  disabled={!canReview}
                  value={String(editCorrectBoolean)}
                  onChange={e => setEditCorrectBoolean(e.target.value === 'true')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="true">TRUE</option>
                  <option value="false">FALSE</option>
                </select>
              </div>
            )}
          </div>

          {['MULTIPLE_CHOICE', 'SCENARIO', 'ORDERING', 'IMAGE_LABEL', 'LISTEN_CHOOSE', 'READING_COMPREHENSION'].includes(question.type) && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Options (JSON)</label>
              <textarea
                rows={4}
                disabled={!canReview}
                value={editOptionsJson}
                onChange={e => setEditOptionsJson(e.target.value)}
                className="w-full font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-[11px] text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {question.type === 'ORDERING' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Correct Order IDs (comma-separated)</label>
              <input
                type="text"
                disabled={!canReview}
                value={editOrderIdsText}
                onChange={e => setEditOrderIdsText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {question.type === 'MATCHING' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Matching Pairs (JSON with id, leftId, rightId, leftText, rightText)</label>
              <textarea
                rows={5}
                disabled={!canReview}
                value={editMatchingJson}
                onChange={e => setEditMatchingJson(e.target.value)}
                className="w-full font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-[11px] text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {['FILL_BLANK', 'WORD_BUILDER', 'NUMBER_ENTRY', 'KENYAN_MONEY'].includes(question.type) && (
            <div className="space-y-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Accepted Answers (comma-separated)</label>
                <input
                  type="text"
                  disabled={!canReview}
                  value={editFillBlankText}
                  onChange={e => setEditFillBlankText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Blank Template</label>
                <input
                  type="text"
                  disabled={!canReview}
                  value={editBlankTemplate}
                  onChange={e => setEditBlankTemplate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              {(question.type === 'NUMBER_ENTRY' || question.type === 'KENYAN_MONEY') && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">Numeric Value</label>
                    <input
                      type="text"
                      disabled={!canReview}
                      value={editNumericValue}
                      onChange={e => setEditNumericValue(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">Tolerance</label>
                    <input
                      type="text"
                      disabled={!canReview}
                      value={editNumericTolerance}
                      onChange={e => setEditNumericTolerance(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">Unit</label>
                    <input
                      type="text"
                      disabled={!canReview}
                      value={editNumericUnit}
                      onChange={e => setEditNumericUnit(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Explanation</label>
            <textarea
              rows={2}
              disabled={!canReview}
              value={editExplanation}
              onChange={e => setEditExplanation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Hint</label>
            <input
              type="text"
              disabled={!canReview}
              value={editHint}
              onChange={e => setEditHint(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Edit Note (recorded in audit log)</label>
            <input
              type="text"
              disabled={!canReview}
              value={editReason}
              onChange={e => setEditReason(e.target.value)}
              placeholder="Briefly describe what was corrected..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          {canReview && (
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              Save Content Changes
            </button>
          )}
        </form>
      )}

      {/* TAB 4: Full 17-Field Metadata & Provenance */}
      {activeTab === 'METADATA' && (
        <div className="space-y-3 text-xs">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              ['Question ID', question.id],
              ['Grade', question.grade_id],
              ['Learning Area', question.learning_area_name || question.learning_area_id || '—'],
              ['Strand', question.strand_title || question.strand_id || '—'],
              ['Sub-strand', `${question.sub_strand_title || '—'} (${question.sub_strand_id})`],
              ['Learning Outcome', question.learning_outcome_description || question.learning_outcome_id || '—'],
              ['Question Type', question.type],
              ['Difficulty', question.difficulty],
              ['Generation Batch', String(question.metadata?.batch || '—')],
              ['Source Reference', question.source_reference || '—'],
              ['Review Status', question.review_status],
              ['Verification Status', question.verification_status],
              ['Publication Status', question.content_status],
              ['Assigned Reviewer', question.assigned_reviewer_id || 'Unassigned'],
              ['Last Review Note', question.last_review_note || '—'],
              ['Imported At', question.created_at ? new Date(question.created_at).toLocaleString() : '—']
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <dt className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">{k}</dt>
                <dd className="mt-0.5 text-slate-900 dark:text-slate-100 break-words">{v}</dd>
              </div>
            ))}
          </dl>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Raw Metadata JSON</div>
            <pre className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-[11px] overflow-x-auto text-slate-800 dark:text-slate-200">
              {JSON.stringify(question.metadata || {}, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 5: Immutable Review History */}
      {activeTab === 'HISTORY' && (
        <div className="space-y-2">
          {events.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No review actions recorded yet for this question.
            </p>
          ) : (
            events.map(ev => (
              <div key={ev.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">{ev.action}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {new Date(ev.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  Actor: <span className="font-mono">{ev.actor_id || 'system'}</span>
                  {ev.from_review_status !== ev.to_review_status && (
                    <> &bull; Review: {ev.from_review_status} &rarr; <strong>{ev.to_review_status}</strong></>
                  )}
                  {ev.from_verification_status !== ev.to_verification_status && (
                    <> &bull; Verification: {ev.from_verification_status} &rarr; <strong>{ev.to_verification_status}</strong></>
                  )}
                  {ev.from_content_status !== ev.to_content_status && (
                    <> &bull; Content: {ev.from_content_status} &rarr; <strong>{ev.to_content_status}</strong></>
                  )}
                </div>
                {ev.reason && (
                  <p className="text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 rounded px-2 py-1">
                    Reason: {ev.reason}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Controlled Review Action Bar */}
      {canReview && (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {question.review_status === 'REVIEW' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runTransition('START_REVIEW', 'Started review')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                Start Review
              </button>
            )}
            <button
              type="button"
              disabled={busy || !validation.valid}
              onClick={() =>
                setConfirmAction({
                  action: 'APPROVE',
                  title: 'Approve this question?',
                  description: `Checklist progress: ${checklistProgress.checked}/${checklistProgress.total}. Approving marks the question APPROVED (still unpublished until VERIFIED).`,
                  confirmLabel: 'Approve',
                  tone: 'primary',
                  requireReason: false
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve
            </button>
            <button
              type="button"
              disabled={busy || !validation.valid || !['APPROVED', 'VERIFIED'].includes(question.review_status)}
              onClick={() =>
                setConfirmAction({
                  action: 'VERIFY',
                  title: 'Mark question VERIFIED?',
                  description: 'Confirm educational, curriculum, and answer accuracy has been human-verified.',
                  confirmLabel: 'Mark Verified',
                  tone: 'primary',
                  requireReason: false
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Mark Verified
            </button>
            {canPublish && (
              <button
                type="button"
                disabled={busy || question.verification_status !== 'VERIFIED'}
                onClick={() =>
                  setConfirmAction({
                    action: 'PUBLISH',
                    title: 'Publish this question to learners?',
                    description: 'Only VERIFIED questions can be published. This action is audited.',
                    confirmLabel: 'Publish',
                    tone: 'primary',
                    requireReason: false
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-700 text-white hover:bg-sky-800 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                Publish
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setConfirmAction({
                  action: 'REQUEST_CORRECTION',
                  title: 'Request correction?',
                  description: 'Provide a clear reason describing what must be corrected.',
                  confirmLabel: 'Request Correction',
                  tone: 'danger',
                  requireReason: true
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Request Correction
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setConfirmAction({
                  action: 'REJECT',
                  title: 'Reject this question?',
                  description: 'A rejection reason is required and will be logged in review history.',
                  confirmLabel: 'Reject',
                  tone: 'danger',
                  requireReason: true
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              Reject
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setConfirmAction({
                  action: 'FLAG_CURRICULUM',
                  title: 'Flag curriculum mapping for correction?',
                  description: 'Explain which grade, learning area, strand, sub-strand, or outcome needs remapping.',
                  confirmLabel: 'Flag Mapping',
                  tone: 'danger',
                  requireReason: true
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-500 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 disabled:opacity-50"
            >
              <Flag className="w-3.5 h-3.5" />
              Flag Curriculum Mapping
            </button>
          </div>

          {/* Reassign reviewer */}
          {adminUsers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <UserCheck className="w-4 h-4 text-slate-500" />
              <select
                aria-label="Reassign reviewer"
                value={assignTarget}
                onChange={e => setAssignTarget(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="">Assign reviewer...</option>
                {adminUsers.map(a => (
                  <option key={a.user_id} value={a.user_id}>
                    {a.user_id.slice(0, 8)}... ({a.role})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || !assignTarget}
                onClick={() => runTransition('REASSIGN', 'Reassigned reviewer', { assignedTo: assignTarget })}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50"
              >
                Reassign
              </button>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.description || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        tone={confirmAction?.tone || 'primary'}
        requireReason={confirmAction?.requireReason}
        busy={busy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={reason => {
          if (!confirmAction) return;
          runTransition(
            confirmAction.action,
            reason,
            confirmAction.action === 'FLAG_CURRICULUM' ? { curriculumFlag: true } : undefined
          );
        }}
      />
    </div>
  );
};
