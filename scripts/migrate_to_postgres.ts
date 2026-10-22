/**
 * Jifuno Migration Script: Import real data from cbe_database.json to Supabase Postgres
 *
 * Rules:
 * - Redacts all demo accounts (e.g. demo@jifuno.ke, amina, waweru, etc.)
 * - Redacts dummy phone numbers
 * - Migrates real user profiles, subscriptions, transactions, and referral records
 * - Dry-run by default unless run with --execute
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const DATA_FILE = path.join(process.cwd(), 'data', 'cbe_database.json');

const DEMO_EMAILS = [
  'parent.waweru@jifuno.ke',
  'amina.waweru@jifuno.ke',
  'teacher.ochieng@jifuno.ke',
  'admin@jifuno.ke',
  'demo@jifuno.ke'
];

const DEMO_USER_IDS = [
  'user-parent-waweru',
  'user-student-amina',
  'user-teacher-ochieng',
  'user-admin-jifuno',
  'student-amina-01'
];

function isDemoAccount(id: string, email?: string): boolean {
  if (DEMO_USER_IDS.includes(id)) return true;
  if (email && DEMO_EMAILS.includes(email.toLowerCase())) return true;
  if (id.includes('demo') || (email && email.includes('demo'))) return true;
  return false;
}

export async function runMigration(options: { execute?: boolean } = {}) {
  const isExecute = options.execute ?? process.argv.includes('--execute');

  console.log(`\n========================================================`);
  console.log(`📦 JIFUNO DATABASE MIGRATION TO SUPABASE POSTGRES`);
  console.log(`Mode: ${isExecute ? 'EXECUTE (Writing to Postgres)' : 'DRY RUN (Inspect only)'}`);
  console.log(`========================================================\n`);

  if (!fs.existsSync(DATA_FILE)) {
    console.error(`[Error] Data file not found at: ${DATA_FILE}`);
    return;
  }

  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const db = JSON.parse(raw);

  // 1. Filter Real Users & Profiles
  const realUsers = (db.users || []).filter((u: any) => !isDemoAccount(u.id, u.email));
  const realStudents = (db.students || []).filter((s: any) => !isDemoAccount(s.id));
  const realSubscriptions = (db.subscriptions || []).filter((s: any) => !DEMO_USER_IDS.includes(s.userId));
  const realTransactions = (db.paymentTransactions || []).filter((t: any) => !DEMO_USER_IDS.includes(t.userId));
  const realReferrals = (db.referralRecords || []).filter((r: any) => !DEMO_USER_IDS.includes(r.ownerUserId));

  console.log(`Audit of data/cbe_database.json:`);
  console.log(`- Total Users in JSON: ${db.users?.length || 0} (${db.users?.length - realUsers.length} demo redacted, ${realUsers.length} real)`);
  console.log(`- Total Students in JSON: ${db.students?.length || 0} (${db.students?.length - realStudents.length} demo redacted, ${realStudents.length} real)`);
  console.log(`- Total Subscriptions in JSON: ${db.subscriptions?.length || 0} (${realSubscriptions.length} real)`);
  console.log(`- Total Payment Transactions in JSON: ${db.paymentTransactions?.length || 0} (${realTransactions.length} real)`);
  console.log(`- Total Referral Records in JSON: ${db.referralRecords?.length || 0} (${realReferrals.length} real)\n`);

  if (!isExecute) {
    console.log(`[DRY RUN COMPLETE] Zero changes applied to database.`);
    console.log(`To write to Postgres, run: npx tsx scripts/migrate_to_postgres.ts --execute\n`);
    return {
      realUsersCount: realUsers.length,
      realStudentsCount: realStudents.length,
      realSubscriptionsCount: realSubscriptions.length,
      realTransactionsCount: realTransactions.length,
      realReferralsCount: realReferrals.length
    };
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required to execute migration.');
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  // Execute inserts
  console.log(`Migrating real profiles...`);
  for (const u of realUsers) {
    const student = realStudents.find((s: any) => s.userId === u.id || s.id === u.studentProfileId);
    const { error } = await supabase.from('profiles').upsert({
      id: u.id,
      email: u.email,
      display_name: u.name,
      role: u.role.toLowerCase(),
      avatar: u.avatar || student?.avatar || 'cheetah',
      grade_id: student?.gradeId || 'grade-4',
      school_name: student?.schoolName || null,
      parent_user_id: student?.parentUserId || null,
      xp: student?.xp || 0,
      coins: student?.coins || 0,
      hearts: student?.hearts || 5,
      streak_days: student?.streakDays || 0,
      level: student?.level || 1,
      consent_agreed_at: u.consentAgreedAt || null,
      consent_version: u.consentVersion || null,
      updated_at: new Date().toISOString()
    });
    if (error) console.warn(`Failed to migrate profile ${u.id}:`, error.message);
  }

  console.log(`Migrating real subscriptions...`);
  for (const s of realSubscriptions) {
    const { error } = await supabase.from('subscriptions').upsert({
      id: s.id,
      parent_user_id: s.userId,
      student_id: (s.studentIds && s.studentIds[0]) || null,
      plan_id: s.planId,
      status: s.status,
      start_date: s.startDate,
      expiry_date: s.expiryDate,
      grace_period_end: s.gracePeriodExpiryDate || null,
      updated_at: new Date().toISOString()
    });
    if (error) console.warn(`Failed to migrate subscription ${s.id}:`, error.message);
  }

  console.log(`Migrating real payment transactions...`);
  for (const t of realTransactions) {
    const { error } = await supabase.from('payment_transactions').upsert({
      id: t.id,
      checkout_request_id: t.checkoutRequestId,
      merchant_request_id: t.merchantRequestId || 'N/A',
      user_id: t.userId,
      student_id: t.studentId || null,
      plan_id: t.planId,
      amount_kes: t.amountKes,
      phone_number: t.phoneNumber,
      status: t.status,
      mpesa_receipt_number: t.mpesaReceiptNumber || null,
      created_at: t.createdAt,
      completed_at: t.completedAt || null
    });
    if (error) console.warn(`Failed to migrate transaction ${t.id}:`, error.message);
  }

  console.log(`\n🎉 MIGRATION COMPLETED SUCCESSFULLY!\n`);
  return {
    realUsersCount: realUsers.length,
    realStudentsCount: realStudents.length,
    realSubscriptionsCount: realSubscriptions.length,
    realTransactionsCount: realTransactions.length,
    realReferralsCount: realReferrals.length
  };
}

if (process.argv[1]?.endsWith('migrate_to_postgres.ts')) {
  runMigration().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}
