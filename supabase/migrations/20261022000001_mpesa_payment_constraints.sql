-- Migration: 20261022000001_mpesa_payment_constraints.sql
-- Enforces durable uniqueness constraints and partial indexes on M-Pesa payment transactions

-- Ensure table exists if not already defined in Supabase
CREATE TABLE IF NOT EXISTS payment_transactions (
    id TEXT PRIMARY KEY,
    checkout_request_id TEXT NOT NULL,
    merchant_request_id TEXT,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id TEXT,
    plan_id TEXT NOT NULL,
    amount_kes NUMERIC(10, 2) NOT NULL,
    phone_number TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
    payment_method TEXT NOT NULL DEFAULT 'MPESA',
    mpesa_receipt_number TEXT,
    failure_reason TEXT,
    raw_callback JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 1. Unique constraint / index on checkout_request_id for idempotency
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_checkout_request_id 
    ON payment_transactions (checkout_request_id);

-- 2. Unique partial index on mpesa_receipt_number where not null (prevent duplicate receipt redemption)
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_mpesa_receipt 
    ON payment_transactions (mpesa_receipt_number) 
    WHERE mpesa_receipt_number IS NOT NULL;

-- 3. Index on user_id for fast billing history lookup
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id 
    ON payment_transactions (user_id);
