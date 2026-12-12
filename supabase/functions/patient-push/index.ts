import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const PORTAL_URL = "https://ckwhjyzomppsdplnkdeq.supabase.co";
const PORTAL_PUBLISHABLE = "sb_publishable_FmJK_HkQxhoQ04dIzI1mCg_eupXeR48";
const ROOT_URL = "https://tufzlxfrtdhestbemcly.supabase.co";
const ROOT_PUBLISHABLE = "sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87";
const ROOT_ORIGIN = "https://bslenamhung.github.io";
const PORTAL_ORIGIN = "https://bslenamhung.github.io";
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": [ROOT_ORIGIN, PORTAL_ORIGIN].includes(origin) ? origin : ROOT_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const json = (body: unknown, status = 200, origin = "") =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

const secretMap = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
const serviceKey = secretMap.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!serviceKey) throw new Error("Supabase service key is not available in the Edge Function environment.");
const admin = createClient(PORTAL_URL, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const portalAuth = createClient(PORTAL_URL, PORTAL_PUBLISHABLE, { auth: { persistSession: false, autoRefreshToken: false } });
const rootAuth = createClient(ROOT_URL, ROOT_PUBLISHABLE, { auth: { persistSession: false, autoRefreshToken: false } });

function bearer(req: Request) {
  const value = req.headers.get("authorization") || "";
  return value.toLowerCase().startsWith("bearer ") ? value.slice(7).trim() : "";
}
async function requirePortalPatient(req: Request) {
  const token = bearer(req);
  if (!token) throw new Error("AUTH_REQUIRED");
  const { data, error } = await portalAuth.auth.getUser(token);
  if (error || !data.user) throw new Error("INVALID_SESSION");
  if (data.user.app_metadata?.role !== "patient") throw new Error("PATIENT_ONLY");
  return data.user;
}
async function getVapidKeys() {
  let { data, error } = await admin.rpc("get_or_create_patient_push_vapid_keys");
  if (error) throw error;
  let pair = Array.isArray(data) ? data[0] : data;
  if (!pair?.public_key || !pair?.private_key) {
    const generated = webpush.generateVAPIDKeys();
    const saved = await admin.rpc("get_or_create_patient_push_vapid_keys", {
      p_public_key: generated.publicKey,
      p_private_key: generated.privateKey
    });
    if (saved.error) throw saved.error;
    pair = Array.isArray(saved.data) ? saved.data[0] : saved.data;
  }
  if (!pair?.public_key || !pair?.private_key) throw new Error("VAPID_KEY_SETUP_FAILED");
  return { publicKey: pair.public_key as string, privateKey: pair.private_key as string };
}
function targetUrl(target: string | null) {
  if (target === "postpartum") return "/theo-doi-thai-ky/postpartum.html";
  if (target === "doctorMessage") return "/theo-doi-thai-ky/tro-ly-ai.html";
  return "/theo-doi-thai-ky/index.html";
}
async function dispatchOutbox(outboxId: string) {
  const { data: item, error } = await admin.from("patient_push_outbox")
    .select("id,patient_user_id,payload,sent_at,attempts")
    .eq("id", outboxId).maybeSingle();
  if (error) throw error;
  if (!item) return { skipped: true, reason: "not_found" };
  if (item.sent_at) return { skipped: true, reason: "already_sent" };

  const { data: subscriptions, error: subError } = await admin.from("patient_push_subscriptions")
    .select("id,endpoint,subscription_json")
    .eq("patient_user_id", item.patient_user_id);
  if (subError) throw subError;
  if (!subscriptions?.length) {
    await admin.from("patient_push_outbox").update({ sent_at: new Date().toISOString(), attempts: item.attempts + 1, last_error: "No active push subscription" }).eq("id", outboxId);
    return { sent: 0, reason: "no_subscription" };
  }

  const keys = await getVapidKeys();
  webpush.setVapidDetails("https://bslenamhung.github.io", keys.publicKey, keys.privateKey);
  const { count: unreadCount, error: unreadError } = await admin.from("patient_notifications")
    .select("id", { count: "exact", head: true })
    .eq("patient_user_id", item.patient_user_id).is("read_at", null);
  if (unreadError) throw unreadError;
  const payload = item.payload || {};
  const message = JSON.stringify({
    title: String(payload.title || "Phòng khám BS Lê Nam Hùng"),
    body: String(payload.body || "Bạn có thông báo mới."),
    event_key: String(payload.event_key || outboxId),
    tag: String(payload.event_key || outboxId),
    url: targetUrl(payload.target),
    unread_count: unreadCount || 0
  });
  let sent = 0;
  const expired: string[] = [];
  const failures: string[] = [];
  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(sub.subscription_json, message, { TTL: 3600, urgency: "normal" });
      sent++;
    } catch (error) {
      const status = Number((error as { statusCode?: number })?.statusCode || 0);
      if (status === 404 || status === 410) expired.push(sub.id);
      else failures.push("Push delivery failed with status " + (status || "unknown"));
    }
  }
  if (expired.length) await admin.from("patient_push_subscriptions").delete().in("id", expired);
  await admin.from("patient_push_outbox").update({
    sent_at: new Date().toISOString(),
    attempts: item.attempts + 1,
    last_error: failures.length ? failures.slice(0, 3).join("; ") : null
  }).eq("id", outboxId);
  return { sent, expired: expired.length, failed: failures.length };
}
async function publishWeeklySchedule(req: Request, scheduleUrl: string) {
  const token = bearer(req);
  if (!token) throw new Error("ADMIN_AUTH_REQUIRED");
  const { data: userData, error: authError } = await rootAuth.auth.getUser(token);
  if (authError || !userData.user) throw new Error("INVALID_ADMIN_SESSION");
  const { data: adminRow, error: adminError } = await rootAuth.from("admin_users")
    .select("user_id").eq("user_id", userData.user.id).maybeSingle();
  if (adminError || !adminRow) throw new Error("ADMIN_ONLY");
  const parsed = new URL(scheduleUrl);
  if (parsed.protocol !== "https:") throw new Error("HTTPS_SCHEDULE_URL_REQUIRED");

  const { data: profiles, error } = await admin.from("profiles").select("user_id");
  if (error) throw error;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const rows = (profiles || []).map((p: { user_id: string }) => ({
    patient_user_id: p.user_id,
    event_key: "weekly-schedule:" + scheduleUrl,
    notification_type: "weekly_schedule",
    title: "Lịch khám tuần này đã được cập nhật",
    body: "Bác sĩ vừa tải lịch khám hàng tuần mới. Vui lòng mở ứng dụng để xem lịch.",
    event_date: today,
    target: "weeklySchedule"
  }));
  for (let i = 0; i < rows.length; i += 100) {
    const { error: insertError } = await admin.from("patient_notifications")
      .upsert(rows.slice(i, i + 100), { onConflict: "patient_user_id,event_key", ignoreDuplicates: true });
    if (insertError) throw insertError;
  }
  return { notified: rows.length };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405, origin);
  try {
    const body = await req.json();
    const action = String(body?.action || "");
    if (action === "public_key") {
      await requirePortalPatient(req);
      const keys = await getVapidKeys();
      return json({ publicKey: keys.publicKey }, 200, origin);
    }
    if (action === "subscribe") {
      const user = await requirePortalPatient(req);
      const subscription = body?.subscription;
      if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return json({ error: "INVALID_SUBSCRIPTION" }, 400, origin);
      }
      const endpoint = new URL(String(subscription.endpoint));
      if (endpoint.protocol !== "https:") return json({ error: "HTTPS_ENDPOINT_REQUIRED" }, 400, origin);
      const { error } = await admin.from("patient_push_subscriptions").upsert({
        patient_user_id: user.id,
        endpoint: endpoint.href,
        p256dh: String(subscription.keys.p256dh),
        auth: String(subscription.keys.auth),
        expiration_time: subscription.expirationTime || null,
        subscription_json: subscription,
        updated_at: new Date().toISOString()
      }, { onConflict: "endpoint" });
      if (error) throw error;
      return json({ subscribed: true }, 200, origin);
    }
    if (action === "unsubscribe") {
      const user = await requirePortalPatient(req);
      const endpoint = String(body?.endpoint || "");
      const { error } = await admin.from("patient_push_subscriptions").delete()
        .eq("patient_user_id", user.id).eq("endpoint", endpoint);
      if (error) throw error;
      return json({ unsubscribed: true }, 200, origin);
    }
    if (action === "weekly_schedule") {
      const scheduleUrl = String(body?.schedule_url || "");
      if (!scheduleUrl) return json({ error: "SCHEDULE_URL_REQUIRED" }, 400, origin);
      const result = await publishWeeklySchedule(req, scheduleUrl);
      return json(result, 200, origin);
    }
    if (action === "dispatch") {
      const outboxId = String(body?.outbox_id || "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(outboxId)) {
        return json({ error: "INVALID_OUTBOX_ID" }, 400, origin);
      }
      const result = await dispatchOutbox(outboxId);
      return json(result, 200, origin);
    }
    return json({ error: "UNKNOWN_ACTION" }, 400, origin);
  } catch (error) {
    const message = String((error as Error)?.message || error);
    const status = ["AUTH_REQUIRED", "INVALID_SESSION", "INVALID_ADMIN_SESSION"].includes(message) ? 401
      : ["PATIENT_ONLY", "ADMIN_ONLY"].includes(message) ? 403 : 500;
    console.error("[patient-push]", message);
    return json({ error: status === 500 ? "PUSH_SERVICE_ERROR" : message }, status, origin);
  }
});
