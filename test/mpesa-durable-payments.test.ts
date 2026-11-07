import assert from 'node:assert';
import { cbeDb } from '../server/cbeDb.js';
import { isPostgresPersistenceActive } from '../server/postgresStore.js';
import { PaymentTransaction } from '../src/types/subscription.js';

console.log('🧪 M-Pesa durable payments: lookup across instances, awaited writes, no demo-learner fallback\n');

const stamp = Date.now();
const baseTx = (suffix: string): PaymentTransaction => ({
  id: `tx-durable-${suffix}-${stamp}`,
  checkoutRequestId: `ws_CO_durable_${suffix}_${stamp}`,
  merchantRequestId: `mr-${suffix}-${stamp}`,
  userId: `user-durable-${suffix}-${stamp}`,
  studentId: `student-durable-${suffix}-${stamp}`,
  planId: 'MONTHLY',
  amountKes: 450,
  phoneNumber: '254712345678',
  status: 'PENDING',
  paymentMethod: 'MPESA',
  createdAt: new Date().toISOString()
});

// These tests exercise the in-memory path; Postgres write-through is covered by test:task7.
assert.strictEqual(isPostgresPersistenceActive(), false, 'tests must run without Postgres persistence');

console.log('Test 1: hydratePaymentTransaction makes a payment from another instance visible');
{
  const stored = baseTx('hydrate');
  assert.strictEqual(cbeDb.getTransactionByCheckoutId(stored.checkoutRequestId), undefined, 'unknown before hydrate');
  cbeDb.hydratePaymentTransaction(stored);
  assert.strictEqual(cbeDb.getTransactionByCheckoutId(stored.checkoutRequestId)?.id, stored.id);
  console.log('  ✓ payment found after hydrate');
}

console.log('Test 2: hydrate refreshes a stale PENDING copy with the settled state');
{
  const tx = baseTx('stale');
  cbeDb.recordPaymentTransaction(tx);
  cbeDb.hydratePaymentTransaction({ ...tx, status: 'SUCCESS', mpesaReceiptNumber: 'SHKDUR1', completedAt: new Date().toISOString() });
  const after = cbeDb.getTransactionByCheckoutId(tx.checkoutRequestId);
  assert.strictEqual(after?.status, 'SUCCESS', 'settled state from Postgres wins over stale memory');
  assert.strictEqual(after?.mpesaReceiptNumber, 'SHKDUR1');
  console.log('  ✓ stale PENDING replaced by SUCCESS');
}

console.log('Test 3: durable record/update return persisted=true and update memory');
{
  const tx = baseTx('durable');
  const rec = await cbeDb.recordPaymentTransactionDurable(tx);
  assert.strictEqual(rec.persisted, true);
  const upd = await cbeDb.updatePaymentTransactionDurable(tx.id, { status: 'FAILED', failureReason: 'cancelled' });
  assert.strictEqual(upd.persisted, true);
  assert.strictEqual(cbeDb.getTransactionByCheckoutId(tx.checkoutRequestId)?.status, 'FAILED');
  const missing = await cbeDb.updatePaymentTransactionDurable('does-not-exist', { status: 'FAILED' });
  assert.strictEqual(missing.tx, undefined, 'updating an unknown payment returns no transaction');
  console.log('  ✓ durable writes behave and report persistence');
}

console.log('Test 4: activateSubscriptionDurable covers the paying learner, not the demo learner');
{
  const tx = baseTx('sub');
  const { record, persisted } = await cbeDb.activateSubscriptionDurable({
    userId: tx.userId,
    planId: tx.planId,
    studentIds: [tx.studentId!],
    paymentId: tx.id
  });
  assert.strictEqual(persisted, true);
  assert.deepStrictEqual(record.studentIds, [tx.studentId]);
  assert.ok(!record.studentIds.includes('student-amina-01'), 'must not fall back to the demo learner');
  assert.strictEqual(cbeDb.getSubscriptionForUser(tx.userId)?.status, 'ACTIVE');
  console.log('  ✓ subscription attached to the right learner');
}

console.log('\n✅ M-Pesa durable payments tests passed');
