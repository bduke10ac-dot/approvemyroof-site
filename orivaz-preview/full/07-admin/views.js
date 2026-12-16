/* Orivaz Lovable-fidelity wave C — cluster 07-admin.
   Owned code. No Lovable, no Supabase, no network, no real data.
   Faithful port of the 5 section-7 admin pages from
   ~/workspace/goals/orivaz/codebase/src/pages/{AdminDashboard,AdminBuilders,
   AdminFraudReview,AdminPartners,RevenueIntelligence}.tsx
   plus ProtectedRoute.tsx, useAuth.tsx role logic, featureFlags.ts pilot logic.
   Renderers return HTML strings; all state/actions are pure/store functions
   so the shell (cluster 10) can mount them and tests can run in Node. */
"use strict";

/* ---------- roles & gating (useAuth.tsx + ProtectedRoute.tsx) ---------- */
const ROLES = ["homeowner", "realtor", "contractor", "builder", "partner", "admin"];
/* Deterministic priority — highest privilege wins. */
const ROLE_PRIORITY = ["admin", "builder", "partner", "contractor", "realtor", "homeowner"];
const validRoles = (roles) => (roles || []).filter((r) => ROLE_PRIORITY.includes(r));
const hasRole = (roles, role) => validRoles(roles).includes(role);
const primaryRole = (roles) => ROLE_PRIORITY.find((r) => validRoles(roles).includes(r)) ?? null;
/* DashboardRouter (App.tsx): admin -> /admin, etc.; no role -> notice. */
const dashboardRouteFor = (roles) => {
  switch (primaryRole(roles)) {
    case "admin": return "/admin";
    case "builder": return "/builder";
    case "partner": return "/partner";
    case "contractor": return "/contractor";
    case "realtor": return "/realtor";
    case "homeowner": return "/dashboard";
    default: return null; // "Your account has no role yet. Contact an Orivaz administrator to be assigned."
  }
};
/* Exact ProtectedRoute order: loading -> no user -> unverified email -> role.
   Admin bypasses any requireRole. requireVerifiedEmail defaults true. */
function guardRoute({ user = null, loading = false, emailVerified = false, roles = [],
                      requireRole = null, requireVerifiedEmail = true } = {}) {
  if (loading) return { allow: false, redirect: null, reason: "loading", label: "Loading…" };
  if (!user) return { allow: false, redirect: "/auth", reason: "no-user" };
  if (requireVerifiedEmail && !emailVerified)
    return { allow: false, redirect: "/auth?verify=1", reason: "unverified-email" };
  if (requireRole && !hasRole(roles, requireRole) && !hasRole(roles, "admin"))
    return { allow: false, redirect: "/unauthorized", reason: "missing-role", requireRole };
  return { allow: true, redirect: null, reason: "ok" };
}
const guardAdmin = (auth) => guardRoute({ ...auth, requireRole: "admin" });

/* ---------- pilot mode (featureFlags.ts) ----------
   PILOT_MODE on unless VITE_PILOT_MODE is exactly "false" (unset = off in
   source default `?? "false"`). Admin routes survive pilot: /admin prefix,
   /admin/partners and /dashboard/revenue-intelligence are allowlisted. */
const PILOT_ROUTE_ALLOWLIST = new Set([
  "/", "/auth", "/dashboard", "/search", "/builder", "/builder/portal",
  "/admin", "/builders", "/property", "/claim", "/privacy-controls",
  "/dashboard/revenue-intelligence", "/admin/partners", "/partner",
  "/partner/offers/new", "/offers", "/privacy", "/terms", "/disclaimer",
  "/forgot-password", "/reset-password", "/unauthorized",
]);
function isPilotAllowedRoute(pathname, pilotMode = false) {
  if (!pilotMode) return true;
  if (PILOT_ROUTE_ALLOWLIST.has(pathname)) return true;
  if (pathname.startsWith("/property/")) {
    const suffixes = ["", "/vault", "/warranties", "/reminders", "/maintenance", "/health-score", "/opportunities"];
    return suffixes.some((s) => new RegExp(`^/property/[^/]+${s.replace(/\//g, "\\/")}/?$`).test(pathname));
  }
  if (pathname.startsWith("/builder/portal")) return true;
  if (pathname.startsWith("/admin")) return true;
  if (pathname.startsWith("/partner")) return true;
  if (pathname.startsWith("/partners/claim")) return true;
  if (pathname.startsWith("/claim/")) return true;
  return false;
}

/* ---------- routes (App.tsx, all requireRole="admin") ---------- */
const ROUTES = [
  { page: "AdminDashboard", path: "/admin", requireRole: "admin", sourceLoc: 98 },
  { page: "AdminBuilders", path: "/admin/builders", requireRole: "admin", sourceLoc: 227 },
  { page: "AdminFraudReview", path: "/admin/fraud", requireRole: "admin", sourceLoc: 226 },
  { page: "AdminPartners", path: "/admin/partners", requireRole: "admin", sourceLoc: 205 },
  { page: "RevenueIntelligence", path: "/dashboard/revenue-intelligence", requireRole: "admin", sourceLoc: 163 },
];
/* Supabase tables each page touched in source (for backend cluster 08;
   nothing here calls them). */
const SOURCE_TABLES = {
  AdminDashboard: ["property_records", "properties"],
  AdminBuilders: ["builder_companies"],
  AdminFraudReview: ["fraud_flags", "professional_badge_history", "professionals"],
  AdminPartners: ["partner_invites", "partner_accounts", "partner_subscriptions"],
  RevenueIntelligence: ["properties", "property_intelligence", "property_health_scores",
                        "property_data_consent", "property_opportunities"],
};

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmtDay = (iso) => { if (!iso) return "—"; const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };               // "MMM d"
const fmtDayYear = (iso) => { if (!iso) return "—"; const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; }; // "MMM d, yyyy"
const slugify = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const splitCsv = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
/* AdminPartners randomToken: 24 random bytes -> 48 hex chars.
   rng injectable for tests; defaults to crypto.getRandomValues. */
function randomToken(rng) {
  const a = new Uint8Array(24);
  if (rng) rng(a); else globalThis.crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}
const claimUrl = (origin, token) => `${origin}/partners/claim/${token}`;

/* ---------- sample data (fictional, labelled) ---------- */
const SAMPLE = {
  records: [
    { id: "rec-1", title: "Roof replacement — architectural shingles", category: "roofing", verified: false,
      created_at: "2026-12-10T00:00:00Z", property_id: "prop-1",
      properties: { address_line: "12 Sample Creek Ln", city: "Sampletown", state: "TN" } },
    { id: "rec-2", title: "HVAC annual service", category: "hvac", verified: false,
      created_at: "2026-12-12T00:00:00Z", property_id: "prop-2",
      properties: { address_line: "48 Demo Ridge Rd", city: "Example City", state: "TN" } },
    { id: "rec-3", title: "Water heater install", category: "plumbing", verified: true,
      created_at: "2026-11-20T00:00:00Z", verified_at: "2026-12-01T00:00:00Z", property_id: "prop-1",
      properties: { address_line: "12 Sample Creek Ln", city: "Sampletown", state: "TN" } },
  ],
  builders: [
    { id: "b-1", name: "Sample Creek Homes", slug: "sample-creek-homes", is_founding_builder: true,
      founding_builder_number: 1, certification_level: "elite", public_profile_enabled: true,
      brand_primary_color: "#1f4e2e", brand_secondary_color: "#c9a55a", city: "Sampletown", state: "TN",
      badges: ["Founding Builder #001", "Orivaz Verified Builder"] },
    { id: "b-2", name: "Demo Ridge Builders", slug: "demo-ridge-builders", is_founding_builder: false,
      founding_builder_number: null, certification_level: "certified", public_profile_enabled: false,
      badges: [] },
  ],
  fraudFlags: [
    { id: "f-1", flag_type: "license_mismatch", severity: "high", resolved: false,
      detail: "Sample: license number on file does not match state board record.",
      detected_at: "2026-12-08T00:00:00Z",
      professionals: { professional_name: "Sam Sample", company_name: "Sample Roofing Co",
                       verification_badge: "yellow", license_number: "SAMPLE-000" } },
    { id: "f-2", flag_type: "duplicate_permit", severity: "low", resolved: true,
      detail: "Sample: same permit attached to two properties.",
      detected_at: "2026-11-15T00:00:00Z", resolved_at: "2026-11-20T00:00:00Z",
      resolved_note: "Reviewed by admin",
      professionals: { professional_name: "Dee Demo", company_name: null,
                       verification_badge: "green", license_number: null } },
  ],
  badgeHistory: [
    { id: "h-1", changed_at: "2026-12-09T15:30:00Z", previous_badge: "green", new_badge: "yellow",
      reason: "Sample: open fraud flag", professionals: { professional_name: "Sam Sample", company_name: "Sample Roofing Co" } },
  ],
  partners: [
    { id: "p-1", user_id: "u-1", company_name: "Sample Roofing Co", contact_email: "hello@sample.example",
      status: "pending", categories: ["roof"], service_zips: ["37075"], rejection_reason: null },
    { id: "p-2", user_id: "u-2", company_name: "Demo HVAC LLC", contact_email: "hi@demo.example",
      status: "approved", categories: ["hvac"], service_zips: [], rejection_reason: null },
    { id: "p-3", user_id: "u-3", company_name: "Rejected Sample Co", contact_email: "no@sample.example",
      status: "rejected", categories: [], service_zips: [], rejection_reason: "Sample reason" },
  ],
  invites: [
    { id: "i-1", token: "sampletoken000000000000000000000000000000000000", invitee_email: "partner@example.com",
      status: "pending", expires_at: "2026-12-29T00:00:00Z", company_name: "Sample Partner Co" },
  ],
  revenue: {
    totalProperties: 128, withIntel: 96,
    scores: [ { property_id: "prop-1", overall_score: 80 }, { property_id: "prop-2", overall_score: 60 },
              { property_id: "prop-1", overall_score: 90 } ],
    consents: [
      { property_id: "prop-1", allow_anonymized_data: true, allow_partner_outreach: true, allow_offer_matching: false },
      { property_id: "prop-2", allow_anonymized_data: true, allow_partner_outreach: false, allow_offer_matching: false },
    ],
    opportunities: [
      { system: "roof", urgency: "high" }, { system: "hvac", urgency: "medium" },
      { system: "roof", urgency: "low" }, { system: "water_heater", urgency: "high" },
    ],
  },
};

/* ---------- store: every source mutation, locally ---------- */
function createAdminStore(seed = SAMPLE, opts = {}) {
  const now = opts.now || (() => new Date().toISOString());
  const state = JSON.parse(JSON.stringify(seed));
  const log = [];
  return {
    state, log,
    /* AdminDashboard.setVerify: verified_by/at set or nulled. Pending limit 50
       newest first, verified limit 20 by verified_at desc (source queries). */
    pendingRecords: () => state.records.filter((r) => !r.verified)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50),
    verifiedRecords: () => state.records.filter((r) => r.verified)
      .sort((a, b) => String(b.verified_at || "").localeCompare(String(a.verified_at || ""))).slice(0, 20),
    setVerify(id, val, userId) {
      if (!userId) return { ok: false, error: "no-user" };
      const r = state.records.find((x) => x.id === id);
      if (!r) return { ok: false, error: "not-found" };
      r.verified = val; r.verified_by = val ? userId : null; r.verified_at = val ? now() : null;
      log.push({ action: val ? "verify" : "unverify", id });
      return { ok: true, toast: val ? "Verified" : "Unverified" };
    },
    /* AdminFraudReview resolve/reopen. Default note "Reviewed by admin". */
    openFlags: () => state.fraudFlags.filter((f) => !f.resolved),
    resolvedFlags: () => state.fraudFlags.filter((f) => f.resolved).slice(0, 30),
    resolveFlag(id, note) {
      const f = state.fraudFlags.find((x) => x.id === id);
      if (!f) return { ok: false, error: "not-found" };
      f.resolved = true; f.resolved_at = now(); f.resolved_note = note || "Reviewed by admin";
      log.push({ action: "resolve-flag", id });
      return { ok: true, toast: "Flag resolved",
               note: "Resolving this flag may automatically recompute the professional's verification badge." };
    },
    reopenFlag(id) {
      const f = state.fraudFlags.find((x) => x.id === id);
      if (!f) return { ok: false, error: "not-found" };
      f.resolved = false; f.resolved_at = null; f.resolved_note = null;
      log.push({ action: "reopen-flag", id });
      return { ok: true, toast: "Flag reopened" };
    },
    /* AdminBuilders create/save/badges. Save strips id/created_at/updated_at. */
    createBuilder(name) {
      if (!name) return { ok: false, error: "cancelled" };
      const b = { id: `b-${state.builders.length + 1}`, name, slug: slugify(name), badges: [] };
      state.builders.push(b); log.push({ action: "create-builder", id: b.id });
      return { ok: true, builder: b };
    },
    saveBuilder(builder) {
      const { id, created_at, updated_at, ...payload } = builder;
      const i = state.builders.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, error: "not-found" };
      state.builders[i] = { ...state.builders[i], ...payload };
      log.push({ action: "save-builder", id });
      return { ok: true, toast: "Saved", payload };
    },
    toggleBadge(builder, badge) {
      const cur = builder.badges ?? [];
      builder.badges = cur.includes(badge) ? cur.filter((x) => x !== badge) : [...cur, badge];
      return builder.badges;
    },
    addCustomBadge(builder, label) {
      const v = String(label || "").trim();
      if (!v) return builder.badges ?? [];
      builder.badges = [...(builder.badges ?? []), v];
      return builder.badges;
    },
    /* AdminPartners invite/status. Email send is NOT performed here:
       source invoked edge fn "send-partner-invite"; owned build returns the
       claim URL for copy-link and flags email as not sent (no sends rule). */
    createInvite({ email, company = "", categories = "", zips = "" } = {}, userId, rng) {
      if (!userId || !String(email || "").trim()) return { ok: false, error: "email-required" };
      const invite = {
        id: `i-${state.invites.length + 1}`, token: randomToken(rng),
        invitee_email: email.trim().toLowerCase(), company_name: company.trim() || null,
        categories: splitCsv(categories), service_zips: splitCsv(zips),
        invited_by: userId, status: "pending",
        expires_at: new Date(Date.parse(now()) + 14 * 864e5).toISOString(), // "valid for 14 days"
      };
      state.invites.unshift(invite); log.push({ action: "create-invite", id: invite.id });
      return { ok: true, invite, emailSent: false,
               toast: "Invite created, but email not sent: no-send build — copy the link from the list below." };
    },
    revokeInvite(id) {
      const i = state.invites.find((x) => x.id === id);
      if (!i) return { ok: false, error: "not-found" };
      i.status = "revoked"; log.push({ action: "revoke-invite", id });
      return { ok: true };
    },
    /* Approve seeds a trial subscription in source; returned as intent only. */
    setPartnerStatus(id, status, userId, reason) {
      const p = state.partners.find((x) => x.id === id);
      if (!p) return { ok: false, error: "not-found" };
      p.status = status; p.approved_by = userId ?? null; p.approved_at = now();
      if (status === "rejected") p.rejection_reason = reason ?? null;
      log.push({ action: `partner-${status}`, id });
      return { ok: true, toast: `Partner ${status}`,
               seedTrialSubscription: status === "approved"
                 ? { partner_user_id: p.user_id, status: "trial", plan: "trial" } : null };
    },
    partnerGroups: () => ({
      pending: state.partners.filter((p) => p.status === "pending"),
      approved: state.partners.filter((p) => p.status === "approved"),
      other: state.partners.filter((p) => !["pending", "approved"].includes(p.status)),
    }),
  };
}

/* ---------- RevenueIntelligence stats (exact source math) ----------
   NOTE fidelity quirk: latestByProp is last-row-wins in query order, not
   latest-by-date (source selects no date). Preserved + flagged. */
function computeRevenueStats({ totalProperties = 0, withIntel = 0, scores = [], consents = [], opportunities = [] } = {}) {
  const latestByProp = new Map();
  for (const s of scores) latestByProp.set(s.property_id, s.overall_score);
  const all = [...latestByProp.values()];
  const oppCounts = {}, urgencyCounts = { low: 0, medium: 0, high: 0 };
  for (const o of opportunities) {
    oppCounts[o.system] = (oppCounts[o.system] ?? 0) + 1;
    urgencyCounts[o.urgency] = (urgencyCounts[o.urgency] ?? 0) + 1;
  }
  return {
    totalProperties, withIntel, withScore: latestByProp.size,
    avgScore: all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : null,
    consentedAnon: consents.filter((c) => c.allow_anonymized_data).length,
    consentedOutreach: consents.filter((c) => c.allow_partner_outreach).length,
    consentedOffers: consents.filter((c) => c.allow_offer_matching).length,
    oppCounts, urgencyCounts,
  };
}

/* ---------- renderers (headings/labels/empty-states verbatim) ---------- */
const badge = (text, cls = "") => `<span class="badge ${cls}">${esc(text)}</span>`;
const page = (inner) => `<div class="min-h-screen bg-background"><nav data-shell="Navbar"></nav><div class="container py-10">${inner}</div></div>`;
const denied = (g) => page(`<p class="text-muted-foreground">${g.reason === "loading" ? "Loading…" :
  `Redirect: ${esc(g.redirect)} (${esc(g.reason)})`}</p>`);

function renderAdminDashboard(store, auth) {
  const g = guardAdmin(auth); if (!g.allow) return denied(g);
  const pending = store.pendingRecords(), verified = store.verifiedRecords();
  const row = (r, action) => `<li class="row"><div>
      <a href="/property/${esc(r.property_id)}" class="font-semibold">${esc(r.title)}</a>
      <p class="muted">${esc(r.properties?.address_line)}, ${esc(r.properties?.city)}${action === "verify" ? `, ${esc(r.properties?.state)}` : ""}</p>
      ${action === "verify" ? `<div class="meta">${badge(r.category, "secondary capitalize")} Submitted ${fmtDay(r.created_at)}</div>` : ""}
    </div><button data-action="${action}" data-id="${esc(r.id)}">${action === "verify" ? "🛡 Verify" : "✕ Unverify"}</button></li>`;
  return page(`
    <div class="flex-between"><div><p class="muted">Admin dashboard</p>
      <h1>Verification queue</h1></div>
      <a href="/admin/fraud"><button class="outline">🛡 Fraud review queue</button></a></div>
    <section><h2>Pending (${pending.length})</h2><div class="card">
      ${pending.length === 0 ? `<div class="empty">All caught up 🎉</div>`
        : `<ul class="divide-y">${pending.map((r) => row(r, "verify")).join("")}</ul>`}</div></section>
    <section><h2>Recently verified</h2><div class="card">
      ${verified.length === 0 ? `<div class="empty">No verified records yet.</div>`
        : `<ul class="divide-y">${verified.map((r) => row(r, "unverify")).join("")}</ul>`}</div></section>`);
}

const DEFAULT_BADGES = ["Founding Builder #001", "Orivaz Verified Builder",
  "Digital Home Record Included", "Warranty Packet Included", "Construction Timeline Included"];
const BUILDER_DETAIL_FIELDS = [["Name","name"],["Slug","slug"],["Website","website"],["Tagline","tagline"],
  ["Phone","phone"],["Email","email"],["City","city"],["State","state"]];
const BUILDER_BRAND_FIELDS = [["Primary color","brand_primary_color","color","#1f4e2e"],
  ["Secondary color","brand_secondary_color","color","#c9a55a"],
  ["Schedule a tour URL","schedule_tour_url"],["Available homes URL","available_homes_url"],
  ["Contact URL","contact_url"],["Warranty portal URL","warranty_portal_url"],
  ["Facebook","social_facebook"],["Instagram","social_instagram"],["YouTube","social_youtube"],
  ["LinkedIn","social_linkedin"],["Promo banner text","promo_banner_text"],["Promo banner URL","promo_banner_url"]];
const CERT_LEVELS = ["certified", "plus", "elite"];
const field = (label, name, value, type = "text") =>
  `<label class="field"><span>${esc(label)}</span><input type="${type}" name="${esc(name)}" value="${esc(value ?? "")}"></label>`;

function renderAdminBuilders(store, auth, selectedId) {
  const g = guardAdmin(auth); if (!g.allow) return denied(g);
  const list = [...store.state.builders].sort((a, b) =>
    Number(!!b.is_founding_builder) - Number(!!a.is_founding_builder) || a.name.localeCompare(b.name));
  const sel = list.find((b) => b.id === selectedId) ?? list[0] ?? null;
  const badges = sel ? Array.from(new Set([...DEFAULT_BADGES, ...(sel.badges ?? [])])) : [];
  return page(`
    <div class="flex-between"><div><h1>Admin · Builders</h1>
      <p class="muted">Manage Builder Program partners, badges, and assets.</p></div>
      <button data-action="add-builder">＋ Add builder</button></div>
    <div class="grid-sidebar"><div class="space-y-2">
      ${list.map((b) => `<button class="builder-pick${sel?.id === b.id ? " selected" : ""}" data-id="${esc(b.id)}">
        <span class="flex-between"><span>${esc(b.name)}</span>
        ${b.is_founding_builder ? badge(`★ #${b.founding_builder_number ?? "?"}`) : ""}</span>
        <p class="muted capitalize">${esc(b.certification_level)}</p></button>`).join("")}
      ${!list.length ? `<p class="muted">No builders yet.</p>` : ""}</div>
    ${sel ? `<div class="space-y-4">
      <div class="card"><h2>Logo</h2><div data-component="BuilderLogoUpload" data-company="${esc(sel.id)}" data-size="120">
        ${sel.logo_url ? `<img alt="Builder logo" src="${esc(sel.logo_url)}">` : `<span class="muted">No logo uploaded</span>`}</div></div>
      <div class="card"><h2>Details</h2><div class="grid-2">
        ${BUILDER_DETAIL_FIELDS.map(([l, n]) => field(l, n, sel[n])).join("")}</div>
        <label class="field"><span>Description</span><textarea rows="4" name="description">${esc(sel.description ?? "")}</textarea></label>
        <label class="field"><span>Story</span><textarea rows="3" name="story">${esc(sel.story ?? "")}</textarea></label></div>
      <div class="card"><h2>Branding &amp; links</h2><div class="grid-2">
        ${BUILDER_BRAND_FIELDS.map(([l, n, t, d]) => field(l, n, sel[n] ?? d ?? "", t || "text")).join("")}</div></div>
      <div class="card"><h2>Program status</h2><div class="grid-2">
        <div class="switch-row"><div><p>★ Founding Builder</p><p class="muted">Mark as a pilot partner.</p></div>
          <input type="checkbox" name="is_founding_builder" ${sel.is_founding_builder ? "checked" : ""}></div>
        ${field("Founding Builder #", "founding_builder_number", sel.founding_builder_number ?? "", "number")}
        <label class="field"><span>Certification level</span><select name="certification_level">
          ${CERT_LEVELS.map((c) => `<option value="${c}"${(sel.certification_level ?? "certified") === c ? " selected" : ""}>${c[0].toUpperCase() + c.slice(1)}</option>`).join("")}
          </select></label>
        ${field("Certified since", "certified_since", sel.certified_since ?? "", "date")}
        <div class="switch-row"><div><p>🛡 Public profile enabled</p>
          <p class="muted">Show on /builders/&lt;slug&gt;.</p></div>
          <input type="checkbox" name="public_profile_enabled" ${sel.public_profile_enabled ? "checked" : ""}></div>
      </div></div>
      <div class="card"><h2>Badges</h2>
        <p class="muted">Click to toggle. Custom labels: edit the text field below.</p>
        <div class="badge-row">${badges.map((b) =>
          `<button class="badge toggle${sel.badges?.includes(b) ? " on" : ""}" data-badge="${esc(b)}">${esc(b)}</button>`).join("")}</div>
        <input placeholder="Add a custom badge and press Enter" data-custom-badge></div>
      <div class="flex-end">
        ${sel.slug ? `<a href="/builders/${esc(sel.slug)}"><button class="outline">View public profile</button></a>` : ""}
        <button data-action="save-builder">💾 Save changes</button></div>
    </div>` : ""}</div>`);
}

const SEV_CLASS = { high: "bg-red-100 text-red-800 border-red-300",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-300",
  low: "bg-gray-100 text-gray-800 border-gray-300" };
const BADGE_DOT = { green: "🟢", yellow: "🟡", red: "🔴", gray: "⚪" };

function renderAdminFraudReview(store, auth, tab = "open") {
  const g = guardAdmin(auth); if (!g.allow) return denied(g);
  const open = store.openFlags(), resolved = store.resolvedFlags(), history = store.state.badgeHistory.slice(0, 50);
  const flagRow = (f, action) => `<li class="row"><div>
      <span class="badge outline ${SEV_CLASS[f.severity ?? "low"]}">⚠ ${esc(f.severity ?? "low")}</span>
      <span class="mono uppercase muted">${esc(f.flag_type)}</span>
      <p>${esc(f.detail)}</p>
      ${f.professionals ? `<p class="muted">${BADGE_DOT[f.professionals.verification_badge ?? "gray"]} ${esc(f.professionals.professional_name)}${f.professionals.company_name ? ` · ${esc(f.professionals.company_name)}` : ""}${f.professionals.license_number ? ` · Lic ${esc(f.professionals.license_number)}` : ""}</p>` : ""}
      <p class="muted">Detected ${fmtDayYear(f.detected_at)}${f.resolved_at ? ` · Resolved ${fmtDayYear(f.resolved_at)}` : ""}${f.resolved_note ? ` · &quot;${esc(f.resolved_note)}&quot;` : ""}</p>
    </div><button data-action="${action}" data-id="${esc(f.id)}">${action === "review" ? "✓ Review" : "Reopen"}</button></li>`;
  const panels = {
    open: open.length === 0 ? `<div class="empty">No open fraud flags 🎉</div>`
      : `<ul class="divide-y">${open.map((f) => flagRow(f, "review")).join("")}</ul>`,
    resolved: resolved.length === 0 ? `<div class="empty">No resolved flags yet.</div>`
      : `<ul class="divide-y">${resolved.map((f) => flagRow(f, "reopen")).join("")}</ul>`,
    history: history.length === 0 ? `<div class="empty">No badge changes recorded.</div>`
      : `<ul class="divide-y">${history.map((h) => `<li class="row"><div>
          <p>${esc(h.professionals?.professional_name ?? "Unknown")}${h.professionals?.company_name ? ` <span class="muted">· ${esc(h.professionals.company_name)}</span>` : ""}</p>
          <p>${BADGE_DOT[h.previous_badge ?? "gray"]} <span class="capitalize">${esc(h.previous_badge ?? "—")}</span> → ${BADGE_DOT[h.new_badge ?? "gray"]} <span class="capitalize">${esc(h.new_badge ?? "—")}</span></p>
          ${h.reason ? `<p class="muted">${esc(h.reason)}</p>` : ""}</div>
          <span class="muted">${h.changed_at ? fmtDayYear(h.changed_at) : ""}</span></li>`).join("")}</ul>`,
  };
  return page(`
    <div class="flex-between"><div><p class="muted">Admin · Trust &amp; safety</p>
      <h1>Fraud review queue</h1></div>
      <a href="/admin"><button class="outline">↗ Verification queue</button></a></div>
    <div class="tabs" role="tablist">
      <button role="tab" data-tab="open" aria-selected="${tab === "open"}">Open (${open.length})</button>
      <button role="tab" data-tab="resolved" aria-selected="${tab === "resolved"}">Resolved</button>
      <button role="tab" data-tab="history" aria-selected="${tab === "history"}">🕘 Badge history</button></div>
    <div class="card">${panels[tab] ?? panels.open}</div>
    <dialog data-resolve-dialog><h2>Resolve fraud flag</h2>
      <label>Resolution note<textarea placeholder="e.g. Confirmed identity with state board; license is valid under doing-business-as name."></textarea></label>
      <p class="muted">Resolving this flag may automatically recompute the professional's verification badge.</p>
      <div class="flex-end"><button data-action="cancel-resolve">Cancel</button>
      <button data-action="mark-resolved">✓ Mark resolved</button></div></dialog>`);
}

function renderAdminPartners(store, auth, origin = "") {
  const g = guardAdmin(auth); if (!g.allow) return denied(g);
  const { pending, approved, other } = store.partnerGroups();
  const invites = store.state.invites;
  const partnerRow = (p, actions = "") => `<div class="row card-row"><div>
      <p>${esc(p.company_name)}</p>
      <p class="muted">${esc(p.contact_email)} · ${esc(p.categories.join(", ") || "no categories")} · zips: ${esc(p.service_zips.join(", ") || "any")}</p>
      ${p.rejection_reason ? `<p class="destructive">Rejected: ${esc(p.rejection_reason)}</p>` : ""}</div>
    <div>${badge(p.status)} ${actions}</div></div>`;
  const section = (title, body) => `<section><h2>${esc(title)}</h2><div class="space-y-2">${body}</div></section>`;
  return page(`
    <div class="flex"><span>🛡</span><h1>Partners</h1></div>
    <div class="card"><h2>Invite a partner</h2>
      <p class="muted">Generates a single-use link valid for 14 days. Share it directly with the partner.</p>
      <div class="grid-2">
        <label class="field"><span>Email</span><input name="email" placeholder="partner@example.com"></label>
        <label class="field"><span>Company (optional)</span><input name="company"></label>
        <label class="field"><span>Categories (comma-separated)</span><input name="categories" placeholder="roof, hvac"></label>
        <label class="field"><span>Service zips (comma-separated)</span><input name="zips" placeholder="78704, 78705"></label>
      </div><button data-action="create-invite">Create invite</button>
      <p class="muted">No-send build: invite is created locally and the link is copy-only; no email is sent.</p></div>
    ${section(`Pending approval (${pending.length})`, pending.length === 0
      ? `<p class="muted">No pending partners.</p>`
      : pending.map((p) => partnerRow(p,
          `<button data-action="approve" data-id="${esc(p.id)}">Approve</button>
           <button class="outline" data-action="reject" data-id="${esc(p.id)}">Reject</button>`)).join(""))}
    ${section(`Approved (${approved.length})`, approved.length === 0
      ? `<p class="muted">No approved partners.</p>`
      : approved.map((p) => partnerRow(p,
          `<button class="outline" data-action="suspend" data-id="${esc(p.id)}">Suspend</button>`)).join(""))}
    ${other.length > 0 ? section("Other", other.map((p) => partnerRow(p)).join("")) : ""}
    ${section("Invites", invites.length === 0 ? `<p class="muted">No invites yet.</p>`
      : invites.map((i) => `<div class="row card-row"><div>
          <p>${esc(i.invitee_email)}</p>
          <p class="muted">${esc(i.company_name ?? "—")} · expires ${fmtDayYear(i.expires_at)}</p></div>
        <div>${badge(i.status)}
          ${i.status === "pending" ? `<button data-action="copy-link" data-url="${esc(claimUrl(origin, i.token))}" aria-label="Copy invite link">⧉</button>
          <button data-action="revoke" data-id="${esc(i.id)}" aria-label="Revoke invite">✕</button>` : ""}
        </div></div>`).join(""))}`);
}

const internalBadge = () => badge("Internal · all properties", "secondary");
const shareableBadge = () => badge("Consented · shareable", "accent");
const statCard = (label, value, b) => `<div class="card"><div class="flex-between">
  <span class="muted">${esc(label)}</span>${b}</div><p class="stat">${esc(value)}</p></div>`;
const mini = (label, value) => `<div class="mini"><p class="muted capitalize">${esc(label)}</p>
  <p class="mini-value">${esc(value)}</p></div>`;

function renderRevenueIntelligence(stats, auth, loading = false) {
  const g = guardAdmin(auth); if (!g.allow) return denied(g);
  if (loading) return page(`<div class="flex"><span>📊</span><h1>Revenue intelligence</h1></div>
    <p class="muted">⟳ Loading…</p>`);
  const s = stats;
  const oppEntries = Object.entries(s.oppCounts).sort((a, b) => b[1] - a[1]);
  return page(`
    <div class="flex"><span>📊</span><h1>Revenue intelligence</h1></div>
    <p class="muted">Phase 1 — internal opportunity scoring. Cards marked ${internalBadge()} are de-identified counts across all properties for ops.
    Cards marked ${shareableBadge()} only reflect homes where every active owner opted in (AND-gated).</p>
    <div class="grid-4">
      ${statCard("Total properties", s.totalProperties, internalBadge())}
      ${statCard("With intelligence row", s.withIntel, internalBadge())}
      ${statCard("With health score", s.withScore, internalBadge())}
      ${statCard("Avg health score", s.avgScore ?? "—", internalBadge())}
    </div>
    <div class="card"><div class="flex-between"><h2>Consent opt-ins (per user × property)</h2>${shareableBadge()}</div>
      <p class="muted">Number of consent rows toggled on. Each row is one user's choice for one property.</p>
      <div class="grid-3">${mini("Anonymized data", s.consentedAnon)}${mini("Partner outreach", s.consentedOutreach)}${mini("Offer matching", s.consentedOffers)}</div></div>
    <div class="card"><div class="flex-between"><h2>Active opportunities by system</h2>${internalBadge()}</div>
      <p class="muted">De-identified counts. Surfaces partner demand signals across the base.</p>
      ${oppEntries.length === 0 ? `<p class="muted">No opportunities yet.</p>`
        : `<div class="grid-4">${oppEntries.map(([sys, n]) => mini(sys.replace("_", " "), n)).join("")}</div>`}</div>
    <div class="card"><div class="flex-between"><h2>Opportunities by urgency</h2>${internalBadge()}</div>
      <div class="grid-3">${mini("High", s.urgencyCounts.high ?? 0)}${mini("Medium", s.urgencyCounts.medium ?? 0)}${mini("Low", s.urgencyCounts.low ?? 0)}</div></div>`);
}

const RENDERERS = { AdminDashboard: renderAdminDashboard, AdminBuilders: renderAdminBuilders,
  AdminFraudReview: renderAdminFraudReview, AdminPartners: renderAdminPartners,
  RevenueIntelligence: renderRevenueIntelligence };

if (typeof module !== "undefined" && module.exports) {
  module.exports = { ROLES, ROLE_PRIORITY, validRoles, hasRole, primaryRole, dashboardRouteFor,
    guardRoute, guardAdmin, PILOT_ROUTE_ALLOWLIST, isPilotAllowedRoute, ROUTES, SOURCE_TABLES,
    esc, fmtDay, fmtDayYear, slugify, splitCsv, randomToken, claimUrl, SAMPLE,
    createAdminStore, computeRevenueStats, DEFAULT_BADGES, BUILDER_DETAIL_FIELDS,
    BUILDER_BRAND_FIELDS, CERT_LEVELS, SEV_CLASS, BADGE_DOT, RENDERERS,
    renderAdminDashboard, renderAdminBuilders, renderAdminFraudReview,
    renderAdminPartners, renderRevenueIntelligence };
}
