import { createClient } from "npm:@supabase/supabase-js@2";
import { buildAppUrl } from "../_shared/appUrl.ts";

const FROM = "Jifuno <hello@jifuno.com>";
const enc = new TextEncoder();

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function sign(userId: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`unsubscribe:${userId}`));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const fmtDate = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

interface Stats {
  parent: string;
  child: string;
  weekRange: string;
  lessons: number;
  accuracy: number;
  minutes: number;
  streak: number;
  reportUrl: string;
  unsubscribeUrl: string;
}

function cell(value: string, label: string, width: string) {
  return `<td width="${width}" align="center" bgcolor="#f3f6f1" style="background-color:#f3f6f1;border-radius:10px;padding-top:16px;padding-bottom:16px"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:28px;line-height:34px;font-weight:bold;color:#0B6B3A">${value}</p><p style="margin:4px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;color:#26332b">${label}</p></td>`;
}

function buildHtml(s: Stats): string {
  const streakLine = s.streak > 0
    ? `<p style="margin:18px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#26332b">${esc(s.child)} is on a <strong>${s.streak}-day streak</strong>. Keep it going!</p>`
    : "";
  return `<!DOCTYPE html><html dir="ltr" lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta http-equiv="X-UA-Compatible" content="IE=edge"></head><body style="background-color:#f3f6f1;margin:0;padding:0"><table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" bgcolor="#f3f6f1"><tr><td align="center" style="padding-top:24px;padding-bottom:24px;padding-left:12px;padding-right:12px"><table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="max-width:600px;background-color:#ffffff;border-radius:12px"><tr><td bgcolor="#0B6B3A" style="background-color:#0B6B3A;padding-top:32px;padding-bottom:32px;padding-left:28px;padding-right:28px;text-align:center"><h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:28px;line-height:36px;color:#ffffff">${esc(s.child)}'s week on Jifuno</h1><p style="margin:8px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#F5D76E">${esc(s.weekRange)}</p></td></tr><tr><td style="padding:28px;padding-bottom:12px"><p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#26332b">Hello ${esc(s.parent)},</p><p style="margin:0 0 18px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#26332b">Here is a quick look at how ${esc(s.child)} did on Jifuno.</p><table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation"><tr>${cell(String(s.lessons), "Lessons completed", "33%")}<td width="2%">&nbsp;</td>${cell(s.accuracy + "%", "Accuracy", "33%")}<td width="2%">&nbsp;</td>${cell(String(s.minutes), "Minutes practised", "30%")}</tr></table>${streakLine}<p style="margin:18px 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#26332b">A little practice each day makes a big difference. Open ${esc(s.child)}'s weekly report on Jifuno.</p><table cellpadding="0" cellspacing="0" border="0" role="presentation" align="center" style="margin-top:8px;margin-bottom:8px"><tr><td align="center" bgcolor="#E6B422" style="background-color:#E6B422;border-radius:10px"><a href="${esc(s.reportUrl)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:18px;font-weight:bold;color:#0B3D20;text-decoration:none">View weekly report</a></td></tr></table><p style="margin:14px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#26332b">Asante sana,<br><strong>The Jifuno Team</strong></p></td></tr><tr><td style="padding:20px 28px 24px 28px"><hr style="border:none;border-top:2px solid #eaeaea;margin:0 0 12px 0"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#6b7280;text-align:center">You are receiving this weekly summary because you are a parent on Jifuno.<br><a href="${esc(s.unsubscribeUrl)}" style="color:#6b7280">Unsubscribe</a><br>Jifuno Learning Technologies &copy; 2026 Jifuno. All rights reserved.</p></td></tr></table></td></tr></table></body></html>`;
}

function buildText(s: Stats): string {
  return `${s.child.toUpperCase()}'S WEEK ON JIFUNO\n${s.weekRange}\n\nHello ${s.parent},\n\nHere is a quick look at how ${s.child} did on Jifuno.\n\nLessons completed: ${s.lessons}\nAccuracy: ${s.accuracy}%\nMinutes practised: ${s.minutes}\n${s.streak > 0 ? `Current streak: ${s.streak} days\n` : ""}\nView weekly report: ${s.reportUrl}\n\nAsante sana,\nThe Jifuno Team\n\nUnsubscribe: ${s.unsubscribeUrl}\nJifuno Learning Technologies \u00a9 2026 Jifuno. All rights reserved.`;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return json({ error: "RESEND_API_KEY not set" }, 500);

  try {
    buildAppUrl("/parent/reports");
  } catch (err: any) {
    return json({ error: err?.message || "APP_URL_NOT_CONFIGURED" }, 500);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const since = new Date(Date.now() - 21 * 86400000).toISOString().slice(0, 10);
  const { data: pending, error } = await supabase
    .from("weekly_learner_summaries")
    .select("id, learner_id, parent_user_id, week_start_date, week_end_date, lessons_completed, total_time_minutes, accuracy_percentage")
    .eq("email_sent", false)
    .not("parent_user_id", "is", null)
    .gte("week_start_date", since)
    .limit(200);
  if (error) return json({ error: "query_failed" }, 500);

  const result = { sent: 0, skipped: 0, failed: 0 };

  for (const row of pending ?? []) {
    const { data: claimed } = await supabase
      .from("weekly_learner_summaries")
      .update({ email_sent: true })
      .eq("id", row.id)
      .eq("email_sent", false)
      .select("id");
    if (!claimed || claimed.length === 0) continue;

    const release = () => supabase.from("weekly_learner_summaries").update({ email_sent: false }).eq("id", row.id);

    const { data: pu } = await supabase.auth.admin.getUserById(row.parent_user_id);
    const parentUser = pu?.user;
    if (!parentUser?.email || parentUser.is_anonymous || parentUser.email.toLowerCase().endsWith("@jifuno.ke")) {
      result.skipped++;
      continue;
    }

    const { data: optOut } = await supabase
      .from("email_opt_outs")
      .select("user_id")
      .eq("user_id", parentUser.id)
      .maybeSingle();
    if (optOut) {
      result.skipped++;
      continue;
    }

    let childName = "your learner";
    if (UUID.test(row.learner_id)) {
      const { data: prof } = await supabase.from("profiles").select("display_name").eq("id", row.learner_id).maybeSingle();
      if (prof?.display_name && prof.display_name.trim()) childName = prof.display_name.trim().split(/\s+/)[0];
    }

    const { data: st } = await supabase.from("learner_stats").select("current_streak").eq("learner_id", row.learner_id).maybeSingle();

    const meta = (parentUser.user_metadata ?? {}) as Record<string, unknown>;
    const rawName = [meta.full_name, meta.name, meta.display_name].find(
      (v) => typeof v === "string" && v.trim().length > 0,
    ) as string | undefined;

    const token = await sign(parentUser.id, serviceKey);
    const reportUrl = buildAppUrl("/parent/reports", {
      learner: row.learner_id,
      week: row.week_start_date,
      source: "weekly_summary",
    });

    const stats: Stats = {
      parent: rawName ? rawName.trim().split(/\s+/)[0] : "there",
      child: childName,
      weekRange: `${fmtDate(row.week_start_date)} to ${fmtDate(row.week_end_date)}`,
      lessons: row.lessons_completed ?? 0,
      accuracy: Math.round(Number(row.accuracy_percentage ?? 0)),
      minutes: row.total_time_minutes ?? 0,
      streak: st?.current_streak ?? 0,
      reportUrl,
      unsubscribeUrl: `${supabaseUrl}/functions/v1/email-unsubscribe?u=${parentUser.id}&t=${token}`,
    };

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [parentUser.email],
        subject: `${childName}'s Jifuno week`,
        html: buildHtml(stats),
        text: buildText(stats),
        headers: { "List-Unsubscribe": `<${stats.unsubscribeUrl}>` },
        tags: [{ name: "type", value: "weekly-summary" }],
      }),
    });

    if (res.ok) {
      result.sent++;
    } else {
      await release();
      result.failed++;
    }
  }

  return json(result);
});
