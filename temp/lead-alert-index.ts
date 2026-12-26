// ApproveMyRoof lead-alert drainer v2 (Supabase Edge Function, Deno).
// Dec 25, 2026 late — fixes Brian's 11:37pm screenshot: our review-system
// TEST row (lead_captures fallback, utm_campaign
// "review-pending__heard-adjuster", Town "Review" ZIP 37075) was emailed
// as "A new inspection lead" with no who. It was NOT a real lead.
//
// v2 rules:
//  1. Type is classified FIRST and named plainly in subject + first line:
//     Email opt-in / Inspection lead / Review pending / Customer code.
//     A review is NEVER called an inspection lead.
//  2. Who is included whenever present (name/email/phone/city/ZIP),
//     read from the source row with the service role. Missing fields are
//     named as missing — never silently blank.
//  3. Plain English: heard-adjuster -> "Heard from: insurance adjuster".
//     Raw campaign shown last, labeled, for debugging only.
//  4. Welcome mini-pack email only for true email opt-ins.
//
// Flow unchanged: captures INSERT -> enqueue triggers ->
// lead_alert_outbox -> pg_net webhook POSTs here with
// x-lead-alert-secret -> drain pending, one email per row via Resend.
// Secrets (values never in code): RESEND_API_KEY,
// LEAD_ALERT_SHARED_SECRET, LEAD_ALERT_TO, optional LEAD_ALERT_FROM.
// Deploy: paste over existing `lead-alert`, JWT verification OFF
// (shared-secret header is the auth). Run reviews-alert.sql first so
// reviews enqueue as kind='review'.

type OutboxRow = {
  id: string;
  kind: string; // lead_capture | email_capture | review | customer_code
  lead_id: string;
  source: string | null;
  city: string | null;
  zip: string | null;
  utm_campaign: string | null;
  created_at: string;
  attempts: number;
};

type AlertType = "email_opt_in" | "inspection_lead" | "review" | "customer_code";

const env = (name: string) => Deno.env.get(name) ?? "";
const json = (body: unknown, status = 200) => Response.json(body, { status });

function missing(): string[] {
  return [
    ...(!env("RESEND_API_KEY") ? ["RESEND_API_KEY"] : []),
    ...(!env("LEAD_ALERT_SHARED_SECRET") ? ["LEAD_ALERT_SHARED_SECRET"] : []),
    ...(!env("LEAD_ALERT_TO") ? ["LEAD_ALERT_TO"] : []),
  ];
}

async function rest(path: string, init: RequestInit = {}): Promise<Response> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  return fetch(`${env("SUPABASE_URL")}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

async function patchRow(id: string, patch: Record<string, unknown>, extra = "") {
  return rest(`lead_alert_outbox?id=eq.${id}${extra}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch),
  });
}

// ---------------------------------------------------------- classification
function classify(row: OutboxRow, detail: Record<string, unknown>): AlertType {
  const campaign = String(row.utm_campaign ?? detail.utm_campaign ?? "");
  const source = String(row.source ?? detail.source ?? "");
  const note = String(detail.note ?? "");
  if (
    row.kind === "review" ||
    campaign.startsWith("review-pending") ||
    /review pending/i.test(note)
  ) return "review";
  if (
    row.kind === "customer_code" ||
    source === "customer_code" ||
    campaign.startsWith("customer-code")
  ) return "customer_code";
  if (row.kind === "email_capture") return "email_opt_in";
  return "inspection_lead";
}

const TYPE_LABEL: Record<AlertType, string> = {
  email_opt_in: "Email opt-in",
  inspection_lead: "Inspection lead",
  review: "Review pending",
  customer_code: "Customer code",
};

const TYPE_LINE: Record<AlertType, string> = {
  email_opt_in: "Someone just signed up for the free mini-pack on ApproveMyRoof.com.",
  inspection_lead: "A homeowner just asked for a roof inspection on ApproveMyRoof.com.",
  review: "Someone just left a review on ApproveMyRoof.com. It is waiting for your approval before it shows publicly. This is NOT an inspection lead.",
  customer_code: "A customer just used their free-access code on ApproveMyRoof.com.",
};

// --------------------------------------------------------------- heard-from
const HEARD_LABEL: Record<string, string> = {
  adjuster: "insurance adjuster",
  agent: "insurance agent",
  "friend-family": "friend or family",
  friend: "friend or family",
  family: "friend or family",
  facebook: "Facebook",
  instagram: "Instagram",
  google: "Google search",
  roofer: "a roofer/contractor",
  contractor: "a roofer/contractor",
  other: "other",
};

function heardFrom(row: OutboxRow, detail: Record<string, unknown>): string | null {
  const direct = String(detail.heard_from ?? "").trim();
  if (direct) return HEARD_LABEL[direct] ?? direct;
  const campaign = String(row.utm_campaign ?? detail.utm_campaign ?? "");
  const m = campaign.match(/__heard-([a-z-]+)/);
  if (m) return HEARD_LABEL[m[1]] ?? m[1];
  if (String(row.source ?? "").includes("adjuster")) return "insurance adjuster";
  return null;
}

// ------------------------------------------------------------------- detail
async function fetchDetail(row: OutboxRow): Promise<Record<string, unknown>> {
  const table = row.kind === "review"
    ? "reviews"
    : row.kind === "customer_code"
    ? "customer_leads"
    : row.kind === "email_capture"
    ? "email_captures"
    : "lead_captures";
  try {
    const r = await rest(`${table}?id=eq.${row.lead_id}&select=*`);
    if (!r.ok) return {};
    const rows = (await r.json()) as Record<string, unknown>[];
    return rows[0] ?? {};
  } catch {
    return {};
  }
}

function ctTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit", second: "2-digit",
      timeZoneName: "short",
    }).format(new Date(iso)) + " (Central)";
  } catch {
    return iso;
  }
}

function buildAlert(row: OutboxRow, detail: Record<string, unknown>) {
  const type = classify(row, detail);
  const label = TYPE_LABEL[type];
  const s = (v: unknown) => {
    const t = String(v ?? "").trim();
    return t && t !== "null" ? t : null;
  };
  const name = s(detail.full_name) ?? s(detail.name);
  const email = s(detail.email);
  const phone = s(detail.phone);
  const city = s(detail.city) ?? s(row.city);
  const zip = s(detail.postal_code) ?? s(detail.zip) ?? s(row.zip);
  const heard = heardFrom(row, detail);
  const source = s(row.source) ?? s(detail.source);

  const who: string[] = [];
  const missingFields: string[] = [];
  const add = (fieldLabel: string, value: string | null) => {
    if (value) who.push(`${fieldLabel}: ${value}`);
    else missingFields.push(fieldLabel.toLowerCase());
  };
  // Reviews/opt-ins may legitimately omit some fields — still name gaps.
  add("Name", name);
  add("Email", email);
  if (type === "inspection_lead" || type === "customer_code") add("Phone", phone);
  else if (phone) who.push(`Phone: ${phone}`);
  add("City", city);
  add("ZIP", zip);
  if (heard) who.push(`Heard from: ${heard}`);
  else missingFields.push("how they heard about us");
  if (s(detail.heard_other)) who.push(`Heard from (their words): ${s(detail.heard_other)}`);
  if (type === "review") {
    if (detail.rating) who.push(`Stars: ${detail.rating} of 5`);
    if (s(detail.helped)) who.push(`How it helped: ${s(detail.helped)}`);
    if (s(detail.ease)) who.push(`How easy: ${s(detail.ease)}`);
    who.push(`OK to publish: ${detail.publish_ok ? "yes" : "no"}`);
  }
  if (s(detail.claim_type)) who.push(`Claim type: ${s(detail.claim_type)}`);
  if (s(detail.note) && type === "inspection_lead") who.push(`Note: ${s(detail.note)}`);

  const subjectWho = name ?? email ?? (city && zip ? `${city} ${zip}` : city ?? zip);
  const subject = `ApproveMyRoof — ${label}${subjectWho ? `: ${subjectWho}` : ""}`;

  const lines = [
    TYPE_LINE[type],
    "",
    ...who,
  ];
  if (missingFields.length) {
    lines.push(`Not provided: ${missingFields.join(", ")}.`);
  }
  lines.push(
    "",
    `Submitted: ${ctTime(row.created_at)}`,
  );
  if (source) lines.push(`Came in through: ${source}`);
  if (row.utm_campaign) lines.push(`(Tracking tag: ${row.utm_campaign})`);
  if (type === "inspection_lead") lines.push("Reply fast — speed wins the job.");
  if (type === "review") lines.push("Approve or reject it before it can show on the site.");

  return { type, subject, text: lines.join("\n"), email };
}

async function sendAlert(row: OutboxRow): Promise<{ ok: boolean; type: AlertType; email: string | null }> {
  const detail = await fetchDetail(row);
  const alert = buildAlert(row, detail);
  const from = env("LEAD_ALERT_FROM") ||
    "ApproveMyRoof Alerts <alerts@approvemyroof.com>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `lead-alert-${row.id}`,
    },
    body: JSON.stringify({
      from,
      to: [env("LEAD_ALERT_TO")],
      subject: alert.subject,
      text: alert.text,
    }),
  });
  return { ok: res.ok, type: alert.type, email: alert.email };
}

async function sendWelcome(to: string, row: OutboxRow): Promise<void> {
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env("RESEND_API_KEY")}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `welcome-${row.id}`,
      },
      body: JSON.stringify({
        from: "ApproveMyRoof <alerts@approvemyroof.com>",
        to: [to],
        subject: "Your ApproveMyRoof mini-pack is ready",
        text: [
          "You are in. Here is your free mini-pack:",
          "https://approvemyroof.com/mini-pack/Storm-Damage-First-48-Hours-Free-Mini-Pack.pdf",
          "",
          "Start with the 15-minute photo walk — from the ground, no ladder.",
          "Photos first, notes second, paperwork last.",
          "",
          "Educational material only — not legal or insurance advice, and no",
          "claim outcome is guaranteed. Your policy language controls your claim.",
          "Questions: https://approvemyroof.com/support/",
        ].join("\n"),
      }),
    });
  } catch { /* welcome failure never blocks the Brian alert */ }
}

Deno.serve(async (req) => {
  const miss = missing();
  if (req.method === "GET") {
    return json({
      ok: true,
      service: "lead-alert",
      version: 2,
      configured: miss.length === 0,
      missing: miss,
    });
  }
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  if (miss.length > 0) {
    return json({ disabled: true, reason: `missing secrets: ${miss.join(", ")}` });
  }
  if (req.headers.get("x-lead-alert-secret") !== env("LEAD_ALERT_SHARED_SECRET")) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  const pendingRes = await rest(
    "lead_alert_outbox?sent_at=is.null&order=created_at.asc&limit=50",
  );
  if (!pendingRes.ok) return json({ ok: false, error: "outbox read failed" }, 502);
  const pending = (await pendingRes.json()) as OutboxRow[];

  let sent = 0;
  let failed = 0;
  for (const row of pending) {
    const claim = await patchRow(
      row.id,
      { attempts: row.attempts + 1 },
      `&sent_at=is.null&attempts=eq.${row.attempts}`,
    );
    const claimed = claim.ok ? ((await claim.json()) as unknown[]) : [];
    if (claimed.length === 0) continue;
    try {
      const result = await sendAlert(row);
      if (result.ok) {
        if (result.type === "email_opt_in" && result.email) {
          await sendWelcome(result.email, row);
        }
        await patchRow(row.id, { sent_at: new Date().toISOString(), last_error: null });
        sent++;
      } else {
        await patchRow(row.id, { last_error: "email provider rejected alert" });
        failed++;
      }
    } catch {
      await patchRow(row.id, { last_error: "alert send threw" });
      failed++;
    }
  }
  return json({ ok: true, pending: pending.length, sent, failed });
});
