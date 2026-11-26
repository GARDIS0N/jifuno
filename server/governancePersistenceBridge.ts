/**
 * Phase H Task 4: Fail-Closed PostgreSQL Persistence Bridge for Content Factory.
 *
 * Ensures production code paths use real PostgreSQL repository adapters
 * (PostgresContentReviewRepository, PostgresGenerationOrchestratorRepository,
 * PostgresCurriculumInventoryRepository, PostgresLearnerPublishedRepository)
 * and NEVER silently fall back to in-memory storage when NODE_ENV === 'production'.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { NextFunction, Request, Response } from 'express';
import {
  assertProductionPostgresConfigured,
  GovernancePersistenceError,
  PostgresContentReviewRepository,
  PostgresCurriculumInventoryRepository,
  PostgresGenerationOrchestratorRepository,
  PostgresLearnerPublishedRepository
} from './postgresGovernanceRepository.js';

export interface GovernanceRepositoriesBundle {
  mode: 'POSTGRES' | 'IN_MEMORY_NON_PROD';
  client: SupabaseClient | null;
  contentReview: PostgresContentReviewRepository | null;
  orchestrator: PostgresGenerationOrchestratorRepository | null;
  curriculumInventory: PostgresCurriculumInventoryRepository | null;
  learnerPublished: PostgresLearnerPublishedRepository | null;
}

let cachedBundle: GovernanceRepositoriesBundle | null = null;

export function resetGovernanceRepositoriesCache(): void {
  cachedBundle = null;
}

/**
 * Resolves live PostgreSQL repositories for governance services.
 * In NODE_ENV === 'production', throws GovernancePersistenceError (503)
 * if PostgreSQL / Supabase credentials are absent.
 */
export function getGovernancePostgresRepositories(
  env: Record<string, string | undefined> = process.env
): GovernanceRepositoriesBundle {
  const check = assertProductionPostgresConfigured(env);
  if (!check.active) {
    return {
      mode: 'IN_MEMORY_NON_PROD',
      client: null,
      contentReview: null,
      orchestrator: null,
      curriculumInventory: null,
      learnerPublished: null
    };
  }

  if (cachedBundle && cachedBundle.mode === 'POSTGRES') {
    return cachedBundle;
  }

  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const key = (
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  cachedBundle = {
    mode: 'POSTGRES',
    client,
    contentReview: new PostgresContentReviewRepository(client),
    orchestrator: new PostgresGenerationOrchestratorRepository(client),
    curriculumInventory: new PostgresCurriculumInventoryRepository(client),
    learnerPublished: new PostgresLearnerPublishedRepository(client)
  };
  return cachedBundle;
}

/**
 * Express middleware enforcing fail-closed PostgreSQL persistence in production.
 * Rejects governance requests with 503 if NODE_ENV === 'production' and
 * PostgreSQL credentials are not configured.
 */
export function enforceGovernancePersistenceMode(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const bundle = getGovernancePostgresRepositories(process.env);
    res.setHeader('X-Jifuno-Governance-Persistence', bundle.mode);
    next();
  } catch (err: any) {
    if (err instanceof GovernancePersistenceError) {
      res.status(err.httpStatus).json({ error: err.message, code: err.code });
      return;
    }
    res.status(503).json({
      error: 'Governance PostgreSQL persistence unavailable.',
      code: 'POSTGRES_UNAVAILABLE'
    });
  }
}
