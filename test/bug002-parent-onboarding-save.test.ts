/**
 * BUG 002 Regression Test Suite — Parent Onboarding Save Failure & Consent Simplification
 *
 * Verifies:
 * 1. Live production failure reproduction: POST /api/auth/register with Origin: https://www.jifuno.com
 *    and https://jifuno.com succeeds (200) instead of failing with 500 CORS Error.
 * 2. Untrusted origins are still blocked by CORS.
 * 3. Consent enforcement: POST /api/auth/register rejects requests without consentAgreedAt (400)
 *    and duplicate phones (409), and returns sanitized user with studentProfileId on success.
 * 4. Simplified ParentStep CONSENT UI: shows "Are you a parent or guardian?" with Yes / No,
 *    requires explicit Yes before showing "I agree & save progress", and shows a helpful child
 *    handoff message when No is chosen (never recording false consent).
 * 5. Saved progress persists across simulated page refresh via onboardingStorage.
 * 6. Rebuilt api/_vercelApp.cjs contains https://www.jifuno.com and https://jifuno.com in CORS allowlist.
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import express from 'express';
import { AddressInfo } from 'node:net';
import { getCorsMiddleware } from '../server/corsMiddleware.js';
import { apiRouter } from '../server/apiRouter.js';
import { ParentStep } from '../src/components/onboarding/steps/ParentStep.js';
import {
  resetOnboarding,
  setOnboardingGrade,
  setOnboardingLearnerName,
  recordFirstLessonCompletion,
  mergeGuestProgressIntoProfile,
  savePersistedUserProfile,
  getPersistedUserProfile,
  isReturningUser
} from '../src/services/onboardingStorage.js';
import { LEGAL_VERSION } from '../src/content/legal/constants.js';

const memStore: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in memStore ? memStore[k] : null),
  setItem: (k: string, v: string) => { memStore[k] = String(v); },
  removeItem: (k: string) => { delete memStore[k]; },
  clear: () => { for (const k of Object.keys(memStore)) delete memStore[k]; },
  length: 0,
  key: () => null
};

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}: ${err?.message || err}`);
    failed++;
  }
}

async function run() {
  console.log('\nRunning BUG 002 Parent Onboarding Save & Consent Regression Suite...\n');

  const app = express();
  app.use(getCorsMiddleware());
  app.use(express.json());
  app.use('/api', apiRouter);
  const server = app.listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  try {
    const uniqueSuffix = String(Date.now()).slice(-7);
    const phone = `071${uniqueSuffix}`;
    const email = `${phone}@parent.jifuno.ke`;

    await test('1. POST /api/auth/register from https://www.jifuno.com succeeds (fixes live CORS 500)', async () => {
      const res = await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://www.jifuno.com',
          'x-forwarded-for': '10.88.1.1'
        },
        body: JSON.stringify({
          name: 'Amina',
          email,
          role: 'STUDENT',
          gradeId: 'grade-4',
          consentAgreedAt: new Date().toISOString(),
          consentVersion: LEGAL_VERSION,
          parentPhone: phone,
          parentPin: '4321'
        })
      });
      const json = await res.json();
      assert.equal(res.status, 200, `Expected 200, got ${res.status}: ${JSON.stringify(json)}`);
      assert.equal(res.headers.get('access-control-allow-origin'), 'https://www.jifuno.com');
      assert.equal(json.success, true);
      assert.ok(json.user?.id, 'Must return created user ID');
      assert.ok(json.user?.studentProfileId, 'Must return studentProfileId');
      assert.ok(json.user?.consentAgreedAt, 'Must record explicit consent timestamp');
      assert.equal(json.user?.parentPinHash, undefined, 'Must never leak parentPinHash');
    });

    await test('2. Duplicate parent phone returns 409 Conflict instead of overwriting or faking success', async () => {
      const res = await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://jifuno.com',
          'x-forwarded-for': '10.88.1.2'
        },
        body: JSON.stringify({
          name: 'Amina Duplicate',
          email: `other-${email}`,
          role: 'STUDENT',
          gradeId: 'grade-4',
          consentAgreedAt: new Date().toISOString(),
          consentVersion: LEGAL_VERSION,
          parentPhone: phone,
          parentPin: '4321'
        })
      });
      const json = await res.json();
      assert.equal(res.status, 409);
      assert.match(String(json.error), /already has an account/i);
    });

    await test('3. Registration without explicit consentAgreedAt is strictly rejected (400)', async () => {
      const res = await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://www.jifuno.com',
          'x-forwarded-for': '10.88.1.3'
        },
        body: JSON.stringify({
          name: 'Baraka',
          email: `noconsent-${uniqueSuffix}@parent.jifuno.ke`,
          role: 'STUDENT',
          gradeId: 'grade-5',
          parentPhone: `072${uniqueSuffix}`,
          parentPin: '1234'
        })
      });
      const json = await res.json();
      assert.equal(res.status, 400);
      assert.match(String(json.error), /consent/i);
    });

    await test('4. Untrusted CORS origin is still blocked', async () => {
      const res = await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://untrusted-attacker.example.com',
          'x-forwarded-for': '10.88.1.4'
        },
        body: JSON.stringify({ name: 'Test', email: 'test@example.com' })
      });
      assert.notEqual(res.status, 200, 'Untrusted origin must not succeed');
      assert.equal(res.headers.get('access-control-allow-origin'), null);
    });

    await test('5. ParentStep CONSENT renders Yes/No question and gates agreement behind explicit Yes', () => {
      const baseProps = {
        language: 'en' as const,
        parentSubStep: 'CONSENT' as const,
        parentStepError: null,
        learnerName: 'Amina',
        parentPhone: '0712345678',
        isConfirmingPin: true,
        activePin: '4321',
        pinLength: 4,
        isSubmitting: false,
        onChangeLearnerName: () => {},
        onChangeParentPhone: () => {},
        onPhoneContinue: () => {},
        onPinDigit: () => {},
        onPinBackspace: () => {},
        onParentSave: () => {},
        onFinishAsGuest: () => {}
      };

      const initialHtml = renderToStaticMarkup(React.createElement(ParentStep, { ...baseProps, initialParentChoice: null }));
      assert.ok(initialHtml.includes('Are you a parent or guardian?'));
      assert.ok(initialHtml.includes('>Yes<') && initialHtml.includes('>No<'));
      assert.ok(!initialHtml.includes('I agree &amp; save progress'), 'Must not show save button before Yes is selected');

      const yesHtml = renderToStaticMarkup(React.createElement(ParentStep, { ...baseProps, initialParentChoice: 'yes' }));
      assert.ok(yesHtml.includes('Kenya&#x27;s Data Protection Act'), 'Yes view must retain concise DPA explanation');
      assert.ok(yesHtml.includes('I agree &amp; save progress'), 'Yes view must show explicit agreement button');

      const noHtml = renderToStaticMarkup(React.createElement(ParentStep, { ...baseProps, initialParentChoice: 'no' }));
      assert.ok(noHtml.includes('Please hand this device to a parent or guardian'), 'No view must guide learner to hand device to parent');
      assert.ok(noHtml.includes('A parent or guardian is here now'), 'No view must allow parent to take over');
      assert.ok(!noHtml.includes('I agree &amp; save progress'), 'No view must never offer parental consent save button');

      const errHtml = renderToStaticMarkup(
        React.createElement(ParentStep, {
          ...baseProps,
          initialParentChoice: 'yes',
          parentStepError: 'Too many attempts. Please wait a minute and try again.'
        })
      );
      assert.ok(errHtml.includes('role="alert"') && errHtml.includes('Too many attempts'));
    });

    await test('6. Saved onboarding progress persists across simulated page refresh', () => {
      resetOnboarding();
      setOnboardingGrade('grade-6');
      setOnboardingLearnerName('Zawadi');
      recordFirstLessonCompletion('mission-g6-fractions', 25, 10);

      const user = {
        id: 'user-saved-1',
        name: 'Zawadi',
        email,
        role: 'STUDENT' as const,
        avatar: 'cheetah',
        createdAt: new Date().toISOString(),
        studentProfileId: 'student-saved-1',
        consentAgreedAt: new Date().toISOString(),
        consentVersion: LEGAL_VERSION
      };
      const merged = mergeGuestProgressIntoProfile({
        id: 'student-saved-1',
        userId: user.id,
        fullName: 'Zawadi',
        gradeId: 'grade-6',
        schoolName: 'Simba Primary Academy',
        county: 'Nairobi',
        avatar: 'cheetah',
        level: 1,
        xp: 0,
        coins: 0,
        hearts: 5,
        maxHearts: 5,
        streakDays: 1,
        lastActiveDate: new Date().toISOString().split('T')[0],
        streakFrozen: false,
        unlockedWorldIds: ['world-math-kingdom'],
        completedMissionIds: [],
        badges: [],
        equippedTitle: 'CBC Explorer'
      });
      savePersistedUserProfile(user, merged);

      // Simulate page refresh by reading back from storage
      const restored = getPersistedUserProfile();
      assert.equal(isReturningUser(), true);
      assert.equal(restored.user?.id, 'user-saved-1');
      assert.equal(restored.studentProfile?.gradeId, 'grade-6');
      assert.equal(restored.studentProfile?.xp, 25);
      assert.ok(restored.studentProfile?.completedMissionIds.includes('mission-g6-fractions'));
    });

    await test('7. Rebuilt api/_vercelApp.cjs includes https://www.jifuno.com and https://jifuno.com in CORS allowlist', () => {
      const bundle = fs.readFileSync(path.resolve('api/_vercelApp.cjs'), 'utf8');
      assert.ok(bundle.includes('https://www.jifuno.com'), 'api/_vercelApp.cjs must allow https://www.jifuno.com');
      assert.ok(bundle.includes('https://jifuno.com'), 'api/_vercelApp.cjs must allow https://jifuno.com');
    });

    await test('8. POST /api/analytics from https://www.jifuno.com and https://jifuno.com records valid events (202) and rejects invalid events (400)', async () => {
      for (const origin of ['https://www.jifuno.com', 'https://jifuno.com']) {
        const res = await fetch(`${base}/analytics`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: origin,
            'x-forwarded-for': '10.88.1.9'
          },
          body: JSON.stringify({
            event: 'onboarding_started',
            anonymousUserId: 'guest-test-1',
            properties: { gradeId: 'grade-1' }
          })
        });
        const json = await res.json();
        assert.equal(res.status, 202, `Expected 202 for /api/analytics from ${origin}, got ${res.status}`);
        assert.equal(res.headers.get('access-control-allow-origin'), origin);
        assert.equal(json.ok, true);
        assert.equal(json.recorded, true);
      }

      const invalidRes = await fetch(`${base}/analytics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://www.jifuno.com',
          'x-forwarded-for': '10.88.1.10'
        },
        body: JSON.stringify({ event: 'unknown_arbitrary_event' })
      });
      assert.equal(invalidRes.status, 400, 'Invalid analytics event name must return 400');
    });
  } finally {
    await new Promise<void>((resolve) => {
      server.closeAllConnections?.();
      server.close(() => resolve());
    });
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
  process.exitCode = failed > 0 ? 1 : 0;
}

run().catch(err => {
  console.error('Unhandled error in BUG 002 suite:', err);
  process.exitCode = 1;
});
