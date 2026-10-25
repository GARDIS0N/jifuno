-- Migration: Telegram Bot Tables and Functions (Matching Live Supabase Schema)
-- telegram_subscribers(chat_id bigint, first_name text, grade_id text, active boolean, streak int, best_streak int, answered_total int, correct_total int, last_answered_date date, created_at timestamptz)
-- telegram_polls(poll_id text, chat_id bigint, question_id text, correct_index int, answered boolean, sent_at timestamptz)

CREATE TABLE IF NOT EXISTS public.telegram_subscribers (
    chat_id BIGINT PRIMARY KEY,
    first_name TEXT,
    grade_id TEXT NOT NULL DEFAULT 'grade-4',
    active BOOLEAN NOT NULL DEFAULT true,
    streak INT NOT NULL DEFAULT 0,
    best_streak INT NOT NULL DEFAULT 0,
    answered_total INT NOT NULL DEFAULT 0,
    correct_total INT NOT NULL DEFAULT 0,
    last_answered_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_telegram_subscribers_active ON public.telegram_subscribers(active, grade_id);

CREATE TABLE IF NOT EXISTS public.telegram_polls (
    poll_id TEXT PRIMARY KEY,
    chat_id BIGINT NOT NULL,
    question_id TEXT NOT NULL,
    correct_index INT NOT NULL,
    answered BOOLEAN NOT NULL DEFAULT false,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_telegram_polls_chat_id ON public.telegram_polls(chat_id);
CREATE INDEX IF NOT EXISTS idx_telegram_polls_sent_at ON public.telegram_polls(sent_at);

-- Row Level Security (RLS)
ALTER TABLE public.telegram_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_polls ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'telegram_subscribers' 
        AND policyname = 'Service role full access on telegram_subscribers'
    ) THEN
        CREATE POLICY "Service role full access on telegram_subscribers" ON public.telegram_subscribers
            FOR ALL USING (auth.role() = 'service_role');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'telegram_polls' 
        AND policyname = 'Service role full access on telegram_polls'
    ) THEN
        CREATE POLICY "Service role full access on telegram_polls" ON public.telegram_polls
            FOR ALL USING (auth.role() = 'service_role');
    END IF;
END $$;
