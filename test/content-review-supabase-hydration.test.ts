import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ContentReviewService } from '../server/contentReviewService.js';

test('ContentReviewService.hydrateFromSupabase populates overview and items from live Supabase lessons & questions', async () => {
  const service = new ContentReviewService({ autoSeedFromDisk: false });

  const mockSupabase = {
    from(table: string) {
      if (table === 'lessons') {
        return {
          select() {
            return {
              order() {
                return {
                  async limit() {
                    return {
                      error: null,
                      data: [
                        {
                          id: 'lesson-b07-g1-creative-01',
                          grade_id: 'grade-1',
                          learning_area: 'Creative Activities',
                          strand: 'Movement and Physical Play',
                          sub_strand: 'Locomotor Skills and Balance',
                          sub_strand_id: 'substrand-creative-g1-movement-games-01',
                          title: 'Moving Safely: Hopping, Skipping and Balancing',
                          main_explanation: 'Locomotor skills are movements that carry your body safely from one spot to another.',
                          summary: 'Hopping and skipping build strong balance.',
                          source_reference: 'KICD CBC Grade 1',
                          content_status: 'DRAFT',
                          verification_status: 'UNVERIFIED',
                          created_at: '2026-12-26T00:00:00Z',
                          updated_at: '2026-12-26T00:00:00Z'
                        }
                      ]
                    };
                  }
                };
              }
            };
          }
        };
      }
      // questions table: supports both DRAFT/REVIEW fetch and exact PUBLISHED+VERIFIED head count
      return {
        select(_cols: string, opts?: { count?: string; head?: boolean }) {
          if (opts?.head) {
            return {
              eq() {
                return {
                  async eq() {
                    return { error: null, count: 4562, data: null };
                  }
                };
              }
            };
          }
          return {
            in() {
              return {
                order() {
                  return {
                    async limit() {
                      return {
                        error: null,
                        data: [
                          {
                            id: 'q-b08-g9-eng-01',
                            grade_id: 'grade-9',
                            sub_strand_id: 'substrand-english-g9-grammar-01',
                            type: 'MULTIPLE_CHOICE',
                            prompt: 'Transform using Unless.',
                            options: [
                              { id: 'a', text: 'Unless you revise, you will struggle.' },
                              { id: 'b', text: 'Unless you do not revise, you will struggle.' }
                            ],
                            correct_option_id: 'a',
                            explanation: 'Unless means if not, so remove do not.',
                            difficulty: 'HARD',
                            source_reference: 'KICD CBC Grade 9',
                            content_status: 'REVIEW',
                            verification_status: 'UNVERIFIED',
                            created_at: '2026-12-26T00:00:00Z',
                            updated_at: '2026-12-26T00:00:00Z'
                          }
                        ]
                      };
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  };

  const res = await service.hydrateFromSupabase(mockSupabase, true);
  assert.equal(res.hydratedLessons, 1);
  assert.equal(res.hydratedQuestions, 1);
  assert.equal(res.publishedVerifiedQuestions, 4562);

  const overview = service.getOverview();
  assert.equal(overview.pendingAdminReview, 2);
  assert.equal(overview.publishedCount, 4562);
  assert.equal(overview.totalGenerated, 4564);
  assert.ok(overview.facets.grades.includes('grade-1'));
  assert.ok(overview.facets.grades.includes('grade-9'));

  const items = service.listItems({ status: 'PENDING_ADMIN_REVIEW' });
  assert.equal(items.length, 2);
  assert.ok(items.some(i => i.id === 'lesson-b07-g1-creative-01' && i.itemType === 'LESSON'));
  assert.ok(items.some(i => i.id === 'q-b08-g9-eng-01' && i.itemType === 'QUESTION'));
});

test('ContentReviewService.hydrateFromSupabase is a safe no-op when Supabase client is unavailable', async () => {
  const service = new ContentReviewService({ autoSeedFromDisk: false });
  const res = await service.hydrateFromSupabase(null);
  assert.equal(res.hydratedLessons, 0);
  assert.equal(res.hydratedQuestions, 0);
  assert.equal(service.getOverview().totalGenerated, 0);
});

test('ContentReviewPanel exposes Select All & Select All Questions controls paired with Bulk Approve', () => {
  const panelSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/ContentReviewPanel.tsx'),
    'utf8'
  );
  assert.ok(panelSrc.includes('aria-label="Select all eligible items"'));
  assert.ok(panelSrc.includes('Select All Lessons'));
  assert.ok(panelSrc.includes('Select All Questions'));
  assert.ok(panelSrc.includes('Select All Approved'));
  assert.ok(panelSrc.includes('Bulk Approve Selected'));
  assert.ok(panelSrc.includes('Bulk Publish Approved'));
  assert.ok(panelSrc.includes('setShowBulkConfirm(true)'));
  assert.ok(panelSrc.includes('setShowBulkPublishConfirm(true)'));

  const routerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/contentReviewRouter.ts'),
    'utf8'
  );
  assert.ok(routerSrc.includes("router.post('/bulk-approve', async"));
  assert.ok(routerSrc.includes("router.post('/bulk-publish', async"));
  assert.ok(routerSrc.includes("verification_status: 'VERIFIED'"));
  assert.ok(!routerSrc.includes("review_status: 'APPROVED'"), 'Must not reference Staging-only review_status column in Prod router');
});

test('ContentReviewService.bulkPublishItems requires explicit confirmation and only publishes APPROVED items', async () => {
  const service = new ContentReviewService({ autoSeedFromDisk: false });
  const mockSupabase = {
    from(table: string) {
      if (table === 'lessons') {
        return {
          select() {
            return {
              order() {
                return {
                  limit: async () => ({
                    error: null,
                    data: [
                      {
                        id: 'lesson-bulk-pub-01',
                        grade_id: 'grade-7',
                        learning_area: 'Integrated Science',
                        strand: 'Scientific Investigation',
                        sub_strand: 'Laboratory Safety',
                        sub_strand_id: 'substrand-int-sci-g7-scientific-investigation-01',
                        title: 'Lab Safety',
                        main_explanation: 'Detailed explanation of lab safety rules and hazard symbols in Kenyan Junior School laboratories.',
                        summary: 'Always follow lab safety rules.',
                        key_concepts: [{ term: 'Corrosive', definition: 'Burns skin' }],
                        examples: [{ problem: 'Spill', steps: ['Report'], answer: 'Tell teacher' }],
                        source_reference: 'KICD CBC Grade 7',
                        content_status: 'DRAFT',
                        verification_status: 'UNVERIFIED',
                        created_at: '2026-12-27T00:00:00Z',
                        updated_at: '2026-12-27T00:00:00Z'
                      }
                    ]
                  })
                };
              }
            };
          }
        };
      }
      return {
        select(_cols: string, opts?: any) {
          if (opts?.head) {
            return { eq() { return { eq: async () => ({ count: 0, error: null }) }; } };
          }
          return { in() { return { order() { return { limit: async () => ({ error: null, data: [] }) }; } }; } };
        }
      };
    }
  };

  await service.hydrateFromSupabase(mockSupabase, true);
  const admin = { adminId: 'admin-gardison', role: 'super_admin' as const };

  // Must reject without explicit confirmation
  const noConfirm = service.bulkPublishItems(['lesson-bulk-pub-01'], admin, false);
  assert.equal(noConfirm.ok, false);

  // Must block unapproved PENDING_ADMIN_REVIEW items
  const blockedPending = service.bulkPublishItems(['lesson-bulk-pub-01'], admin, true);
  assert.equal(blockedPending.ok, true);
  assert.equal(blockedPending.data?.publishedIds.length, 0);
  assert.equal(blockedPending.data?.blocked.length, 1);

  // Approve first, then bulk-publish succeeds
  const approved = service.bulkApproveItems(['lesson-bulk-pub-01'], admin, true);
  assert.equal(approved.ok, true);
  assert.deepEqual(approved.data?.approvedIds, ['lesson-bulk-pub-01']);

  const published = service.bulkPublishItems(['lesson-bulk-pub-01'], admin, true);
  assert.equal(published.ok, true);
  assert.deepEqual(published.data?.publishedIds, ['lesson-bulk-pub-01']);
  assert.equal(service.getItemDetail('lesson-bulk-pub-01')?.item.status, 'PUBLISHED');
});
