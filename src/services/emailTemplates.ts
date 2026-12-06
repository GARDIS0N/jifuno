/**
 * Canonical Email Template Renderers (Dry-Run & Node-Testable)
 *
 * Every CTA link is generated via `buildAppUrl(path, params)` so emails:
 * 1. Always use the canonical APP_URL (never vercel.app).
 * 2. Deep-link directly to the specific destination with explicit path & query params.
 */

import { buildAppUrl, BuildAppUrlOptions } from '../utils/appUrl.js';

const esc = (s: string) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export interface RenderedEmail {
  subject: string;
  ctaUrl: string;
  html: string;
  text: string;
}

export function renderWelcomeEmail(
  params: { parentName: string; childName?: string },
  urlOptions?: BuildAppUrlOptions
): RenderedEmail {
  const parent = params.parentName.trim() || 'there';
  const child = params.childName?.trim() || 'your learner';
  const ctaUrl = buildAppUrl('/learn', { source: 'welcome_email' }, urlOptions);
  const subject = 'Karibu to Jifuno! Learning the CBC just got fun';

  const html = `<!DOCTYPE html><html lang="en"><body><h1>Karibu to Jifuno</h1><p>Hello ${esc(parent)},</p><p>Thank you for joining Jifuno so ${esc(child)} can enjoy learning Kenyan CBC every day.</p><p><a href="${esc(ctaUrl)}">Start learning</a></p></body></html>`;
  const text = `KARIBU TO JIFUNO\n\nHello ${parent},\n\nThank you for joining Jifuno so ${child} can enjoy learning Kenyan CBC every day.\n\nStart learning: ${ctaUrl}\n\nThe Jifuno Team`;

  return { subject, ctaUrl, html, text };
}

export function renderWeeklyParentSummaryEmail(
  params: {
    parentName: string;
    childName: string;
    learnerId: string;
    weekStartDate: string;
    weekRange: string;
    lessons: number;
    accuracy: number;
    minutes: number;
    streak: number;
    unsubscribeUrl: string;
  },
  urlOptions?: BuildAppUrlOptions
): RenderedEmail {
  const ctaUrl = buildAppUrl(
    '/parent/reports',
    {
      learner: params.learnerId,
      week: params.weekStartDate,
      source: 'weekly_summary'
    },
    urlOptions
  );
  const subject = `${params.childName}'s Jifuno week`;

  const html = `<!DOCTYPE html><html lang="en"><body><h1>${esc(params.childName)}'s week on Jifuno (${esc(params.weekRange)})</h1><p>Hello ${esc(params.parentName)},</p><p>Lessons: ${params.lessons} | Accuracy: ${params.accuracy}% | Minutes: ${params.minutes} | Streak: ${params.streak}</p><p><a href="${esc(ctaUrl)}">View full weekly report</a></p><p><a href="${esc(params.unsubscribeUrl)}">Unsubscribe</a></p></body></html>`;
  const text = `${params.childName.toUpperCase()}'S WEEK ON JIFUNO (${params.weekRange})\n\nHello ${params.parentName},\n\nLessons: ${params.lessons} | Accuracy: ${params.accuracy}% | Minutes: ${params.minutes}\n\nView full weekly report: ${ctaUrl}\nUnsubscribe: ${params.unsubscribeUrl}`;

  return { subject, ctaUrl, html, text };
}

export function renderAdminHealthReportEmail(
  params: {
    subject?: string;
    systemHealth: string;
    activeLearnersCount: number;
    totalAttempts: number;
    averageAccuracyPct: number;
    openProblemReports: number;
  },
  urlOptions?: BuildAppUrlOptions
): RenderedEmail {
  const ctaUrl = buildAppUrl('/admin', { tab: 'health', source: 'weekly_health_email' }, urlOptions);
  const subject = params.subject || 'Jifuno Weekly Platform Health Report';

  const html = `<h2>Jifuno Weekly Platform Health Report</h2><p><strong>Status:</strong> ${esc(params.systemHealth)}</p><p><strong>Active Learners:</strong> ${params.activeLearnersCount}</p><p><strong>Total Attempts:</strong> ${params.totalAttempts}</p><p><strong>Accuracy:</strong> ${params.averageAccuracyPct}%</p><p><strong>Open Reports:</strong> ${params.openProblemReports}</p><p><a href="${esc(ctaUrl)}">Open Admin Health Dashboard</a></p>`;
  const text = `Jifuno Weekly Platform Health Report\nStatus: ${params.systemHealth}\nActive Learners: ${params.activeLearnersCount}\nOpen Admin Health Dashboard: ${ctaUrl}`;

  return { subject, ctaUrl, html, text };
}

export function renderLessonReminderEmail(
  params: { learnerName: string; missionId?: string },
  urlOptions?: BuildAppUrlOptions
): RenderedEmail {
  const ctaUrl = params.missionId
    ? buildAppUrl(`/lesson/${encodeURIComponent(params.missionId)}`, { source: 'daily_reminder' }, urlOptions)
    : buildAppUrl('/learn', { source: 'daily_reminder' }, urlOptions);
  const subject = `Keep your Jifuno streak going, ${params.learnerName}!`;

  const html = `<!DOCTYPE html><html lang="en"><body><p>Hello ${esc(params.learnerName)},</p><p>Your next short CBC lesson is ready.</p><p><a href="${esc(ctaUrl)}">Continue lesson</a></p></body></html>`;
  const text = `Hello ${params.learnerName},\n\nYour next short CBC lesson is ready.\n\nContinue lesson: ${ctaUrl}`;

  return { subject, ctaUrl, html, text };
}

export function renderPaymentReceiptEmail(
  params: { parentName: string; amountKes: number; receiptNumber: string; planName: string },
  urlOptions?: BuildAppUrlOptions
): RenderedEmail {
  const ctaUrl = buildAppUrl(
    '/billing',
    { receipt: params.receiptNumber, source: 'payment_receipt' },
    urlOptions
  );
  const subject = `Jifuno Payment Receipt (${params.receiptNumber})`;

  const html = `<!DOCTYPE html><html lang="en"><body><p>Hello ${esc(params.parentName)},</p><p>Thank you for your payment of KES ${params.amountKes} for ${esc(params.planName)} (M-Pesa Receipt: ${esc(params.receiptNumber)}).</p><p><a href="${esc(ctaUrl)}">View billing & receipt</a></p></body></html>`;
  const text = `Hello ${params.parentName},\n\nPayment received: KES ${params.amountKes} for ${params.planName} (Receipt: ${params.receiptNumber}).\n\nView billing & receipt: ${ctaUrl}`;

  return { subject, ctaUrl, html, text };
}
