/* Orivaz app components — owned vanilla equivalents of the 45 React app components in
   ~/workspace/goals/orivaz/codebase/src/components/ (ui/ shadcn set is covered by
   styles.css primitives + native elements; see INVENTORY.md mapping).
   Contract: every export is a PURE function props -> HTML string. No fetch, no
   Supabase/Stripe/AI/Leaflet calls, no real data. Integration points are explicit:
   data-* attributes + CustomEvents from initOrivazComponents(); the integrator
   (clusters 01-08/10) supplies data and handlers. All interpolated text is escaped.
   Accessibility: semantic landmarks/headings, aria-labels on score/logo/menus,
   native <dialog>/<details> (keyboard + Esc for free), 48px targets via styles.css. */

export const esc = (v) => String(v ?? "").replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const list = (a) => (Array.isArray(a) ? a : []);
const badge = (text, variant = "") =>
  `<span class="orv-badge${variant ? ` orv-badge--${variant}` : ""}">${esc(text)}</span>`;
const btn = (label, { href, variant = "", action = "", type = "button" } = {}) => href
  ? `<a class="orv-btn${variant ? ` orv-btn--${variant}` : ""}" href="${esc(href)}">${esc(label)}</a>`
  : `<button class="orv-btn${variant ? ` orv-btn--${variant}` : ""}" type="${type}"${action ? ` data-action="${esc(action)}"` : ""}>${esc(label)}</button>`;
const card = (title, body, extra = "") =>
  `<section class="orv-card" ${extra}>${title ? `<h3>${esc(title)}</h3>` : ""}${body}</section>`;
const empty = (msg) => `<p class="orv-muted">${esc(msg)}</p>`;
const dialog = (id, title, body) =>
  `<dialog class="orv-dialog" id="${esc(id)}" aria-labelledby="${esc(id)}-t"><h2 id="${esc(id)}-t">${esc(title)}</h2>${body}
   <form method="dialog" class="orv-row"><button class="orv-btn orv-btn--outline">Close</button></form></dialog>`;

/* ---------- root (5) ---------- */
export function AddRecordDialog({ propertyId = "", categories = ["Roof", "HVAC", "Plumbing", "Electrical", "Appliance", "Other"] } = {}) {
  return dialog("orv-add-record", "Add a record", `
    <form data-form="add-record" data-property-id="${esc(propertyId)}">
      <label class="orv-label" for="ar-cat">Category</label>
      <select class="orv-select" id="ar-cat" name="category">${categories.map(c => `<option>${esc(c)}</option>`).join("")}</select>
      <label class="orv-label" for="ar-date">Date performed</label>
      <input class="orv-input" id="ar-date" name="performed_at" type="date">
      <label class="orv-label" for="ar-title">Title</label>
      <input class="orv-input" id="ar-title" name="title" required autocomplete="off">
      <label class="orv-label" for="ar-desc">Description</label>
      <textarea class="orv-textarea" id="ar-desc" name="description"></textarea>
      <label class="orv-label" for="ar-by">Performed by</label>
      <input class="orv-input" id="ar-by" name="performed_by" autocomplete="organization">
      <p class="orv-row"><button class="orv-btn" type="submit">Save record</button></p>
    </form>`);
}
export function NavLink({ to = "#", label = "", active = false, className = "" } = {}) {
  return `<a class="orv-btn orv-btn--ghost ${esc(className)}" href="${esc(to)}"${active ? ' aria-current="page"' : ""}>${esc(label)}</a>`;
}
export function PaymentTestModeBanner({ clientToken = "" } = {}) {
  // Mirrors source: hidden unless a pk_test_ token is configured. Never pass a real key here.
  if (!String(clientToken).startsWith("pk_test_")) return "";
  return `<div class="orv-banner orv-banner--test" role="status">Payments are in test mode. Use card 4242 4242 4242 4242, any future expiry, any CVC.</div>`;
}
export function ScoreRing({ score = 0, size = 120, label = "" } = {}) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const stroke = size * 0.1, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const color = s >= 80 ? "hsl(var(--accent))" : s >= 55 ? "hsl(var(--primary))" : "hsl(var(--destructive))";
  return `<span class="orv-score" role="img" aria-label="Score ${Math.round(s)} out of 100${label ? `, ${esc(label)}` : ""}" style="width:${size}px;height:${size}px;position:relative">
    <svg width="${size}" height="${size}" style="transform:rotate(-90deg)" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="hsl(var(--muted))" stroke-width="${stroke}" fill="none"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" fill="none"
        stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c - (s / 100) * c).toFixed(2)}" stroke-linecap="round"/></svg>
    <span style="position:absolute;text-align:center"><strong style="font-size:1.6rem">${Math.round(s)}</strong>
    ${label ? `<span class="orv-muted orv-small" style="display:block">${esc(label)}</span>` : ""}</span></span>`;
}
export function StripeEmbeddedCheckout({ priceId = "", returnUrl = "" } = {}) {
  // Placeholder mount point only — integrator injects Stripe.js; no keys, no charge here.
  return card("Checkout", `<div data-stripe-checkout data-price-id="${esc(priceId)}" data-return-url="${esc(returnUrl)}" aria-live="polite">
    <p class="orv-muted">Secure checkout loads here.</p></div>`);
}

/* ---------- address / ai / brand (5) ---------- */
export function AddressSearch({ placeholder = "Enter a home address", autocomplete = true } = {}) {
  return `<form data-form="address-search" role="search">
    <label class="orv-label" for="orv-address">Home address</label>
    <div class="orv-row"><input class="orv-input" id="orv-address" name="address" style="flex:1 1 280px"
      placeholder="${esc(placeholder)}" autocomplete="street-address" ${autocomplete ? 'list="orv-address-list"' : ""} required>
    <button class="orv-btn orv-btn--lg" type="submit">Search</button></div>
    ${autocomplete ? '<datalist id="orv-address-list"></datalist>' : empty("Autocomplete is off — type a full address and hit enter.")}
  </form>`;
}
export function LivingOutlookCard({ outlook = null, loading = false } = {}) {
  if (loading) return card("Living Outlook", `<div class="orv-skeleton" aria-label="Loading living outlook">&nbsp;</div>`);
  if (!outlook) return card("Living Outlook", empty("No outlook available yet."));
  const col = (h, items) => `<div><h4>${h}</h4><ul>${list(items).map(i => `<li>${esc(i)}</li>`).join("") || "<li>—</li>"}</ul></div>`;
  return card("Living Outlook", `<div class="orv-row">${ScoreRing({ score: outlook.score, size: 96, label: outlook.grade || "" })}
    <div><p><strong>${esc(outlook.headline || "")}</strong></p><p>${esc(outlook.summary || "")}</p></div></div>
    <div class="orv-grid">${col("Strengths", outlook.pros)}${col("Watch-outs", outlook.cons)}${col("Best for", outlook.best_for)}</div>`);
}
export function SectionShell({ title = "", loading = false, children = "" } = {}) {
  return card(title, loading ? `<div class="orv-skeleton" aria-label="Loading ${esc(title)}">&nbsp;</div>` : (children || empty("No data available.")));
}
const section = (title, rows, emptyMsg) => ({ data = null, loading = false } = {}) =>
  SectionShell({ title, loading, children: data ? `<dl>${rows(data)}</dl>` : empty(emptyMsg) });
const dl = (pairs) => pairs.filter(([, v]) => v != null && v !== "")
  .map(([k, v]) => `<div class="orv-row" style="justify-content:space-between"><dt class="orv-muted">${esc(k)}</dt><dd><strong>${esc(v)}</strong></dd></div>`).join("");
export const OverviewSection = section("Overview", d => dl([["Year built", d.year_built], ["Beds", d.beds], ["Baths", d.baths], ["Sq ft", d.sqft], ["Lot", d.lot]]), "No overview data.");
export const TaxesSection = section("Taxes", d => dl([["Year", d.year], ["Assessed", d.assessed], ["Taxable", d.taxable], ["Tax amount", d.amount]]), "No tax records available.");
export const SchoolsSection = section("Schools", d => dl([["Elementary", d.elementary], ["Middle", d.middle], ["High", d.high], ["District", d.district]]), "No school data.");
export const RiskSection = section("Risk", d => dl([["Flood zone", d.flood_zone], ["FEMA flood map panel", d.fema_panel], ["Fire risk", d.fire], ["Storm risk", d.storm]]), "No risk data.");
export const AmenitiesSection = section("Amenities", d => dl([["Walk score", d.walk], ["Transit", d.transit], ["Parks", d.parks]]), "No amenity data.");
export const UtilitiesSection = section("Utilities", d => dl([["Electric", d.electric], ["Water", d.water], ["Internet", d.internet]]), "No utility data.");
export const CivicSection = section("Civic", d => dl([["City", d.city], ["County", d.county], ["Zoning", d.zoning]]), "No civic data.");
export const VotingSection = section("Voting", d => dl([["Precinct", d.precinct], ["Polling place", d.polling_place]]), "No voting data.");
export function SectionCards({ sections = {} } = {}) {
  return `<div class="orv-grid">${OverviewSection(sections.overview)}${TaxesSection(sections.taxes)}${SchoolsSection(sections.schools)}
    ${RiskSection(sections.risk)}${AmenitiesSection(sections.amenities)}${UtilitiesSection(sections.utilities)}
    ${CivicSection(sections.civic)}${VotingSection(sections.voting)}</div>`;
}
function assistantShell({ title, propertyId = "", messages = [], prompts = [], note = "" }) {
  return card(title, `<div data-assistant data-property-id="${esc(propertyId)}" aria-live="polite">
    ${list(messages).map(m => `<p><strong>${m.role === "user" ? "You" : "Assistant"}:</strong> ${esc(m.text)}</p>`).join("")}
    ${prompts.length ? `<p class="orv-muted">Try one of these:</p><div class="orv-row">${prompts.map(p => btn(p, { variant: "outline", action: "assistant-prompt" })).join("")}</div>` : ""}
    ${note ? empty(note) : ""}
    <form data-form="assistant"><label class="orv-label" for="asst-${esc(title.replace(/\W+/g, "-"))}">Ask a question</label>
    <textarea class="orv-textarea" id="asst-${esc(title.replace(/\W+/g, "-"))}" name="question" required></textarea>
    <p><button class="orv-btn" type="submit">Ask</button></p></form></div>`);
}
export const AiPropertyAssistant = ({ propertyId = "", messages = [] } = {}) =>
  assistantShell({ title: "AI Assistant", propertyId, messages });
export function OrivazLogo({ showTagline = false, size = 40, asLink = true } = {}) {
  // Exact mark geometry/colours from OrivazLogo.tsx: gold keystone, navy heritage
  // shield, history strata, white home. Tagline raised 9px -> 14px floor (a11y).
  const inner = `<span aria-hidden="true" style="width:${size}px;height:${size}px;display:inline-block;flex:none">
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
      <path d="M21 3H27L28 6H20L21 3Z" fill="#C9A24B"/>
      <path d="M24 6L42 10V24C42 34 34 41.5 24 45C14 41.5 6 34 6 24V10L24 6Z" fill="#0F1E3D"/>
      <path d="M24 9L39 12.4V24C39 32.3 32.4 38.7 24 41.8C15.6 38.7 9 32.3 9 24V12.4L24 9Z" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="0.75"/>
      <path d="M12 33H36" stroke="#C9A24B" stroke-opacity="0.55" stroke-width="0.8" stroke-linecap="round"/>
      <path d="M13 35.5H35" stroke="#C9A24B" stroke-opacity="0.4" stroke-width="0.8" stroke-linecap="round"/>
      <path d="M14.5 38H33.5" stroke="#C9A24B" stroke-opacity="0.28" stroke-width="0.8" stroke-linecap="round"/>
      <path d="M24 15L34 23V31H14V23L24 15Z" fill="#F8FAFC"/>
      <rect x="29.5" y="17" width="2" height="3.4" fill="#F8FAFC"/>
      <path d="M22 31V26.5C22 25.4 22.9 24.5 24 24.5C25.1 24.5 26 25.4 26 26.5V31" fill="#0F1E3D"/>
      <circle cx="25.2" cy="28" r="0.4" fill="#C9A24B"/></svg></span>
    <span><span class="orv-logo__word">ORIVAZ</span>${showTagline ? '<span class="orv-logo__tag">Home History</span>' : ""}</span>`;
  return asLink ? `<a class="orv-logo" href="/" aria-label="Orivaz home">${inner}</a>`
                : `<span class="orv-logo">${inner}</span>`;
}

/* ---------- builder (9) + contractor (1) ---------- */
export function BuilderAvailableHomeCard({ home = {} } = {}) {
  return card(home.address || "Available home", `<p class="orv-muted">${esc(home.community || "")}</p>
    <p>${badge("Digital Home Record", "accent")} ${home.price ? badge(home.price, "secondary") : ""}</p>
    ${btn("View home", { href: home.href || "#" })}`);
}
export function BuilderBadgeRow({ badges = [] } = {}) {
  return `<div class="orv-row" aria-label="Builder badges">${list(badges).map(b => badge(b, "secondary")).join("")}</div>`;
}
export function BuilderBrandingCard({ company = {} } = {}) {
  return card(company.name || "Builder", `${company.logo_url ? `<img src="${esc(company.logo_url)}" alt="${esc(company.name || "Builder")} logo" width="96" height="96">` : ""}
    <p>${badge("Certified Builder", "accent")}</p><p>${esc(company.tagline || "")}</p>`);
}
export function BuilderCommunityCard({ community = {} } = {}) {
  return card(community.name || "Community", `<p class="orv-muted">${esc(community.location || "")}</p>
    <p>${esc(community.description || "")}</p>${btn("View Community", { href: community.href || "#", variant: "outline" })}`);
}
export function BuilderFloorPlanCard({ plan = {} } = {}) {
  return card(plan.name || "Floor plan", `<p>${[plan.beds && `${plan.beds} bd`, plan.baths && `${plan.baths} ba`, plan.sqft && `${plan.sqft} sq ft`]
    .filter(Boolean).map(x => badge(x, "secondary")).join(" ")}</p><p>${esc(plan.price || "")}</p>`);
}
export function BuilderLogoUpload({ companyId = "", currentUrl = "", editable = true } = {}) {
  return `<div data-logo-upload data-company-id="${esc(companyId)}">
    ${currentUrl ? `<img src="${esc(currentUrl)}" alt="Current builder logo" width="96" height="96">` : empty("No logo yet.")}
    ${editable ? `<label class="orv-label" for="logo-file">Upload logo</label>
      <input class="orv-input" id="logo-file" type="file" accept="image/png,image/svg+xml">
      <p class="orv-muted orv-small">PNG or SVG, square works best.</p>` : ""}</div>`;
}
export function BuiltBy({ company = {}, variant = "card" } = {}) {
  const name = company.name || "Builder";
  if (variant === "inline") return `<p>Built by <a href="${esc(company.href || "#")}">${esc(name)}</a> ${badge("Orivaz Verified Builder", "accent")}</p>`;
  return card("Built By", `<p><strong>${esc(name)}</strong></p>${BuilderBadgeRow({ badges: company.badges || ["Orivaz Verified Builder"] })}
    <p class="orv-row">${company.website ? btn("Visit Builder Website", { href: company.website, variant: "outline" }) : ""}
    ${btn("View Builder Profile", { href: company.href || "#" })}</p>`);
}
export function CreeksideMarketingBlock({ builderName = "Creekside", builderHref = "#", recordHref = "#", packetHref = "#" } = {}) {
  return card("Orivaz Verified Digital Home Record", `<p>Built by ${esc(builderName)} — every system, warranty and document, kept with the home.</p>
    <p class="orv-row">${btn("View Digital Home Record", { href: recordHref })}${btn("View Builder Profile", { href: builderHref, variant: "outline" })}
    ${btn("Download Homeowner Packet", { href: packetHref, variant: "secondary" })}</p>`);
}
export function FoundingBuilderSpotlight({ company = {} } = {}) {
  return card(company.name || "Founding Builder", `<p>${badge("Founding Builder", "warning")}</p>
    ${company.logo_url ? `<img src="${esc(company.logo_url)}" alt="${esc(company.name || "")} logo" width="120">` : empty("Logo coming soon")}
    <p>${esc(company.description || "")}</p>
    <p class="orv-row">${company.website ? btn("Visit Builder Website", { href: company.website, variant: "outline" }) : ""}
    ${btn("Explore Their Communities", { href: company.communities_href || "#" })}</p>`);
}
export function ContractorTrustBadge({ tier = "", label = "" } = {}) {
  return badge(label || tier || "Contractor", tier ? "accent" : "outline");
}

/* ---------- environmental / health (3) ---------- */
export function EnvironmentalSection({ grade = "", events = [], flood = {} } = {}) {
  return card("Environmental & Weather", `
    <p><strong>Environmental Grade:</strong> ${esc(grade || "—")}</p>
    <h4>Risk Profile</h4>
    ${list(events).length ? `<ul>${events.map(e => `<li><strong>${esc(e.event_type)}</strong> — ${esc(e.event_date || "")}
      ${e.severity ? badge(e.severity, "warning") : ""} ${esc(e.description || "")}</li>`).join("")}</ul>` : empty("No environmental events recorded.")}
    <h4>Flood Intelligence</h4>${dl([["FEMA Zone", flood.zone], ["Elevation", flood.elevation], ["Panel", flood.panel]])}`);
}
export function HealthScoreCard({ result = {} } = {}) {
  const factors = list(result.factors);
  return card("Home Health Score", `<div class="orv-row">${ScoreRing({ score: result.score ?? 0, label: result.grade || "" })}
    <div>${result.estimated ? badge("Estimated", "warning") : ""}<p>${esc(result.summary || "")}</p></div></div>
    ${factors.map(f => `<p><strong>${esc(f.label)}</strong> <span class="orv-muted">${esc(f.detail || "")}</span></p>
      <div class="orv-progress" role="progressbar" aria-label="${esc(f.label)}" aria-valuenow="${Math.max(0, Math.min(100, f.score ?? 0))}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(0, Math.min(100, f.score ?? 0))}%"></i></div>`).join("")}`);
}
export function RiskBadgeGrid({ risks = [] } = {}) {
  const tone = (l) => ({ low: "accent", moderate: "warning", high: "destructive" }[String(l).toLowerCase()] || "outline");
  return card("Risk overview", `<div class="orv-grid">${list(risks).map(r =>
    `<div><strong>${esc(r.label || r.key || "Risk")}</strong><p>${badge(r.level || "—", tone(r.level))} ${r.estimated ? badge("Estimated", "secondary") : ""}</p>
     <p class="orv-muted orv-small">${esc(r.detail || "")}</p></div>`).join("") || empty("No risk data.")}</div>`);
}

/* ---------- layout (4) ---------- */
export function ErrorBoundary({ message = "Something went wrong", homeHref = "/" } = {}) {
  // Vanilla: render as fallback markup; wrap risky render calls with try/catch -> this.
  return `<div class="orv-alert orv-alert--destructive" role="alert"><h2>${esc(message)}</h2>
    <p>Please try again. Your saved home record is not affected.</p>${btn("Return home", { href: homeHref })}</div>`;
}
export const renderSafe = (fn, fallback = {}) => { try { return fn(); } catch { return ErrorBoundary(fallback); } };
export function Footer({ year = new Date().getFullYear() } = {}) {
  return `<footer class="orv-footer"><div class="orv-container orv-row" style="justify-content:space-between">
    <p>© ${esc(year)} Orivaz. Every property has an origin.</p>
    <nav aria-label="Footer">${[["About", "/why"], ["Privacy", "/privacy"], ["Terms", "/terms"], ["Disclaimer", "/disclaimer"]]
      .map(([l, h]) => `<a href="${h}">${l}</a>`).join("")}</nav></div></footer>`;
}
export function Navbar({ user = null, primaryRole = "", currentPath = "" } = {}) {
  const dash = { admin: "/admin", realtor: "/realtor", contractor: "/contractor", builder: "/builder" }[primaryRole] || "/dashboard";
  const link = (l, h, cls = "") => `<a class="orv-btn orv-btn--ghost ${cls}" href="${h}"${currentPath === h ? ' aria-current="page"' : ""}>${l}</a>`;
  const platform = [["Command Center", "/command-center"], ["Warranty Hub", "/warranty-hub"], ["Professional Network", "/network"],
    ["Certification", "/certification"], ["Estate Planning", "/estate-planning"]];
  return `<header class="orv-navbar no-print"><div class="orv-container orv-navbar__in">
    ${OrivazLogo({ size: 36 })}
    <nav aria-label="Main">${link("Search", "/search")}${link("Intelligence", "/intelligence")}
      ${link("Builders", "/builders", "orv-hide-sm")}
      <details class="orv-menu orv-hide-sm"><summary class="orv-btn orv-btn--ghost" aria-haspopup="true">Platform ▾</summary>
        <div class="orv-menu__list">${platform.map(([l, h]) => `<a href="${h}">${l}</a>`).join("")}</div></details>
      ${user ? `${link("My reports", "/my-reports")}${link("Offers", "/offers")}${link("Dashboard", dash)}
        <button class="orv-btn orv-btn--outline" type="button" data-action="sign-out">Sign out</button>`
             : `${link("Sign in", "/auth")}${btn("Get started", { href: "/auth" })}`}
    </nav></div></header>`;
}
export function ProtectedRoute({ user = null, role = "", requireRole = "", children = "", signInHref = "/auth" } = {}) {
  if (!user) return card("Sign in required", `<p>Please sign in to continue.</p>${btn("Sign in", { href: signInHref })}`);
  if (requireRole && role !== requireRole && role !== "admin")
    return card("Not available for your role", empty("This area is for a different account type."));
  return children;
}

/* ---------- legal / map / newbuild (7) ---------- */
export function CookieBanner({ visible = true } = {}) {
  if (!visible) return "";
  return `<div class="orv-cookie" role="region" aria-label="Cookie consent"><h2>We use cookies</h2>
    <p>We use essential cookies to run Orivaz, and optional cookies to improve it. See our <a href="/privacy">Privacy Policy</a>.</p>
    <p class="orv-row"><button class="orv-btn" type="button" data-action="cookie-accept">Accept</button>
    <button class="orv-btn orv-btn--outline" type="button" data-action="cookie-essential">Only essential</button></p></div>`;
}
export const hasCookieConsent = (storage) => {
  try { return (storage ?? globalThis.localStorage)?.getItem("orivaz-cookie-consent") === "accepted"; } catch { return false; }
};
export function EstimateDisclaimer({ compact = false } = {}) {
  return `<p class="orv-muted ${compact ? "orv-small" : ""}" role="note"><strong>Estimates only.</strong>
    Scores and values are estimates based on available records, not an appraisal or guarantee.
    See <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>`;
}
export function PropertyMap({ latitude = null, longitude = null, address = "", height = 320 } = {}) {
  // No tile fetch here; integrator mounts Leaflet (source) or a static map into the mount point.
  if (latitude == null || longitude == null)
    return card("Location", empty("Location coordinates not available for this property."));
  return card("Location", `<div data-property-map data-lat="${esc(latitude)}" data-lng="${esc(longitude)}"
    role="img" aria-label="Map of ${esc(address || "this property")}" style="min-height:${Number(height) || 320}px;
    background:hsl(var(--muted));border-radius:var(--radius);display:grid;place-items:center">
    <p class="orv-muted">${esc(address || "Map loads here")}</p></div>`);
}
export function BulkCloneDialog({ propertyId = "" } = {}) {
  return dialog("orv-bulk-clone", "Bulk clone to lots", `
    <form data-form="bulk-clone" data-property-id="${esc(propertyId)}">
      <label class="orv-label" for="bc-lots">One lot per line</label>
      <textarea class="orv-textarea" id="bc-lots" name="lots" required aria-describedby="bc-fmt"></textarea>
      <p class="orv-muted orv-small" id="bc-fmt">Format: lot number, address</p>
      <p class="orv-row"><button class="orv-btn" type="submit">Clone for lots</button></p></form>`);
}
export function HandoffQRDialog({ link = "", qrSvg = "" } = {}) {
  // qrSvg injected by integrator (source: qrcode.react); link is always shown as text fallback.
  return dialog("orv-handoff", "Homeowner handoff", `
    <p>Scan to open this home record, or use the link below.</p>
    ${qrSvg ? `<div aria-hidden="true">${qrSvg}</div>` : empty("QR code loads here.")}
    <label class="orv-label" for="ho-link">Handoff link</label>
    <input class="orv-input" id="ho-link" value="${esc(link)}" readonly>
    <p><button class="orv-btn orv-btn--outline" type="button" data-action="copy" data-copy="${esc(link)}">Copy link</button></p>`);
}
export function HomeAssistantChat({ messages = [] } = {}) {
  return assistantShell({ title: "Ask the AI Home Assistant", messages });
}
export function WarrantyCenter({ warranties = [] } = {}) {
  if (!list(warranties).length) return card("Warranties", empty("No warranties recorded yet."));
  return card("Warranties", `<div class="orv-grid">${warranties.map(w => `<article class="orv-card">
    <h4>${esc(w.title || w.warranty_type || "Warranty")}</h4>
    ${w.status ? badge(w.status, "secondary") : ""}<p>${esc(w.coverage_description || "")}</p>
    ${dl([["Starts", w.start_date], ["Expires", w.expiration_date], ["Issued by", w.issuer]])}
    ${w.claim_instructions ? `<h5>How to file a claim</h5><p>${esc(w.claim_instructions)}</p>` : ""}</article>`).join("")}</div>`);
}

/* ---------- paywall / professionals (2) ---------- */
export function PaywallGate({ title = "Unlock this report", description = "", unlocked = false, signedIn = false, children = "", teaser = "" } = {}) {
  if (unlocked) return children;
  return `${teaser}<section class="orv-card" aria-label="${esc(title)}"><h3>${esc(title)}</h3><p>${esc(description)}</p>
    <p class="orv-row">${signedIn
      ? `${btn("Complete your purchase", { action: "checkout" })}${btn("Compare plans", { href: "/pricing", variant: "outline" })}`
      : `${btn("Sign in to unlock", { href: "/auth" })}${btn("Compare plans", { href: "/pricing", variant: "outline" })}`}</p></section>`;
}
export function VerifiedProfessionalCard({ professional = {}, flags = [] } = {}) {
  const p = professional, open = list(flags).filter(f => !f.resolved);
  return card(p.name || "Professional", `
    <p>${p.verified ? badge("Verified", "accent") : badge("Unverified / Not on file", "warning")}
    ${p.trade ? badge(p.trade, "secondary") : ""}</p>
    <h4>Why this badge</h4><p>${esc(p.badge_reason || (p.verified ? "Active, insured, no flags." : "We could not verify this professional yet."))}</p>
    ${dl([["License", p.license_number], ["Issuing agency", p.issuing_agency], ["Complaints on file", p.complaints ?? open.length]])}
    ${open.length ? `<ul>${open.map(f => `<li>${badge(f.severity || "Flag", "destructive")} ${esc(f.detail || f.flag_type || "")}</li>`).join("")}</ul>` : ""}`);
}

/* ---------- property (6) + regional/reports/timeline (3) ---------- */
export function CertificationBadge({ score = 0, grade = "", nextLevelAt = null } = {}) {
  const pct = Math.max(0, Math.min(100, Number(score) || 0));
  return card("Property Trust Certification", `<div class="orv-row">${ScoreRing({ score: pct, size: 96, label: grade })}
    <div style="flex:1 1 220px"><p>${badge(grade || "Not certified yet", grade ? "accent" : "outline")}</p>
    <p class="orv-muted">Progress to next level${nextLevelAt ? ` (${pct} of ${esc(nextLevelAt)})` : ""}</p>
    <div class="orv-progress" role="progressbar" aria-label="Progress to next level" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    </div></div>`);
}
export function OwnershipTimeline({ items = [] } = {}) {
  return card("Ownership Timeline", list(items).length
    ? `<ol class="orv-timeline">${items.map(i => `<li>${badge(i.source === "ownership" ? "Ownership" : (i.event_type || "Event"), "secondary")}
        <strong>${esc(i.title)}</strong> <span class="orv-muted">${esc(i.occurred_at || "")}</span>
        ${i.description ? `<p>${esc(i.description)}</p>` : ""}</li>`).join("")}</ol>`
    : empty("No ownership history recorded yet."));
}
export const PropertyAssistant = ({ messages = [] } = {}) => assistantShell({
  title: "Property Assistant", messages,
  prompts: ["When was the roof replaced?", "What warranties are active?", "Show recent repairs"],
  note: "Placeholder — AI document search not yet connected." });
export function PropertyHealthDashboard({ systems = [] } = {}) {
  const tone = { good: "accent", ok: "warning", attention: "destructive", unknown: "outline" };
  return card("Property Health Dashboard", `<div class="orv-grid">${list(systems).map(s =>
    `<div><strong>${esc(s.label)}</strong><p>${badge(s.status || "unknown", tone[s.status] || "outline")}</p>
     <p class="orv-muted orv-small">${esc(s.detail || "")}</p></div>`).join("") || empty("No systems recorded yet.")}</div>`);
}
export function PropertyTrustPlatformCards({ cards = [] } = {}) {
  return card("Property Trust Platform", `<div class="orv-grid">${list(cards).map(c =>
    `<article class="orv-card"><h4>${esc(c.title)}</h4>
     ${c.status ? badge(c.status.label || c.status, c.status.tone === "ok" ? "accent" : c.status.tone === "warn" ? "warning" : "outline") : ""}
     <p>${esc(c.description || "")}</p>${c.href ? btn(`Open ${c.title}`, { href: c.href, variant: "outline" }) : ""}</article>`).join("")}</div>`);
}
export function RegionalIntelligence({ rows = [] } = {}) {
  return card("Regional Intelligence", list(rows).length ? `<dl>${rows.map(r =>
    `<div class="orv-row" style="justify-content:space-between"><dt>${esc(r.label)} ${badge(r.tone === "real" ? "Live" : "Coming soon", r.tone === "real" ? "accent" : "outline")}</dt>
     <dd><strong>${esc(r.value || "—")}</strong></dd></div>`).join("")}</dl>` : empty("Regional data coming soon."));
}
export function RegionalSection({ profile = {}, systems = [], incentives = [] } = {}) {
  return card("Regional Intelligence & Systems", `
    ${dl([["Region", profile.region_classification], ["Climate zone", profile.climate_zone]])}
    <h4>Installed Systems</h4>${list(systems).length ? `<ul>${systems.map(s => `<li>${esc(s.label || s)}</li>`).join("")}</ul>` : empty("No systems recorded.")}
    <h4>Matching Incentives</h4>${list(incentives).length ? `<ul>${incentives.map(i => `<li><strong>${esc(i.title || i)}</strong> ${esc(i.detail || "")}</li>`).join("")}</ul>` : empty("No matching incentives found.")}`);
}
export function ReportsMenu({ propertyId = "" } = {}) {
  return `<details class="orv-menu"><summary class="orv-btn orv-btn--outline" aria-haspopup="true">AI reports ▾</summary>
    <div class="orv-menu__list" data-property-id="${esc(propertyId)}">
      <a href="#" data-action="generate-report">Generate AI report</a>
      <a href="/my-reports">My reports</a></div></details>`;
}
export function HomeTimeline({ property = {}, records = [] } = {}) {
  const sorted = [...list(records)].sort((a, b) => String(b.performed_at || "").localeCompare(String(a.performed_at || "")));
  return card("Home timeline", `
    ${property.address_line ? `<p class="orv-muted">${esc(property.address_line)}${property.year_built ? ` · Built ${esc(property.year_built)}` : ""}</p>` : ""}
    <p>${badge("Newest first", "secondary")}</p>
    ${sorted.length ? `<ol class="orv-timeline">${sorted.map(r => `<li>
      ${badge(r.category || "Record", "secondary")} ${r.verified ? badge("Verified", "accent") : badge("Pending", "warning")}
      <strong>${esc(r.title)}</strong> <span class="orv-muted">${esc(r.performed_at || "")}</span>
      ${r.description ? `<p>${esc(r.description)}</p>` : ""}
      <p class="orv-muted orv-small">${[r.performed_by && `By ${r.performed_by}`, r.cost != null && `$${Number(r.cost).toLocaleString()}`,
        r.attachmentsCount && `${r.attachmentsCount} attachment${r.attachmentsCount === 1 ? "" : "s"}`].filter(Boolean).map(esc).join(" · ")}</p>
      </li>`).join("")}</ol>` : empty("No timeline events yet.")}`);
}

/* ---------- wiring (optional, integrator-owned side effects) ---------- */
export function initOrivazComponents(root = globalThis.document) {
  if (!root?.addEventListener) return () => {};
  const emit = (name, detail, target) =>
    target.dispatchEvent(new CustomEvent(`orivaz:${name}`, { bubbles: true, detail }));
  const onClick = (e) => {
    const el = e.target.closest("[data-action]"); if (!el) return;
    const a = el.dataset.action;
    if (a === "copy") { globalThis.navigator?.clipboard?.writeText(el.dataset.copy || "").catch(() => {}); emit("copied", { value: el.dataset.copy }, el); }
    if (a === "cookie-accept" || a === "cookie-essential") {
      try { localStorage.setItem("orivaz-cookie-consent", a === "cookie-accept" ? "accepted" : "essential"); } catch {}
      el.closest(".orv-cookie")?.remove(); emit("cookie-consent", { choice: a }, el);
    }
    if (["sign-out", "checkout", "generate-report", "assistant-prompt"].includes(a)) emit(a, { label: el.textContent.trim() }, el);
  };
  const onSubmit = (e) => {
    const form = e.target.closest("[data-form]"); if (!form) return;
    e.preventDefault();
    emit(form.dataset.form, { data: Object.fromEntries(new FormData(form)), propertyId: form.dataset.propertyId || "" }, form);
  };
  root.addEventListener("click", onClick); root.addEventListener("submit", onSubmit);
  return () => { root.removeEventListener("click", onClick); root.removeEventListener("submit", onSubmit); };
}
export const openDialog = (id) => document.getElementById(id)?.showModal?.();

/* Registry: 45 app-component files -> export (SectionCards file = 9 exports). */
export const APP_COMPONENTS = Object.freeze([
  "AddRecordDialog","NavLink","PaymentTestModeBanner","ScoreRing","StripeEmbeddedCheckout",
  "AddressSearch","LivingOutlookCard","SectionCards","AiPropertyAssistant","OrivazLogo",
  "BuilderAvailableHomeCard","BuilderBadgeRow","BuilderBrandingCard","BuilderCommunityCard",
  "BuilderFloorPlanCard","BuilderLogoUpload","BuiltBy","CreeksideMarketingBlock",
  "FoundingBuilderSpotlight","ContractorTrustBadge","EnvironmentalSection","HealthScoreCard",
  "RiskBadgeGrid","ErrorBoundary","Footer","Navbar","ProtectedRoute","CookieBanner",
  "EstimateDisclaimer","PropertyMap","BulkCloneDialog","HandoffQRDialog","HomeAssistantChat",
  "WarrantyCenter","PaywallGate","VerifiedProfessionalCard","CertificationBadge",
  "OwnershipTimeline","PropertyAssistant","PropertyHealthDashboard","PropertyTrustPlatformCards",
  "RegionalIntelligence","RegionalSection","ReportsMenu","HomeTimeline"]);
