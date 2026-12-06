import React, { useState } from 'react';
import { getGradesGroupedByStage } from '../../config/gradesConfig.js';
import {
  runCurriculumImportPipeline,
  CurriculumImportResult
} from '../../services/curriculumImportPipeline.js';
import {
  CurriculumReviewQueue,
  ReviewQueueItem
} from '../../services/curriculumReviewQueue.js';

export interface CurriculumGovernancePanelProps {
  reviewerId: string;
  reviewerRole: string;
}

const SAMPLE_KICD_CSV = [
  'frameworkCode,gradeNumber,learningAreaCode,learningAreaName,strandCode,strandTitle,subStrandCode,subStrandTitle,outcomeCode,outcomeDescription,sourceReference',
  'KICD-CBC-2024,9,INT-SCI-G9,Integrated Science,S1,Mixtures Elements and Compounds,SS1.1,Structure of the Atom,G9.IS.1.1,Describe the structure of the atom using official KICD design,KICD Grade 9 Integrated Science Curriculum Design (upload official PDF to verify)'
].join('\n');

export const CurriculumGovernancePanel: React.FC<CurriculumGovernancePanelProps> = ({
  reviewerId
}) => {
  const groupedStages = getGradesGroupedByStage();
  const [rawInput, setRawInput] = useState<string>(SAMPLE_KICD_CSV);
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [lastReport, setLastReport] = useState<CurriculumImportResult | null>(null);
  const [queue] = useState(() => new CurriculumReviewQueue());
  const [queueItems, setQueueItems] = useState<ReviewQueueItem[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleRunDryRunImport = () => {
    const report = runCurriculumImportPipeline({
      format,
      rawContent: rawInput,
      sourceFileName: `admin-ui-dry-run.${format}`,
      dryRun: true
    });
    setLastReport(report);
    const stagedCount = queue.stageBatch(report.stagedRecords, reviewerId);
    setQueueItems(queue.listItems());
    setStatusMessage(
      `Dry-run complete (${report.valid ? 'VALID' : 'ERRORS FOUND'}): ${stagedCount} staged as DRAFT, ${report.summary.errorCount} error(s), ${report.summary.warningCount} warning(s). Nothing published.`
    );
  };

  const handleApprove = (itemId: string) => {
    const res = queue.approveItem(itemId, reviewerId);
    setQueueItems(queue.listItems());
    setStatusMessage(res.ok ? `Verified ${itemId} (ready for gated publish).` : (res.error || 'Verification blocked.'));
  };

  const handleRequestChanges = (itemId: string) => {
    const res = queue.requestChanges(itemId, reviewerId, 'Needs KICD page/section citation check');
    setQueueItems(queue.listItems());
    setStatusMessage(res.ok ? `Requested changes on ${itemId}.` : (res.error || 'Action failed.'));
  };

  const handleReject = (itemId: string) => {
    const res = queue.rejectItem(itemId, reviewerId, 'Rejected during KICD review');
    setQueueItems(queue.listItems());
    setStatusMessage(res.ok ? `Rejected ${itemId}.` : (res.error || 'Action failed.'));
  };

  return (
    <div className="space-y-6 text-left" data-testid="curriculum-governance-panel">
      {/* 1. Configurable Stages & Grades Matrix (No Hardcoded Max Grade) */}
      <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3">
        <div>
          <h3 className="text-sm font-black text-app-text">
            Configurable CBC Stages &amp; Grades (Grades 1–9+)
          </h3>
          <p className="text-xs text-app-text-muted">
            Driven by database/config records with zero hardcoded maximum grade. Unverified KICD grades remain in DRAFT.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {groupedStages.map(({ stage, grades }) => (
            <div
              key={stage.id}
              className="bg-app-surface border border-app-line rounded-xl p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-app-text">{stage.name}</span>
                <span className="text-[10px] font-bold text-app-text-muted uppercase">
                  {stage.nameSw}
                </span>
              </div>
              <div className="space-y-1.5">
                {grades.map(g => {
                  const hasPublishedBank = g.gradeNumber >= 3 && g.gradeNumber <= 6;
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between text-xs bg-app-card border border-app-line rounded-lg px-2.5 py-1.5"
                    >
                      <span className="font-bold text-app-text">
                        {g.label}
                        {g.isTerminalOfStage ? ' (Terminal)' : ''}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          hasPublishedBank
                            ? 'bg-app-primary text-white'
                            : 'bg-app-surface text-app-text-muted border border-app-line'
                        }`}
                      >
                        {hasPublishedBank ? 'PUBLISHED BANK' : 'DRAFT / KICD PENDING'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. KICD Curriculum Import Pipeline (Dry-Run First) */}
      <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-app-text">
              KICD Curriculum Import &amp; Reconciliation (Dry-Run Default)
            </h3>
            <p className="text-xs text-app-text-muted">
              Validates schema, detects duplicates &amp; missing parents, and stages strictly as DRAFT.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={format}
              onChange={e => setFormat(e.target.value as 'csv' | 'json')}
              className="p-1.5 bg-app-surface border border-app-line rounded-lg text-xs text-app-text"
              aria-label="Import file format"
            >
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
            <button
              type="button"
              onClick={handleRunDryRunImport}
              className="px-3 py-1.5 rounded-xl bg-app-primary text-white text-xs font-bold cursor-pointer"
            >
              Run Dry-Run Validation
            </button>
          </div>
        </div>

        <textarea
          value={rawInput}
          onChange={e => setRawInput(e.target.value)}
          rows={4}
          className="w-full p-2.5 rounded-xl bg-app-surface border border-app-line text-xs font-mono text-app-text"
          aria-label="KICD CSV or JSON curriculum payload"
        />

        {statusMessage && (
          <div className="p-2.5 rounded-xl bg-app-surface border border-app-line text-xs font-semibold text-app-text">
            {statusMessage}
          </div>
        )}

        {lastReport && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-app-surface border border-app-line">
              <div className="text-[10px] text-app-text-muted uppercase font-bold">Mode</div>
              <div className="font-black text-app-text">{lastReport.dryRun ? 'DRY RUN' : 'STAGING'}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-app-surface border border-app-line">
              <div className="text-[10px] text-app-text-muted uppercase font-bold">Added</div>
              <div className="font-black text-app-text">{lastReport.summary.addedCount}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-app-surface border border-app-line">
              <div className="text-[10px] text-app-text-muted uppercase font-bold">Unverified</div>
              <div className="font-black text-app-text">{lastReport.summary.unverifiedCount}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-app-surface border border-app-line">
              <div className="text-[10px] text-app-text-muted uppercase font-bold">Errors</div>
              <div className="font-black text-app-text">{lastReport.summary.errorCount}</div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Human-Approved Review Queue (DRAFT -> VERIFIED -> PUBLISHED) */}
      <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-black text-app-text">
          Curriculum Review Queue ({queueItems.length} staged)
        </h3>
        {queueItems.length === 0 ? (
          <p className="text-xs text-app-text-muted">
            Run a dry-run KICD import above to populate staged DRAFT items for review. Publishing requires explicit written approval per learning area.
          </p>
        ) : (
          <div className="space-y-2">
            {queueItems.map(item => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-app-surface border border-app-line flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-app-text">
                    [{item.gradeId}] {item.learningAreaName} — {item.outcomeDescription}
                  </div>
                  <div className="text-[11px] text-app-text-muted">
                    Workflow: <strong>{item.workflowStatus}</strong> · Verification:{' '}
                    <strong>{item.verificationStatus}</strong> · Citation:{' '}
                    {item.sourceReference || 'Missing'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.workflowStatus !== 'VERIFIED' && item.workflowStatus !== 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(item.id)}
                      className="px-2.5 py-1 rounded-lg bg-app-primary text-white font-bold text-[11px] cursor-pointer"
                    >
                      Approve &amp; Verify
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRequestChanges(item.id)}
                    className="px-2.5 py-1 rounded-lg bg-app-card border border-app-line text-app-text font-bold text-[11px] cursor-pointer"
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(item.id)}
                    className="px-2.5 py-1 rounded-lg bg-app-card border border-app-line text-app-text-muted font-bold text-[11px] cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CurriculumGovernancePanel;
