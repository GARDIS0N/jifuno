import { createClient } from "npm:@supabase/supabase-js@2";
import { buildAppUrl } from "../_shared/appUrl.ts";

const FROM = "Jifuno <hello@jifuno.com>";
const SUBJECT = "Karibu to Jifuno! Learning the CBC just got fun";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function buildHtml(parent: string, child: string, startUrl: string): string {
  const p = esc(parent);
  const c = esc(child);
  const u = esc(startUrl);
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="width=device-width" name="viewport"/><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta content="IE=edge" http-equiv="X-UA-Compatible"/></head><body dir="ltr" lang="en" style="background-color:#f3f6f1"><table border="0" width="100%" cellPadding="0" cellSpacing="0" role="presentation" align="center"><tbody><tr><td dir="ltr" lang="en" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Roboto','Helvetica Neue',Arial,sans-serif;font-size:14px;line-height:155%;background-color:#f3f6f1"><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation" style="max-width:600px;background-color:#ffffff;width:100%;border-radius:12px"><tbody><tr style="width:100%"><td><table width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation" style="background-color:#0B6B3A"><tbody><tr><td style="padding:36px 28px 36px 28px"><h1 style="margin:0;padding:0;font-size:2.25em;line-height:1.44em;font-weight:600;color:#ffffff;text-align:center">Karibu to Jifuno</h1><p style="margin:0;padding:8px 0 0 0;font-size:16px;color:#F5D76E;text-align:center">Learn the Kenyan CBC curriculum through games.</p></td></tr></tbody></table><table width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation"><tbody><tr><td style="padding:28px 28px 10px 28px"><p style="margin:0;padding:0.5em 0;font-size:1em;color:#26332b">Hello ${p},</p><p style="margin:0;padding:0.5em 0;font-size:1em;color:#26332b">Thank you for joining Jifuno. We built it so that revision feels like play, and so that ${c} can enjoy learning every day across Kenyan CBC.</p><h2 style="margin:0;padding:0.4em 0 0 0;font-size:1.8em;line-height:1.44em;font-weight:600;color:#0B6B3A">Here is how to get started</h2><ol style="margin:0;padding:0 0 1em 1.1em"><li style="margin:0 0 0 1em;padding:0.3em 0;color:#26332b">Open Jifuno and pick a subject to begin.</li><li style="margin:0 0 0 1em;padding:0.3em 0;color:#26332b">Play through a short lesson and answer the questions.</li><li style="margin:0 0 0 1em;padding:0.3em 0;color:#26332b">Come back each day to keep learning and build progress.</li></ol><p style="margin:0;padding:0.5em 0;font-size:1em;color:#26332b">A few minutes a day adds up. We will be cheering ${c} on.</p><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation"><tbody><tr><td align="center" style="padding:12px 0"><a href="${u}" target="_blank" style="line-height:100%;text-decoration:none;display:inline-block;padding:14px 28px;background-color:#E6B422;color:#0B3D20;border-radius:10px;font-weight:700;font-size:14px;text-align:center">Start learning</a></td></tr></tbody></table><p style="margin:0;padding:0.5em 0;font-size:1em;color:#26332b">Asante sana, and happy learning!<br/><strong>The Jifuno Team</strong></p></td></tr></tbody></table><table align="center" width="100%" border="0" cellPadding="0" cellSpacing="0" role="presentation" style="font-size:0.8em"><tbody><tr><td style="padding:24px 28px"><hr style="width:100%;border:none;border-top:2px solid #eaeaea"/><p style="margin:0;padding:8px 0;font-size:12px;color:#6b7280;text-align:center">Jifuno Learning Technologies<br/>\u00a9 2026 Jifuno. All rights reserved.</p></td></tr></tbody></table></td></tr></tbody></table></td></tr></tbody></table></body></html>`;
}

function buildText(parent: string, child: string, startUrl: string): string {
  return `KARIBU TO JIFUNO\n\nLearn the Kenyan CBC curriculum through games.\n\nHello ${parent},\n\nThank you for joining Jifuno. We built it so that revision feels like play, and so that ${child} can enjoy learning every day across Kenyan CBC.\n\nHERE IS HOW TO GET STARTED\n\n1. Open Jifuno and pick a subject to begin.\n2. Play through a short lesson and answer the questions.\n3. Come back each day to keep learning and build progress.\n\nA few minutes a day adds up. We will be cheering ${child} on.\n\nStart learning: ${startUrl}\n\nAsante sana, and happy learning!\nThe Jifuno Team\n\nJifuno Learning Technologies\n\u00a9 2026 Jifuno. All rights reserved.`;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  let userId: string | undefined;
  try {
    ({ user_id: userId } = await req.json());
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (!userId || !/^[0-9a-f-]{36}$/i.test(userId)) return json({ error: "invalid_user_id" }, 400);

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return json({ error: "RESEND_API_KEY not set" }, 500);

  let startLearningUrl: string;
  try {
    startLearningUrl = buildAppUrl("/learn", { source: "welcome_email" });
  } catch (err: any) {
    return json({ error: err?.message || "APP_URL_NOT_CONFIGURED" }, 500);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { data, error } = await supabase.auth.admin.getUserById(userId);
  const user = data?.user;
  if (error || !user?.email) return json({ skipped: "user_not_found_or_no_email" });
  if (user.is_anonymous || user.email.toLowerCase().endsWith("@jifuno.ke")) {
    return json({ skipped: "not_a_real_email" });
  }

  const claim = await supabase.from("welcome_emails").insert({ user_id: userId });
  if (claim.error) {
    if (claim.error.code === "23505") return json({ skipped: "already_sent" });
    return json({ error: "claim_failed" }, 500);
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName = [meta.full_name, meta.name, meta.display_name].find(
    (v) => typeof v === "string" && v.trim().length > 0,
  ) as string | undefined;
  const parentName = rawName ? rawName.trim().split(/\s+/)[0] : "there";
  const childName = "your learner";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: [user.email],
      subject: SUBJECT,
      html: buildHtml(parentName, childName, startLearningUrl),
      text: buildText(parentName, childName, startLearningUrl),
      tags: [{ name: "type", value: "welcome" }],
    }),
  });

  if (!res.ok) {
    await supabase.from("welcome_emails").delete().eq("user_id", userId);
    return json({ error: "resend_failed", status: res.status }, 502);
  }

  const sent = await res.json();
  await supabase.from("welcome_emails").update({ resend_id: sent.id }).eq("user_id", userId);
  return json({ sent: true });
});
