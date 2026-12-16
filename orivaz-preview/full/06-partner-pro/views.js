// Orivaz Lovable-fidelity wave C — cluster 06 partner/pro (10 pages)
// Owned vanilla JS. No Lovable, no Stripe, no network, no real data.
// All records below are SAMPLE data, labeled as such in every view.
// Billing is a UI stub (labeled) — original itself said "Payments are not
// configured in this build." Checkout wiring is a later, owned-backend step.
"use strict";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SAMPLE = `<p class="sample">Sample data — demo only, not real people or properties.</p>`;

// ---------- pure logic (tested) ----------

// Partner offers: max 10 active per (zip, category); expire 30 days after publish.
function offerExpiresAt(publishedISO) {
  const d = new Date(publishedISO); d.setDate(d.getDate() + 30); return d.toISOString();
}
function activeOffers(offers, nowISO) {
  return offers.filter((o) => o.status === "active" && offerExpiresAt(o.published) > nowISO);
}
function canPostOffer(offers, zip, category, nowISO) {
  const n = activeOffers(offers, nowISO)
    .filter((o) => o.zip === zip && o.category === category).length;
  return { ok: n < 10, activeInSlot: n, cap: 10 };
}

// Certification trust score: Identity&License 30 + Insurance&Bond 25 +
// Workmanship 25 + Education&Recert 20 = 100 (weights from source page).
const TRUST_WEIGHTS = { identityLicense: 30, insuranceBond: 25, workmanship: 25, educationRecert: 20 };
function trustScore(parts) {
  let total = 0;
  for (const [k, max] of Object.entries(TRUST_WEIGHTS))
    total += Math.max(0, Math.min(max, Number(parts[k]) || 0));
  return total;
}
function certTier(score, enrolled) {
  if (!enrolled) return "Not enrolled";
  if (score >= 90) return "Platinum";
  if (score >= 75) return "Gold";
  if (score >= 55) return "Silver";
  if (score >= 30) return "Bronze";
  return "Application started";
}

// Realtor rewards tiers (Bronze→Elite in source).
function realtorTier(points) {
  if (points >= 5000) return "Elite";
  if (points >= 3000) return "Platinum";
  if (points >= 1500) return "Gold";
  if (points >= 500) return "Silver";
  return "Bronze";
}

// Professional network filter (trade + free text), mirrors source behavior.
function filterPros(pros, trade, q) {
  const needle = (q || "").toLowerCase();
  return pros.filter((p) =>
    (trade === "All" || p.trade === trade) &&
    (!needle || [p.name, p.company, p.city, p.state, p.trade].join(" ").toLowerCase().includes(needle)));
}

// Investor portfolio rollup.
function portfolioRollup(properties) {
  const n = properties.length;
  const avg = n ? Math.round(properties.reduce((a, p) => a + p.confidence, 0) / n) : 0;
  return {
    count: n, avgConfidence: avg,
    deferredTotal: properties.reduce((a, p) => a + p.deferred, 0),
    estMonthlyRent: properties.reduce((a, p) => a + p.rent, 0),
  };
}

// Partner billing tiers (prices from source; checkout = stub).
const BILLING_TIERS = [
  { id: "partner_starter_monthly", name: "Starter", price: "$99/mo",
    blurb: "Up to 25 active offers across your approved zip + category combinations.",
    features: ["Marketplace access", "Homeowner acceptance reveals contact"] },
  { id: "partner_growth_monthly", name: "Growth", price: "$299/mo", popular: true,
    blurb: "More zips, more categories, priority placement.",
    features: ["Marketplace access", "Priority marketplace placement", "Homeowner acceptance reveals contact"] },
  { id: "territory", name: "Territory", price: "$999+/mo",
    blurb: "Exclusive coverage and custom volume. Pricing is configured per partner.",
    features: ["Exclusive territory", "Custom volume", "Contact us"] },
];

// ---------- sample data ----------
const SAMPLE_PROS = [
  { id: 1, name: "Sample Roofer", company: "Sample Roofing Co.", trade: "Roofing", city: "Gallatin", state: "TN", badge: "green", rating: 4.9, jobs: 132, license: "TN-SAMPLE-001" },
  { id: 2, name: "Sample Builder", company: "Sample Homes LLC", trade: "Builder", city: "Hendersonville", state: "TN", badge: "green", rating: 4.8, jobs: 64, license: "TN-SAMPLE-002" },
  { id: 3, name: "Sample HVAC Tech", company: "Sample Air", trade: "HVAC", city: "Nashville", state: "TN", badge: "yellow", rating: 4.2, jobs: 41, license: "TN-SAMPLE-003" },
  { id: 4, name: "Sample Inspector", company: "Sample Inspections", trade: "Home Inspector", city: "Murfreesboro", state: "TN", badge: "gray", rating: 0, jobs: 0, license: "—" },
];
const BADGE = { green: "Verified", yellow: "Caution", gray: "Unverified" };
const TRADES = ["All", "Builder", "Roofing", "HVAC", "Plumbing", "Electrical", "Home Inspector"];

const REALTOR_SECTIONS = ["Dashboard", "My Listings", "Certified Listings", "Seller Onboarding",
  "Buyer Reports", "Marketing Center", "Rewards & Incentives", "Business Analytics",
  "Client Relationships", "Education & Certification", "Preferred Partners", "AI Assistant",
  "Profile & Settings"];
const CERTIFIED_CHECKLIST = ["Ownership Verified", "Property History Complete", "Roof Documentation",
  "HVAC Documentation", "Plumbing Documentation", "Electrical Documentation", "Appliance Documentation",
  "Warranty Documents", "Maintenance Records", "Permit Records", "Licensed Contractors Verified",
  "Inspection Reports", "Insurance Claims", "Storm History", "Utility Information",
  "Property Survey", "Closing Documents"];
const SELLER_STEPS = ["Verify homeowner — Confirm ownership via deed or tax record.",
  "Upload documents — Closing docs, deed, surveys.", "Upload warranties — Roof, HVAC, appliances, builder.",
  "Upload permits — Recent renovations and additions.", "Upload inspection reports",
  "Upload maintenance records", "Upload invoices — Improvement & repair invoices.",
  "Upload manuals", "Upload property photos — Interior, exterior, drone.",
  "Complete Orivaz Profile — Final review & publish."];
const PARTNER_CATEGORIES = ["Roofing", "HVAC", "Electrical", "Plumbing", "General Contractor",
  "Painter", "Flooring", "Landscaping", "Pest Control", "Cleaning", "Moving", "Insurance",
  "Mortgage", "Home Inspector", "Title Company", "Solar", "Smart Home"];
const CERT_TABS = ["Dashboard", "My Certification", "Trust Score", "Education", "Directory",
  "Partner Benefits", "Recertification", "Compliance", "Verification"];

// ---------- shared bits ----------
const card = (title, body) => `<section class="card"><h3>${esc(title)}</h3>${body}</section>`;
const stat = (label, value) => `<div class="stat"><div class="stat-v">${esc(value)}</div><div class="stat-l">${esc(label)}</div></div>`;
const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
const head = (title, sub, route, access) =>
  `<header><p class="route">${esc(route)} · ${esc(access)}</p><h2>${esc(title)}</h2><p>${esc(sub)}</p></header>`;

// ---------- the 10 views ----------
const VIEWS = {
  PartnerDashboard() {
    const offers = [
      { title: "Free roof inspection (sample)", zip: "37075", category: "Roofing", status: "active", published: "2026-12-10", responses: 3 },
      { title: "HVAC tune-up $49 (sample)", zip: "37075", category: "HVAC", status: "active", published: "2026-11-20", responses: 1 },
    ];
    return head("Partner dashboard", "Offers, homeowner responses, and the consent-gated marketplace.", "/partner", "partner role") + SAMPLE +
      `<div class="row"><a class="btn" href="#/partner/billing">Billing</a><a class="btn" href="#/partner/offers/new">Post offer</a></div>` +
      card("Account states (all reproduced)",
        list(["No partner account on file → “Ask the admin for an invite.”",
          "Awaiting admin approval → marketplace + posting unlock after approval.",
          "Subscription inactive → “Offer posting is disabled until it's active.” + Choose a plan"])) +
      card("Marketplace", `<p>Consent-gated opportunities for your approved zip + category combos (source RPC: <code>partner_marketplace_for</code>). Contact details reveal only when a homeowner accepts.</p>`) +
      card("Your offers", `<p>Max 10 active per (zip, category). Offers expire 30 days after publish.</p>` +
        offers.map((o) => `<div class="item"><b>${esc(o.title)}</b> — ${esc(o.category)} · ${esc(o.zip)} · ${o.responses} responses · expires ${offerExpiresAt(o.published).slice(0, 10)}</div>`).join("") +
        `<p class="muted">Empty state: “No offers yet.”</p>`);
  },

  PartnerOfferNew() {
    return head("Post a new offer", "30-day expiry. Max 10 active per (zip, category).", "/partner/offers/new", "partner role") + SAMPLE +
      card("Offer details", `<form onsubmit="return false">
        ${["Title", "Description", "CTA text", "Estimated value", "Zip", "System (optional)"]
          .map((f) => `<label>${f}<input name="${esc(f)}" placeholder="Sample"></label>`).join("")}
        <label>Category<select>${PARTNER_CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
        <button class="btn" type="submit">Publish offer (demo — nothing is sent)</button></form>
        <p class="muted">Example from source: “free roof inspection” targeted by category + zip.</p>`);
  },

  PartnerBilling() {
    return head("Billing", "Choose the plan that fits how many opportunities you want to reach.", "/partner/billing", "partner role") + SAMPLE +
      `<p class="stub">⚠️ Billing UI stub — no payment processor connected, nothing can be charged. (The Lovable original also shipped unconfigured: “Payments are not configured in this build.”)</p>` +
      card("Current plan", `<p>No paid plan yet · status: none · renews/cancels date shown here once a real subscription exists.</p>`) +
      `<div class="grid">${BILLING_TIERS.map((t) => card(t.name + (t.popular ? " · Popular" : ""),
        `<p class="price">${esc(t.price)}</p><p>${esc(t.blurb)}</p>${list(t.features)}
         <button class="btn" disabled>Subscribe (stub)</button>`)).join("")}</div>`;
  },

  PartnerClaimInvite() {
    return head("Accept partner invite", "Claim your partner account from an admin invite link.", "/partners/claim/:token", "signed-in") + SAMPLE +
      card("Invite", `<label>Company name<input placeholder="Sample Company LLC"></label>
        <button class="btn" disabled>Accept invite (demo)</button>
        <p class="muted">Wrong email? <a href="#/auth">Sign in differently</a>. Source RPC: <code>accept_partner_invite</code>. Expired/invalid token states reproduced in inventory.</p>`);
  },

  ProfessionalNetwork() {
    const verified = SAMPLE_PROS.filter((p) => p.badge === "green").length;
    const builders = SAMPLE_PROS.filter((p) => p.trade === "Builder").length;
    return head("The Professional Network",
      "Every Orivaz property is supported by a verified network of builders, trades, inspectors, agents, and insurers — license, insurance, and reputation checked.",
      "/network", "signed-in") + SAMPLE +
      `<div class="stats">${stat("Verified pros", verified)}${stat("Builder partners", builders)}${stat("Trades covered", TRADES.length - 1)}${stat("Members", SAMPLE_PROS.length)}</div>` +
      `<div class="row"><input id="pro-q" placeholder="Search name, company, city…" aria-label="Search pros">
       ${TRADES.map((t) => `<button class="chip" data-trade="${esc(t)}">${esc(t)}</button>`).join("")}</div>
       <div class="grid" id="pro-grid">${SAMPLE_PROS.map(proCard).join("")}</div>` +
      card("For Pros — Join the Orivaz Verified Network",
        list(["Verified badge on every property report", "Direct quote requests from homeowners",
          "Workmanship attached to the home's permanent record"]) +
        `<a class="btn" href="#/certification">Apply to join</a>`);
  },

  CertificationCenter() {
    const parts = { identityLicense: 30, insuranceBond: 20, workmanship: 18, educationRecert: 12 };
    const score = trustScore(parts);
    return head("Certification Center", "Four-step path to Platinum: apply, verify compliance, complete CE, earn higher tiers.", "/certification", "signed-in") + SAMPLE +
      `<div class="row">${CERT_TABS.map((t) => `<button class="chip">${esc(t)}</button>`).join("")}</div>` +
      `<div class="stats">${stat("Trust Score", score + " / 100")}${stat("Tier", certTier(score, true))}${stat("CE Hours", "6")}${stat("Verified Docs", "4")}${stat("Recerts due", "1")}</div>` +
      card("How Orivaz calculates the score that powers your tier",
        list([`Identity & License (30) — verified license, identity match, current standing. Sample: ${parts.identityLicense}`,
          `Insurance & Bond (25) — current COI, bond, workers' comp where required. Sample: ${parts.insuranceBond}`,
          `Workmanship (25) — verified work attached to Orivaz properties. Sample: ${parts.workmanship}`,
          `Education & Recert (20) — CE + annual recertification. Sample: ${parts.educationRecert}`])) +
      card("The path", list(["Apply — open your file; we start a Trust Score and verification timeline.",
        "Verify Compliance — license, insurance, bond documents.",
        "Complete Bronze CE — finish core courses to unlock the Bronze badge.",
        "Earn higher tiers — workmanship volume + CE moves you to Silver, Gold, Platinum."])) +
      card("Education Center", `<p>Core curriculum to earn and maintain your tier. Enroll / course-completed states; your enrollments and completion record live under Continuing Ed.</p>`) +
      card("Professional Directory", `<p>Get discovered by Orivaz homeowners and builder partners.</p>`) +
      card("Partner Benefits", `<p>What unlocks at each tier (Bronze → Platinum).</p>`) +
      card("Annual Recertification", `<p>Every year, refresh your verification, CE, and insurance.</p>`) +
      card("Compliance Center", `<p>Document records with issuer + expiry; add-record flow.</p>`) +
      card("Verification Center", `<p>Live activity log of every check Orivaz runs on your record.</p>`) +
      card("My Certification", `<p>Your badge, issuance, and expiration record. Pending state: “Start your application to issue your Orivaz certification record.”</p>`);
  },

  ContractorDashboard() {
    return head("Contractor portal", "Work you've submitted to property records, and its verification status.", "/contractor", "contractor role") + SAMPLE +
      `<div class="row"><a class="btn" href="#/search">Find property to submit</a></div>` +
      card("Submitted work",
        `<div class="item"><b>Roof replacement (sample)</b> — Sample St, Gallatin TN · <span class="badge">Verified</span></div>
         <div class="item"><b>Gutter install (sample)</b> — Sample Ave, Hendersonville TN · <span class="badge">Pending</span></div>
         <p class="muted">Empty state: “No submissions yet. Search for a property and submit completed work.”</p>`);
  },

  RealtorSuccessCenter() {
    const pts = 1840;
    return head("Realtor Success Center", "Welcome back — your Orivaz business at a glance: listings, engagement, and rewards.", "/realtor", "realtor role") + SAMPLE +
      `<nav class="row">${REALTOR_SECTIONS.map((s) => `<button class="chip">${esc(s)}</button>`).join("")}</nav>` +
      `<div class="stats">${stat("Active Listings", 4)}${stat("Certified Listings", 2)}${stat("Buyer Report Views", 87)}${stat("QR Code Scans", 41)}${stat("Reward Points", pts)}${stat("Tier", realtorTier(pts))}</div>` +
      card("Dashboard — follow-ups", list(["Anderson Family — Tomorrow: roof inspection reminder (sample)",
        "Lopez Buyers — Fri: send buyer report (sample)", "Patel Sellers — Next Mon (sample)",
        "Expiring warranties: Anderson HVAC 41 days · Park Place roof 67 days (sample)",
        "Maintenance reminders: gutter cleaning season · Market: median DOM down 12%, inventory up 4% MoM (sample)"])) +
      card("My Listings", `<p>Listing workspace per property: photos/drone/video, permits, warranties, maintenance, inspections, insurance claims, contractor history. Empty state: “No listings yet — find a property and share an Orivaz report to start a new listing workspace.”</p>`) +
      card("Certified Listings — 17-point checklist", list(CERTIFIED_CHECKLIST)) +
      card("Seller Onboarding — 10 steps", `<ol>${SELLER_STEPS.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`) +
      card("Buyer Reports", `<p>Generate/share buyer-confidence reports; views tracked per listing (share_links is the one DB table this page used).</p>`) +
      card("Marketing Center", `<p>QR collateral, share links (copy-link), listing assets.</p>`) +
      card("Rewards & Incentives", `<p>Bronze → Silver → Gold → Platinum → Elite. Badges incl. First Listing, First Certified Home. Sample: ${pts} pts = ${realtorTier(pts)}.</p>`) +
      card("Business Analytics", list(["Active / Shared via Orivaz / Pending / Closed listings",
        "Homeowners invited · Orivaz accounts created", "Buyer report views · QR scans · reports generated",
        "Reward points · repeat clients · referral count"])) +
      card("Client Relationships (CRM)", `<p>Clients, follow-ups, reminders.</p>`) +
      card("Education & Certification — Orivaz Academy", `<p>Courses + certification path for agents.</p>`) +
      card("Preferred Partners", `<p>Marketplace across ${PARTNER_CATEGORIES.length} categories: ${esc(PARTNER_CATEGORIES.join(", "))}.</p>`) +
      card("AI Assistant", `<p>Listing/report assistant (front-end in original; needs owned AI backend — stub).</p>`) +
      card("Profile & Settings", `<p>Agent profile, branding, notification settings.</p>`);
  },

  RealtorDashboard() {
    return head("Realtor dashboard (orphan page)", "Shared-reports list. Superseded by RealtorSuccessCenter and never routed in the Lovable app — reproduced here so nothing is lost; recommend folding into Buyer Reports.", "(no route in original)", "orphan") + SAMPLE +
      `<div class="row"><a class="btn" href="#/search">Find a property to share</a></div>` +
      card("Shared reports",
        `<div class="item"><b>Sample St buyer report</b> — <button class="chip">Copy link</button> <button class="chip">Preview</button></div>
         <p class="muted">Empty state: “No shared reports yet. Open a property and click Share to generate a link.”</p>`);
  },

  InvestorDashboard() {
    const props = [
      { address: "100 Sample St, Gallatin TN", confidence: 82, deferred: 4500, rent: 1850 },
      { address: "200 Sample Ave, Hendersonville TN", confidence: 67, deferred: 12000, rent: 2100 },
      { address: "300 Sample Blvd, Nashville TN", confidence: 91, deferred: 800, rent: 2400 },
    ];
    const r = portfolioRollup(props);
    return head("Investor Dashboard", "Track every property, score, deferred risk, and renewal in one view.", "/investor", "signed-in") + SAMPLE +
      card("Portfolios", `<div class="row"><input placeholder="New portfolio name"><button class="btn" disabled>Create (demo)</button></div>
        <p><b>Sample Portfolio</b></p>
        <div class="stats">${stat("Properties", r.count)}${stat("Avg Confidence", r.avgConfidence)}${stat("Deferred Maint.", "$" + r.deferredTotal.toLocaleString())}${stat("Est. monthly rent", "$" + r.estMonthlyRent.toLocaleString())}</div>
        ${props.map((p) => `<div class="item"><b>${esc(p.address)}</b> — confidence ${p.confidence} · deferred $${p.deferred.toLocaleString()} · rent $${p.rent.toLocaleString()}/mo <a href="#/property/sample">Open</a></div>`).join("")}
        <label>Add property<select><option>Select a property…</option></select></label> <button class="btn" disabled>Add (demo)</button>`);
  },
};

function proCard(p) {
  return `<section class="card"><p class="route">${esc(p.trade)} · ${esc(BADGE[p.badge])}</p>
    <h3>${esc(p.name)}</h3><p>${esc(p.company)} — ${esc(p.city)}, ${esc(p.state)}</p>
    <p>Rating ${p.rating || "—"} · Jobs ${p.jobs} · License: ${esc(p.license)}</p>
    <div class="row"><button class="btn" disabled>Request quote (demo)</button><button class="chip">Profile</button></div></section>`;
}

const PAGES = [
  { name: "PartnerDashboard", route: "/partner", access: "partner", loc: 149 },
  { name: "PartnerOfferNew", route: "/partner/offers/new", access: "partner", loc: 95 },
  { name: "PartnerBilling", route: "/partner/billing", access: "partner", loc: 222 },
  { name: "PartnerClaimInvite", route: "/partners/claim/:token", access: "auth", loc: 64 },
  { name: "ProfessionalNetwork", route: "/network", access: "auth", loc: 223 },
  { name: "CertificationCenter", route: "/certification", access: "auth", loc: 578 },
  { name: "ContractorDashboard", route: "/contractor", access: "contractor", loc: 67 },
  { name: "RealtorSuccessCenter", route: "/realtor", access: "realtor", loc: 1256 },
  { name: "RealtorDashboard", route: null, access: "orphan", loc: 73 },
  { name: "InvestorDashboard", route: "/investor", access: "auth", loc: 171 },
];

function render(name) {
  if (!VIEWS[name]) throw new Error("unknown view: " + name);
  return VIEWS[name]();
}

if (typeof module !== "undefined") module.exports = {
  PAGES, VIEWS, render, offerExpiresAt, activeOffers, canPostOffer,
  trustScore, certTier, realtorTier, filterPros, portfolioRollup,
  BILLING_TIERS, SAMPLE_PROS, REALTOR_SECTIONS, CERTIFIED_CHECKLIST, CERT_TABS,
};
