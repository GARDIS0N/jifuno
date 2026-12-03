import {
  TelegramSubscriber,
  TelegramPollRecord,
  gradeNumberToGradeId
} from './types.js';
import { getSupabaseAdminClient } from './supabaseAdmin.js';

/**
 * Data Access Layer for Jifuno Telegram Bot
 * Strictly operates on live Supabase tables:
 * - telegram_subscribers(chat_id bigint, first_name text, grade_id text, active boolean, streak int, best_streak int, answered_total int, correct_total int, last_answered_date date, created_at timestamptz)
 * - telegram_polls(poll_id text, chat_id bigint, question_id text, correct_index int, answered boolean, sent_at timestamptz)
 */
class TelegramDatabase {
  private inMemorySubscribers: Map<number, TelegramSubscriber> = new Map();
  private inMemoryPolls: Map<string, TelegramPollRecord> = new Map();

  /**
   * Subscribes a user or reactivates an existing subscriber.
   * Defaults grade_id to 'grade-4' unless specified.
   */
  public async subscribe(params: {
    chatId: number;
    firstName?: string | null;
    gradeId?: string;
  }): Promise<TelegramSubscriber> {
    const gradeId = params.gradeId || 'grade-4';
    const now = new Date().toISOString();

    const existing = this.inMemorySubscribers.get(params.chatId);
    const subscriber: TelegramSubscriber = {
      chat_id: params.chatId,
      first_name: params.firstName ?? existing?.first_name ?? null,
      grade_id: existing ? existing.grade_id : gradeId,
      active: true,
      streak: existing ? existing.streak : 0,
      best_streak: existing ? existing.best_streak : 0,
      answered_total: existing ? existing.answered_total : 0,
      correct_total: existing ? existing.correct_total : 0,
      last_answered_date: existing ? existing.last_answered_date : null,
      created_at: existing ? existing.created_at : now
    };

    this.inMemorySubscribers.set(params.chatId, subscriber);

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('telegram_subscribers')
          .upsert(
            {
              chat_id: subscriber.chat_id,
              first_name: subscriber.first_name,
              grade_id: subscriber.grade_id,
              active: true,
              streak: subscriber.streak,
              best_streak: subscriber.best_streak,
              answered_total: subscriber.answered_total,
              correct_total: subscriber.correct_total,
              last_answered_date: subscriber.last_answered_date,
              created_at: subscriber.created_at
            },
            { onConflict: 'chat_id' }
          )
          .select()
          .maybeSingle();

        if (!error && data) {
          this.inMemorySubscribers.set(params.chatId, data as TelegramSubscriber);
          return data as TelegramSubscriber;
        } else if (error) {
          console.warn('[TelegramDB] Supabase subscribe notice:', error.message);
        }
      } catch (err) {
        console.warn('[TelegramDB] Supabase subscribe exception:', err);
      }
    }

    return subscriber;
  }

  /**
   * Unsubscribes a user (/stop). Sets active = false.
   */
  public async unsubscribe(chatId: number): Promise<boolean> {
    const existing = this.inMemorySubscribers.get(chatId);
    if (existing) {
      existing.active = false;
    }

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { error } = await supabase
          .from('telegram_subscribers')
          .update({ active: false })
          .eq('chat_id', chatId);

        if (error) {
          console.warn('[TelegramDB] Supabase unsubscribe notice:', error.message);
        }
      } catch (err) {
        console.warn('[TelegramDB] Supabase unsubscribe exception:', err);
      }
    }

    return true;
  }

  /**
   * Sets the user's CBC grade_id (configurable Grades 1-9, e.g. 'grade-1' through 'grade-9').
   */
  public async setGrade(chatId: number, gradeInput: string | number): Promise<TelegramSubscriber | null> {
    let gradeId: string;
    if (typeof gradeInput === 'number') {
      if (gradeInput < 1 || gradeInput > 9) {
        throw new Error('Grade must be an integer between 1 and 9.');
      }
      gradeId = gradeNumberToGradeId(gradeInput);
    } else {
      const match = String(gradeInput).match(/\d+/);
      const num = match ? parseInt(match[0], 10) : 4;
      if (num < 1 || num > 9) {
        throw new Error('Grade must be an integer between 1 and 9.');
      }
      gradeId = gradeNumberToGradeId(num);
    }

    let subscriber = this.inMemorySubscribers.get(chatId);
    if (!subscriber) {
      subscriber = await this.subscribe({ chatId, gradeId });
    } else {
      subscriber.grade_id = gradeId;
      this.inMemorySubscribers.set(chatId, subscriber);
    }

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('telegram_subscribers')
          .update({ grade_id: gradeId })
          .eq('chat_id', chatId)
          .select()
          .maybeSingle();

        if (!error && data) {
          subscriber = data as TelegramSubscriber;
          this.inMemorySubscribers.set(chatId, subscriber);
        } else if (error) {
          console.warn('[TelegramDB] Supabase setGrade notice:', error.message);
        }
      } catch (err) {
        console.warn('[TelegramDB] Supabase setGrade exception:', err);
      }
    }

    return subscriber;
  }

  /**
   * Retrieves a subscriber by chat_id.
   */
  public async getSubscriber(chatId: number): Promise<TelegramSubscriber | null> {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('telegram_subscribers')
          .select('*')
          .eq('chat_id', chatId)
          .maybeSingle();

        if (!error && data) {
          this.inMemorySubscribers.set(chatId, data as TelegramSubscriber);
          return data as TelegramSubscriber;
        }
      } catch (err) {
        console.warn('[TelegramDB] Supabase getSubscriber warning:', err);
      }
    }

    return this.inMemorySubscribers.get(chatId) || null;
  }

  /**
   * Retrieves all active subscribers (optionally filtered by grade_id).
   */
  public async getActiveSubscribers(gradeId?: string): Promise<TelegramSubscriber[]> {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        let query = supabase
          .from('telegram_subscribers')
          .select('*')
          .eq('active', true);

        if (gradeId) {
          query = query.eq('grade_id', gradeId);
        }

        const { data, error } = await query;
        if (!error && Array.isArray(data)) {
          for (const item of data) {
            this.inMemorySubscribers.set(item.chat_id, item as TelegramSubscriber);
          }
          return data as TelegramSubscriber[];
        }
      } catch (err) {
        console.warn('[TelegramDB] Supabase getActiveSubscribers warning:', err);
      }
    }

    // In-memory fallback
    const list = Array.from(this.inMemorySubscribers.values()).filter(s => s.active);
    if (gradeId) {
      return list.filter(s => s.grade_id === gradeId);
    }
    return list;
  }

  /**
   * Records a sent Telegram quiz poll in `telegram_polls`.
   */
  public async recordPoll(record: {
    pollId: string;
    chatId: number;
    questionId: string;
    correctIndex: number;
  }): Promise<TelegramPollRecord> {
    const now = new Date().toISOString();
    const pollRecord: TelegramPollRecord = {
      poll_id: record.pollId,
      chat_id: record.chatId,
      question_id: record.questionId,
      correct_index: record.correctIndex,
      answered: false,
      sent_at: now
    };

    this.inMemoryPolls.set(record.pollId, pollRecord);

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('telegram_polls')
          .insert({
            poll_id: pollRecord.poll_id,
            chat_id: pollRecord.chat_id,
            question_id: pollRecord.question_id,
            correct_index: pollRecord.correct_index,
            answered: false,
            sent_at: now
          })
          .select()
          .maybeSingle();

        if (!error && data) {
          this.inMemoryPolls.set(record.pollId, data as TelegramPollRecord);
        } else if (error) {
          console.warn('[TelegramDB] Supabase recordPoll notice:', error.message);
        }
      } catch (err) {
        console.warn('[TelegramDB] Supabase recordPoll exception:', err);
      }
    }

    return pollRecord;
  }

  /**
   * Records a user's answer to a Telegram poll.
   * Updates `telegram_polls.answered = true`.
   * Updates `telegram_subscribers` streak and score counters:
   * - answered_total += 1
   * - correct_total += 1 (if selectedOptionIndex === correct_index)
   * - streak, best_streak, and last_answered_date
   */
  public async recordAnswer(
    pollId: string,
    selectedOptionIndex: number
  ): Promise<{ isCorrect: boolean; pollRecord: TelegramPollRecord | null; subscriber: TelegramSubscriber | null }> {
    let poll = this.inMemoryPolls.get(pollId);

    const supabase = getSupabaseAdminClient();
    if (!poll && supabase) {
      try {
        const { data } = await supabase
          .from('telegram_polls')
          .select('*')
          .eq('poll_id', pollId)
          .maybeSingle();
        if (data) {
          poll = data as TelegramPollRecord;
          this.inMemoryPolls.set(pollId, poll);
        }
      } catch (err) {
        console.warn('[TelegramDB] Supabase fetch poll error:', err);
      }
    }

    if (!poll) {
      console.warn(`[TelegramDB] Poll record ${pollId} not found to record answer.`);
      return { isCorrect: false, pollRecord: null, subscriber: null };
    }

    const isCorrect = selectedOptionIndex === poll.correct_index;
    poll.answered = true;
    this.inMemoryPolls.set(pollId, poll);

    if (supabase) {
      try {
        await supabase
          .from('telegram_polls')
          .update({ answered: true })
          .eq('poll_id', pollId);
      } catch (err) {
        console.warn('[TelegramDB] Supabase poll update answered error:', err);
      }
    }

    // Update subscriber streak and score counters
    const subscriber = await this.getSubscriber(poll.chat_id);
    if (subscriber) {
      subscriber.answered_total += 1;
      if (isCorrect) {
        subscriber.correct_total += 1;
      }

      // Calculate streak based on last_answered_date
      const todayStr = new Date().toISOString().split('T')[0];
      const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

      if (subscriber.last_answered_date === yesterdayStr) {
        subscriber.streak += 1;
      } else if (subscriber.last_answered_date === todayStr) {
        // Already answered today, maintain streak
      } else {
        // Gap > 1 day or first answer
        subscriber.streak = 1;
      }

      subscriber.best_streak = Math.max(subscriber.best_streak, subscriber.streak);
      subscriber.last_answered_date = todayStr;

      this.inMemorySubscribers.set(subscriber.chat_id, subscriber);

      if (supabase) {
        try {
          await supabase
            .from('telegram_subscribers')
            .update({
              answered_total: subscriber.answered_total,
              correct_total: subscriber.correct_total,
              streak: subscriber.streak,
              best_streak: subscriber.best_streak,
              last_answered_date: subscriber.last_answered_date
            })
            .eq('chat_id', subscriber.chat_id);

          // Authoritative learner attempts table integration
          await supabase.from('attempts').insert({
            learner_id: `tg-${subscriber.chat_id}`,
            question_id: poll.question_id,
            is_correct: isCorrect,
            time_ms: 0
          });
        } catch (subErr) {
          console.warn('[TelegramDB] Supabase subscriber counters update error:', subErr);
        }
      }
    }

    return { isCorrect, pollRecord: poll, subscriber };
  }

  /**
   * Retrieves a poll record by poll_id.
   */
  public async getPoll(pollId: string): Promise<TelegramPollRecord | null> {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { data } = await supabase
          .from('telegram_polls')
          .select('*')
          .eq('poll_id', pollId)
          .maybeSingle();
        if (data) return data as TelegramPollRecord;
      } catch (err) {
        console.warn('[TelegramDB] Supabase getPoll error:', err);
      }
    }
    return this.inMemoryPolls.get(pollId) || null;
  }

  /**
   * Clears in-memory maps (for testing).
   */
  public clearInMemoryState(): void {
    this.inMemorySubscribers.clear();
    this.inMemoryPolls.clear();
  }
}

export const telegramDb = new TelegramDatabase();
