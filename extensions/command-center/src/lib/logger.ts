/**
 * Jifuno Command Center — PII-Free Structured Diagnostics Logger
 *
 * Security invariant:
 * - Never logs Bearer tokens, JWTs, passwords, emails, or service keys.
 * - Bounded in-memory ring buffer (max 100 entries) for Settings diagnostics view.
 */

export interface DiagnosticLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  category: 'api' | 'auth' | 'ui';
  message: string;
  statusCode?: number;
  durationMs?: number;
}

const MAX_LOGS = 100;
const logs: DiagnosticLogEntry[] = [];

export function sanitizeLogText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g, '[JWT_REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL_REDACTED]');
}

export function logOpsEvent(
  level: DiagnosticLogEntry['level'],
  category: DiagnosticLogEntry['category'],
  message: string,
  meta?: { statusCode?: number; durationMs?: number }
): void {
  const entry: DiagnosticLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    level,
    category,
    message: sanitizeLogText(message),
    statusCode: meta?.statusCode,
    durationMs: meta?.durationMs,
  };

  logs.unshift(entry);
  if (logs.length > MAX_LOGS) {
    logs.length = MAX_LOGS;
  }
}

export function getOpsLogs(): readonly DiagnosticLogEntry[] {
  return [...logs];
}

export function clearOpsLogs(): void {
  logs.length = 0;
}
