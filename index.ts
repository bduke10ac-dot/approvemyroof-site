/**
 * Customer free-access code redemption — Supabase Edge Function.
 *
 * Exists because the static host has no server to run the TanStack
 * server function (src/utils/payments.functions.ts
 * redeemCustomerAccessCode). This mirrors that handler's order
 * EXACTLY, and the order is the rule:
 *   1. Verify the signed-in user's JWT (never trust a client userId).
 *   2. Validate FULL contact capture FIRST — incomplete contact means
 *      the code is not even checked.
 *   3. Rate-limit check (durable: public.rate_limit_events, 5 failed
 *      attempts/hour keyed on user + email + phone, subjects hashed).
 *   4. Compare the code against the CUSTOMER_ACCESS_CODE Supabase
 *      secret. The code value lives ONLY in that secret: never in
 *      this file, the repo, client code, UI copy, or logs. The owner
 *      chose the code; do not change it here or invent a new one —
 *      rotation, if the owner ever approves one, is a secret update.
 *   5. Save the lead to public.customer_leads (claim ownership
 *      verified first). If the lead cannot be saved, NOTHING is
 *      granted.
 *   6. Only then grant pro access (same $0 `paid` purchases row,
 *      environment "customer_code", as grantCustomerAccess in
 *      src/lib/cloud/db.server.ts; idempotent on stripe_session_id).
 *
 * No master-admin bypass here (the SSR handler has one; this path is
 * for customers only, which is strictly safer).
 *
 * Deploy (separate approved step, NOT done by writing this file):
 *   supabase secrets set CUSTOMER_ACCESS_CODE=<owner-chosen code>
 *   supabase functions deploy redeem-customer-code
 * Do NOT deploy with --no-verify-jwt. SUPABASE_URL /
 * SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY are auto-injected.
 * Optional no-PII lead email after persistence (failure never undoes
 * the lead or grant): set LEAD_ALERT_TO, LEAD_ALERT_FROM,
 * RESEND_API_KEY, APP_URL — same secret names as lead-alert.
 * Requires migrations: customer_leads (20261210144516),
 * rate_limit_events (20261210152500). UTM columns optional
 * (20261211030000); the lead save retries without them.
 *
 * Generic errors only; no code, contact PII, or upstream error text
 * is returned or logged.
 */

// ---------------------------------------------------------------- CORS
// Browser callers only from the production apex and the static
// GitHub Pages host. CORS is not authentication (the JWT is), but a
// tight allowlist keeps other sites from driving this endpoint from
// a visitor's browser. Preview hosts are deliberately excluded;
// add an origin here only as an explicit, reviewed change.
const ALLOWED_ORIGINS = new Set([
  "https://approvemyroof.com",
  "https://www.approvemyroof.com",
  "https://bduke10ac-dot.github.io",
]);

function corsHeaders(req: Request): Record<string, string> | null {
  const origin = req.headers.get("origin");
  if (!origin) return {}; // non-browser caller; JWT still required
  if (!ALLOWED_ORIGINS.has(origin)) return null;
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

const env = (name: string) => Deno.env.get(name) ?? "";

function json(
  cors: Record<string, string>,
  body: unknown,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

const fail = (
  cors: Record<string, string>,
  error: string,
  status: number,
  fieldErrors?: Record<string, string>,
) => json(cors, { ok: false, error, ...(fieldErrors ? { fieldErrors } : {}) }, status);

// ------------------------------------------------------------- REST I/O
// Service-role PostgREST, same raw-fetch pattern as lead-alert.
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

// ------------------------------------------------- contact validation
// Mirrors src/lib/customer-leads.ts validateCustomerContact and
// src/lib/utm.ts sanitizeUtm exactly. Duplicated because an Edge
// Function cannot import the app bundle; keep the two in sync —
// weakening this copy breaks the contact-first rule.
const CLAIM_TYPES = [
  "Roof / storm damage",
  "Water damage",
  "Fire damage",
  "Wind / hurricane damage",
  "Hail damage",
  "Theft / vandalism",
  "Other property damage",
] as const;

interface Contact {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  claimType: string;
  utm: Record<string, string>;
}

const clean = (v: unknown, max: number): string =>
  (typeof v === "string" ? v : "").trim().replace(/\s+/g, " ").slice(0, max);

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1")
    ? digits.slice(1)
    : digits;
  if (ten.length !== 10) return null;
  return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
}

function sanitizeUtm(input: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ]) {
    const raw = input[key];
    if (typeof raw !== "string") continue;
    const v = raw.trim();
    // PII-shaped values never become attribution (mirrors utm.ts).
    const digits = v.replace(/\D/g, "");
    if (
      /@/.test(v) || /^\d{5}(-\d{4})?$/.test(v) ||
      (digits.length >= 7 && digits.length / Math.max(v.length, 1) > 0.5) ||
      /\d{7,}/.test(v)
    ) continue;
    const slug = v
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/\./g, "-")
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^[-._]+|[-._]+$/g, "")
      .slice(0, 80)
      .replace(/[-._]+$/, "");
    if (slug) out[key] = slug;
  }
  return out;
}

function validateContact(
  input: unknown,
): { ok: true; contact: Contact } | { ok: false; errors: Record<string, string> } {
  const d = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const errors: Record<string, string> = {};

  const fullName = clean(d.fullName, 120);
  const nameWords = fullName.split(" ").filter((w) =>
    /^[A-Za-z][A-Za-z'.-]*$/.test(w)
  );
  if (
    fullName.length < 5 || nameWords.length < 2 ||
    /^(test|fake|asdf|qwerty|john doe|jane doe|jane smith|first last|no name)\b/i
      .test(fullName)
  ) errors.fullName = "Enter your full name.";

  const phoneRaw = typeof d.phone === "string" ? d.phone : "";
  const phone = normalizePhone(phoneRaw);
  const pd = phoneRaw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (
    !phone || /^[01]/.test(pd) || pd[3] === "0" || pd[3] === "1" ||
    /^55501\d\d$/.test(pd.slice(3)) || /^(\d)\1{9}$/.test(pd) ||
    pd === "1234567890" || pd === "0123456789"
  ) errors.phone = "Enter a valid 10-digit phone number.";

  const email = clean(d.email, 320).toLowerCase();
  if (
    !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email) ||
    /@(example|test|fake|mailinator|tempmail|10minutemail|guerrillamail|yopmail)\./
      .test(email) ||
    /^(test|fake|asdf|noreply|no-reply)@/.test(email)
  ) errors.email = "Enter a valid email address.";

  const address = clean(d.address, 200);
  if (
    address.length < 8 || !/\d/.test(address) || !/[A-Za-z]{3,}/.test(address) ||
    /^(test|fake|asdf|123 main|123 fake|000)\b/i.test(address)
  ) errors.address = "Enter the property street address.";

  const city = clean(d.city, 100);
  if (city.length < 2 || !/^[A-Za-z][A-Za-z .'-]*$/.test(city)) {
    errors.city = "Enter the city.";
  }

  const state = clean(d.state, 2).toUpperCase();
  const US_STATES =
    "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY";
  if (!US_STATES.split(" ").includes(state)) {
    errors.state = "Enter the 2-letter state (e.g. TN).";
  }

  const postalCode = clean(d.postalCode, 10);
  if (!/^\d{5}(-\d{4})?$/.test(postalCode)) {
    errors.postalCode = "Enter a valid ZIP code.";
  }

  const claimType = clean(d.claimType, 60);
  if (!(CLAIM_TYPES as readonly string[]).includes(claimType)) {
    errors.claimType = "Choose your claim type.";
  }

  if (d.consentFollowUp !== true) {
    errors.consentFollowUp =
      "Please agree to be contacted about your claim so we can follow up.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    contact: {
      fullName,
      phone: phone as string,
      email,
      address,
      city,
      state,
      postalCode,
      claimType,
      utm: sanitizeUtm(d),
    },
  };
}

// ------------------------------------------------------------ code check
/** Case/space/hyphen-insensitive so customers can type it however. */
const normalizeCode = (raw: string): string =>
  raw.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Constant-time-ish compare; lengths differ => still walk the longer. */
function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function configuredCodes(): string[] {
  // Secret only. Comma-separated so an owner-approved future rotation
  // code can overlap; the current owner-chosen code is set as the
  // secret value by the operator, never written in this repo.
  return env("CUSTOMER_ACCESS_CODE")
    .split(",")
    .map(normalizeCode)
    .filter((c) => c.length > 0);
}

// ------------------------------------------------------------- throttle
// Durable version of the SSR in-memory throttle: 5 failures/hour per
// user, per email, per phone. Subjects are SHA-256 hashes so the
// rate-limit table stores no contact PII. Fail CLOSED if the
// throttle cannot be read — an unthrottled guessable code is worse
// than a temporarily unavailable redemption.
const MAX_FAILURES = 5;
const BUCKET = "customer_code_failure";

async function subjectHash(key: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function rateLimited(subjects: string[]): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const res = await rest(
    `rate_limit_events?bucket=eq.${BUCKET}` +
      `&subject=in.(${subjects.join(",")})` +
      `&created_at=gte.${encodeURIComponent(since)}&select=subject`,
  );
  if (!res.ok) throw new Error("rate-limit read failed");
  const rows = (await res.json()) as { subject: string }[];
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.subject, (counts.get(r.subject) ?? 0) + 1);
  return [...counts.values()].some((n) => n >= MAX_FAILURES);
}

async function recordFailures(subjects: string[]): Promise<void> {
  const res = await rest("rate_limit_events", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(subjects.map((subject) => ({ bucket: BUCKET, subject }))),
  });
  if (!res.ok) console.error("[redeem-customer-code] failure record failed");
}

async function clearFailures(subjects: string[]): Promise<void> {
  try {
    await rest(
      `rate_limit_events?bucket=eq.${BUCKET}&subject=in.(${subjects.join(",")})`,
      { method: "DELETE", headers: { Prefer: "return=minimal" } },
    );
  } catch {
    /* best-effort, mirrors SSR clear-after-grant */
  }
}

// -------------------------------------------------------- optional alert
// No-PII email after the lead is saved, only if the lead-alert
// secrets are set. Failure never undoes the lead or the grant.
async function notifyLead(leadId: string, claimType: string): Promise<void> {
  const to = env("LEAD_ALERT_TO");
  const from = env("LEAD_ALERT_FROM");
  const key = env("RESEND_API_KEY");
  if (!to || !from || !key) return;
  const appUrl = env("APP_URL").replace(/\/$/, "");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `customer-lead-${leadId}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "ApproveMyRoof — New customer lead (free-access code)",
      text: [
        `A new customer lead was submitted (claim type: ${claimType}).`,
        `Contact details are in the portal, not this email: ${appUrl}/admin/leads`,
      ].join("\n"),
    }),
  });
  if (!res.ok) console.error("[redeem-customer-code] lead email failed; lead retained");
}

// ----------------------------------------------------------------- main
Deno.serve(async (req) => {
  const cors = corsHeaders(req);
  if (cors === null) {
    return json({}, { ok: false, error: "Forbidden." }, 403);
  }
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") {
    return fail(cors, "Method not allowed.", 405);
  }
  if (!env("SUPABASE_URL") || !env("SUPABASE_SERVICE_ROLE_KEY")) {
    return fail(cors, "Customer codes are not enabled yet.", 503);
  }

  try {
    // ---- 1) Verify the user JWT. The user id comes from GoTrue,
    // never from the request body.
    const auth = req.headers.get("authorization") ?? "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!token || token.split(".").length !== 3) {
      return fail(cors, "Please sign in and try again.", 401);
    }
    const userRes = await fetch(`${env("SUPABASE_URL")}/auth/v1/user`, {
      headers: {
        apikey: env("SUPABASE_ANON_KEY") || env("SUPABASE_SERVICE_ROLE_KEY"),
        Authorization: `Bearer ${token}`,
      },
    });
    if (!userRes.ok) return fail(cors, "Please sign in and try again.", 401);
    const user = (await userRes.json()) as { id?: string };
    const userId = user.id ?? "";
    if (!/^[0-9a-fA-F-]{36}$/.test(userId)) {
      return fail(cors, "Please sign in and try again.", 401);
    }

    // Body, size-capped before parsing.
    const raw = await req.text();
    if (raw.length > 16_384) return fail(cors, "Invalid request.", 400);
    let data: { claimId?: unknown; code?: unknown; contact?: unknown };
    try {
      data = JSON.parse(raw);
    } catch {
      return fail(cors, "Invalid request.", 400);
    }
    const claimId = typeof data.claimId === "string" ? data.claimId : "";
    if (!/^[0-9a-fA-F-]{36}$/.test(claimId)) {
      return fail(cors, "Invalid request.", 400);
    }
    if (typeof data.code !== "string" || data.code.length > 80) {
      return fail(cors, "Invalid request.", 400);
    }

    // ---- 2) Full contact FIRST. Incomplete contact => the code is
    // never checked and nothing is recorded against the throttle.
    const validated = validateContact(data.contact);
    if (!validated.ok) {
      return fail(
        cors,
        "Please complete all contact fields before using your code.",
        400,
        validated.errors,
      );
    }
    const contact = validated.contact;

    const codes = configuredCodes();
    if (codes.length === 0) {
      return fail(cors, "Customer codes are not enabled yet.", 503);
    }

    // ---- 3) Rate limit (user + email + phone, hashed subjects).
    const subjects = await Promise.all([
      subjectHash(`u:${userId}`),
      subjectHash(`e:${contact.email}`),
      subjectHash(`p:${contact.phone.replace(/\D/g, "")}`),
    ]);
    let limited: boolean;
    try {
      limited = await rateLimited(subjects);
    } catch {
      console.error("[redeem-customer-code] rate-limit check failed");
      return fail(cors, "Could not redeem that code right now. Try again.", 503);
    }
    if (limited) {
      return fail(cors, "Too many tries. Wait a bit and try again.", 429);
    }

    // ---- 4) Code, against the secret only.
    const candidate = normalizeCode(data.code);
    let codeOk = false;
    for (const code of codes) {
      if (candidate.length <= 64 && safeEqual(candidate, code)) codeOk = true;
    }
    if (!codeOk) {
      await recordFailures(subjects);
      return fail(cors, "That code didn't match. Check it and try again.", 403);
    }

    // Claim must belong to this user (mirrors captureCustomerLead /
    // grantCustomerAccess). Checked after the code, as in the SSR
    // handler, so this reveals nothing to code guessers.
    const claimRes = await rest(
      `claims?id=eq.${claimId}&user_id=eq.${encodeURIComponent(userId)}&select=id`,
    );
    const claims = claimRes.ok ? ((await claimRes.json()) as unknown[]) : [];
    if (claims.length === 0) {
      return fail(cors, "Could not redeem that code right now. Try again.", 400);
    }

    // ---- 5) Save the lead. Failure => no grant.
    const leadRow = {
      user_id: userId,
      claim_id: claimId,
      full_name: contact.fullName,
      phone: contact.phone,
      email: contact.email,
      address: contact.address,
      city: contact.city,
      state: contact.state,
      postal_code: contact.postalCode,
      claim_type: contact.claimType,
      consent_follow_up: true,
      source: "customer_code",
      updated_at: new Date().toISOString(),
    };
    const upsertLead = (row: Record<string, unknown>) =>
      rest("customer_leads?on_conflict=user_id,claim_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify(row),
      });
    let leadRes = await upsertLead({ ...leadRow, ...contact.utm });
    if (!leadRes.ok && Object.keys(contact.utm).length > 0) {
      // utm columns may not exist yet; the lead must still save.
      leadRes = await upsertLead(leadRow);
    }
    if (!leadRes.ok) {
      console.error("[redeem-customer-code] lead save failed");
      return fail(cors, "Could not redeem that code right now. Try again.", 502);
    }
    const leads = (await leadRes.json()) as { id: string }[];
    const leadId = leads[0]?.id;
    if (!leadId) {
      console.error("[redeem-customer-code] lead save returned no row");
      return fail(cors, "Could not redeem that code right now. Try again.", 502);
    }

    // Notify after persistence; email failure never undoes anything.
    try {
      await notifyLead(leadId, contact.claimType);
    } catch {
      console.error("[redeem-customer-code] lead email failed; lead retained");
    }

    // ---- 6) Grant, only after the lead is saved. Same row shape as
    // grantCustomerAccess; idempotent, so a retry after a partial
    // failure re-saves the lead and completes the grant.
    const grantRes = await rest("purchases?on_conflict=stripe_session_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        user_id: userId,
        claim_id: claimId,
        tier: "pro",
        amount_cents: 0,
        currency: "usd",
        status: "paid",
        environment: "customer_code",
        stripe_session_id: `customer_code:${userId}:${claimId}`,
      }),
    });
    if (!grantRes.ok) {
      console.error("[redeem-customer-code] grant failed; lead retained");
      return fail(cors, "Could not redeem that code right now. Try again.", 502);
    }

    await clearFailures(subjects);
    return json(cors, { ok: true, tier: "pro", customerCode: true });
  } catch {
    console.error("[redeem-customer-code] redemption failed");
    return fail(cors, "Could not redeem that code right now. Try again.", 500);
  }
});
