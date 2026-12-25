/**
 * Phase G2.1: Payment Status Endpoint Ownership, Anti-Enumeration, Rate Limiting
 * & M-Pesa Callback Hardening Test Suite.
 */

import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { apiRouter } from '../server/apiRouter.js';
import { cbeDb } from '../server/cbeDb.js';
import { PaymentTransaction } from '../src/types/subscription.js';
import { User } from '../src/types.js';

function createTestServer() {
  const app = express();
  app.use(express.json());
  // Test auth injector simulating verified server-side JWT middleware (ONLY reads test-only header)
  app.use((req, _res, next) => {
    const testRole = req.headers['x-test-verified-role'] as string | undefined;
    const testUserId = req.headers['x-test-verified-user'] as string | undefined;
    if (testUserId && testRole) {
      req.user = {
        id: testUserId,
        email: `${testUserId}@jifuno.test`,
        name: testUserId,
        role: testRole as User['role'],
        createdAt: new Date().toISOString()
      };
    }
    next();
  });
  app.use('/api', apiRouter);
  return app;
}

async function reqJson(
  baseUrl: string,
  method: string,
  path: string,
  opts?: { headers?: Record<string, string>; body?: any }
): Promise<{ status: number; headers: Headers; body: any }> {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(opts?.headers || {})
    },
    body: opts?.body ? JSON.stringify(opts.body) : undefined
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body };
}

async function main() {
  console.log('\n=== Phase G2.1: Payment Status Ownership & M-Pesa Callback Hardening Tests ===');

  const app = createTestServer();
  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const suffix = Date.now();
  const userA = `user-pay-a-${suffix}`;
  const userB = `user-pay-b-${suffix}`;
  const adminUser = `admin-pay-${suffix}`;
  const checkoutA = `ws_CO_pay_a_${suffix}`;
  const checkoutB = `ws_CO_pay_b_${suffix}`;
  const merchantA = `MR_A_${suffix}`;
  const merchantB = `MR_B_${suffix}`;

  const txA: PaymentTransaction = {
    id: `tx-a-${suffix}`,
    checkoutRequestId: checkoutA,
    merchantRequestId: merchantA,
    userId: userA,
    studentId: `student-a-${suffix}`,
    planId: 'MONTHLY',
    amountKes: 450,
    phoneNumber: '254712345678',
    status: 'PENDING',
    paymentMethod: 'MPESA',
    createdAt: new Date().toISOString()
  };

  const txB: PaymentTransaction = {
    id: `tx-b-${suffix}`,
    checkoutRequestId: checkoutB,
    merchantRequestId: merchantB,
    userId: userB,
    studentId: `student-b-${suffix}`,
    planId: 'MONTHLY',
    amountKes: 450,
    phoneNumber: '254799887766',
    status: 'SUCCESS',
    paymentMethod: 'MPESA',
    mpesaReceiptNumber: `RCPT${suffix}`,
    rawCallback: { secretInternal: 'do-not-expose' },
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString()
  };

  cbeDb.recordPaymentTransaction(txA);
  cbeDb.recordPaymentTransaction(txB);

  const prevNodeEnv = process.env.NODE_ENV;
  const prevSecret = process.env.MPESA_CALLBACK_SECRET;

  try {
    // --- TASK 1: PAYMENT STATUS ENDPOINT ---

    // 1. Unauthenticated request (even with spoofed x-user-id / ?userId=) must fail with 401
    const r1 = await reqJson(baseUrl, 'GET', `/api/payments/status/${checkoutA}?userId=${userA}`, {
      headers: { 'x-user-id': userA }
    });
    assert.equal(r1.status, 401);
    assert.equal(r1.headers.get('cache-control'), 'no-store');
    console.log('  PASS  1. Unauthenticated payment status request rejected (401), forged headers ignored');

    // 2. User A accessing User B's transaction -> 404 (identical to nonexistent)
    const r2 = await reqJson(baseUrl, 'GET', `/api/payments/status/${checkoutB}`, {
      headers: { 'x-test-verified-user': userA, 'x-test-verified-role': 'PARENT' }
    });
    assert.equal(r2.status, 404);

    // 3. User A accessing invalid/nonexistent checkout ID -> identical 404 body (anti-enumeration)
    const r3 = await reqJson(baseUrl, 'GET', `/api/payments/status/ws_CO_does_not_exist_${suffix}`, {
      headers: { 'x-test-verified-user': userA, 'x-test-verified-role': 'PARENT' }
    });
    assert.equal(r3.status, 404);
    assert.deepEqual(r2.body, r3.body, 'Cross-user access and invalid ID must return identical 404 payload');
    console.log('  PASS  2-3. Cross-user access & invalid checkout ID return identical 404 (no enumeration oracle)');

    // 4. User B accessing own transaction -> 200 with minimum necessary fields only
    const r4 = await reqJson(baseUrl, 'GET', `/api/payments/status/${checkoutB}`, {
      headers: { 'x-test-verified-user': userB, 'x-test-verified-role': 'PARENT' }
    });
    assert.equal(r4.status, 200);
    assert.equal(r4.body.status, 'SUCCESS');
    assert.equal(r4.body.checkoutRequestId, checkoutB);
    assert.equal(r4.body.amountKes, 450);
    assert.equal('phoneNumber' in r4.body, false, 'phoneNumber must not be leaked');
    assert.equal('rawCallback' in r4.body, false, 'rawCallback must not be leaked');
    assert.equal('userId' in r4.body, false, 'userId must not be leaked');
    assert.equal('merchantRequestId' in r4.body, false, 'merchantRequestId must not be leaked');
    console.log('  PASS  4. Owner accessing own transaction succeeds (200) with minimal fields only');

    // 5. Authorized ADMIN accessing User B's transaction -> 200
    const r5 = await reqJson(baseUrl, 'GET', `/api/payments/status/${checkoutB}`, {
      headers: { 'x-test-verified-user': adminUser, 'x-test-verified-role': 'ADMIN' }
    });
    assert.equal(r5.status, 200);
    assert.equal(r5.body.checkoutRequestId, checkoutB);
    console.log('  PASS  5. Authorized ADMIN can inspect transaction status (200)');

    // 6. Repeated enumeration attempts hit rate limit (429)
    const enumUser = `user-enum-${suffix}`;
    let hit429 = false;
    for (let i = 0; i < 35; i++) {
      const r = await reqJson(baseUrl, 'GET', `/api/payments/status/ws_CO_probe_${i}`, {
        headers: { 'x-test-verified-user': enumUser, 'x-test-verified-role': 'PARENT' }
      });
      if (r.status === 429) {
        hit429 = true;
        assert.ok(r.headers.get('retry-after'), '429 response must include Retry-After header');
        break;
      }
    }
    assert.equal(hit429, true, 'Expected rate limiter to throttle repeated enumeration attempts with 429');
    console.log('  PASS  6. Repeated enumeration attempts throttled with 429 + Retry-After');

    // --- TASK 2: M-PESA CALLBACK HARDENING ---

    // 7. Missing MPESA_CALLBACK_SECRET in staging fails closed (403)
    process.env.NODE_ENV = 'staging';
    delete process.env.MPESA_CALLBACK_SECRET;
    const cbFailClosed = await reqJson(baseUrl, 'POST', '/api/payments/mpesa/callback', {
      body: { Body: { stkCallback: { CheckoutRequestID: checkoutA, MerchantRequestID: merchantA, ResultCode: 0, ResultDesc: 'OK' } } }
    });
    assert.equal(cbFailClosed.status, 403);
    console.log('  PASS  7. Missing MPESA_CALLBACK_SECRET in staging fails closed (403)');

    // 8. Invalid token rejected with 403
    process.env.MPESA_CALLBACK_SECRET = 'stg-test-cb-secret-2026';
    const cbBadToken = await reqJson(baseUrl, 'POST', '/api/payments/mpesa/callback?token=wrong-token', {
      body: { Body: { stkCallback: { CheckoutRequestID: checkoutA, MerchantRequestID: merchantA, ResultCode: 0, ResultDesc: 'OK' } } }
    });
    assert.equal(cbBadToken.status, 403);
    console.log('  PASS  8. Invalid callback token rejected (403)');

    // 9. MerchantRequestID mismatch rejected with 403 without crediting
    const cbBadMerchant = await reqJson(baseUrl, 'POST', '/api/payments/mpesa/callback', {
      headers: { 'x-mpesa-callback-token': 'stg-test-cb-secret-2026' },
      body: {
        Body: {
          stkCallback: {
            CheckoutRequestID: checkoutA,
            MerchantRequestID: 'FORGED_MERCHANT_ID',
            ResultCode: 0,
            ResultDesc: 'The service request is processed successfully.',
            CallbackMetadata: { Item: [{ Name: 'Amount', Value: 450 }, { Name: 'MpesaReceiptNumber', Value: 'FAKE1' }] }
          }
        }
      }
    });
    assert.equal(cbBadMerchant.status, 403);
    assert.equal(cbeDb.getTransactionByCheckoutId(checkoutA)?.status, 'PENDING');
    console.log('  PASS  9. MerchantRequestID mismatch rejected (403) without settling transaction');

    // 10. Missing Amount in ResultCode=0 callback rejected and marked FAILED
    const checkoutNoAmt = `ws_CO_noamt_${suffix}`;
    cbeDb.recordPaymentTransaction({
      ...txA,
      id: `tx-noamt-${suffix}`,
      checkoutRequestId: checkoutNoAmt,
      merchantRequestId: `MR_NOAMT_${suffix}`
    });
    const cbNoAmt = await reqJson(baseUrl, 'POST', '/api/payments/mpesa/callback', {
      headers: { 'x-mpesa-callback-token': 'stg-test-cb-secret-2026' },
      body: {
        Body: {
          stkCallback: {
            CheckoutRequestID: checkoutNoAmt,
            MerchantRequestID: `MR_NOAMT_${suffix}`,
            ResultCode: 0,
            ResultDesc: 'Success without amount',
            CallbackMetadata: { Item: [{ Name: 'MpesaReceiptNumber', Value: 'NOAMT1' }] }
          }
        }
      }
    });
    assert.equal(cbNoAmt.status, 200);
    assert.equal(cbeDb.getTransactionByCheckoutId(checkoutNoAmt)?.status, 'FAILED');
    console.log('  PASS 10. Missing Amount in ResultCode=0 callback rejected and marked FAILED');

    // 11. Valid callback settles once; duplicate replay is safely ignored without double-credit
    const cbValid = await reqJson(baseUrl, 'POST', '/api/payments/mpesa/callback?token=stg-test-cb-secret-2026', {
      body: {
        Body: {
          stkCallback: {
            CheckoutRequestID: checkoutA,
            MerchantRequestID: merchantA,
            ResultCode: 0,
            ResultDesc: 'The service request is processed successfully.',
            CallbackMetadata: {
              Item: [
                { Name: 'Amount', Value: 450 },
                { Name: 'MpesaReceiptNumber', Value: `VALID${suffix}` },
                { Name: 'PhoneNumber', Value: '254712345678' }
              ]
            }
          }
        }
      }
    });
    assert.equal(cbValid.status, 200);
    assert.equal(cbeDb.getTransactionByCheckoutId(checkoutA)?.status, 'SUCCESS');

    const cbReplay = await reqJson(baseUrl, 'POST', '/api/payments/mpesa/callback?token=stg-test-cb-secret-2026', {
      body: {
        Body: {
          stkCallback: {
            CheckoutRequestID: checkoutA,
            MerchantRequestID: merchantA,
            ResultCode: 0,
            ResultDesc: 'Duplicate replay',
            CallbackMetadata: { Item: [{ Name: 'Amount', Value: 450 }, { Name: 'MpesaReceiptNumber', Value: `REPLAY${suffix}` }] }
          }
        }
      }
    });
    assert.equal(cbReplay.status, 200);
    assert.equal(cbReplay.body.ResultDesc, 'Accepted (Already Settled)');
    assert.equal(cbeDb.getTransactionByCheckoutId(checkoutA)?.mpesaReceiptNumber, `VALID${suffix}`);
    console.log('  PASS 11. Valid callback settles once; duplicate replay ignored idempotently');

    console.log('\nResult: 11 passed, 0 failed');
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevSecret === undefined) delete process.env.MPESA_CALLBACK_SECRET;
    else process.env.MPESA_CALLBACK_SECRET = prevSecret;
    server.close();
  }
}

main().catch(err => {
  console.error('PAYMENT SECURITY HARDENING TEST FAILED:', err);
  process.exit(1);
});
