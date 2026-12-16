// Orivaz cluster 01 — public / auth / legal. Owned vanilla JS, no Lovable/Supabase/Stripe/AI calls.
// Each render*(data) returns an HTML string. Shell wires [data-action] / forms. All sample data labeled.
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const list = (a, f) => (a || []).map(f).join("");
const cards = (a) => `<div class="grid">${list(a, ([t, d]) => `<article class="card"><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`)}</div>`;
const checks = (a) => `<ul class="checks">${list(a, (x) => `<li>✓ ${esc(x)}</li>`)}</ul>`;
const sample = `<p class="sample" role="note">Sample preview — made-up example data. Nothing here is a real home, person, or payment.</p>`;
const nav = `<header class="nav"><a class="brand" href="#/">🏠 Orivaz</a><nav><a href="#/why">Why Orivaz</a><a href="#/search">Search a home</a><a href="#/demo">Sample report</a><a href="#/pricing">Pricing</a><a href="#/auth">Sign in</a><a class="btn" href="#/auth?mode=signup">Get Started</a></nav></header>`;
const foot = `<footer><a href="#/privacy">Privacy</a> · <a href="#/terms">Terms</a> · <a href="#/disclaimer">Disclaimer</a><p>Orivaz — Every Property Has an Origin.</p></footer>`;
const page = (title, body, chrome = true) => `${chrome ? nav : ""}<main class="page" aria-label="${esc(title)}">${body}</main>${chrome ? foot : ""}`;
const field = (id, label, type = "text", extra = "") => `<label for="${id}">${esc(label)}</label><input id="${id}" name="${id}" type="${type}" ${extra}>`;

/* 1 Index — / */
export function renderIndex(d = {}) {
  const feats = [["Verified history", "Every record reviewed and confirmed for accuracy you can trust."],
    ["Contractor-submitted work", "Licensed contractors log completed jobs directly — no more lost receipts."],
    ["Shareable reports", "Realtors make printable PDF reports for buyers in one click."],
    ["Boost home value", "A documented home sells faster and for more. Show buyers exactly what they are getting."]];
  const steps = [["1. Find or add your home", "Type an address. We start its record."], ["2. Add its story", "Repairs, warranties, photos, and papers — all in one place."], ["3. Share or pass it on", "Send a report to a buyer, or hand the record to the next owner."]];
  return page("Home", `
  <section class="hero"><p class="eyebrow">The Digital Operating System for Every Property</p>
    <h1>Your home has a history. Orivaz protects it forever.</h1>
    <p>Verified history, warranties, and maintenance — owned by homeowners, trusted by builders.</p>
    <form data-action="address-search"><label for="addr">Your home address</label>
      <input id="addr" name="address" placeholder="123 Main St, Austin, TX 78701" autocomplete="street-address">
      <button class="btn" type="submit">Get Started</button></form>
    <p><a class="btn ghost" href="#/demo">View Demo Property</a> <a href="#/why">Why Orivaz? →</a></p>${sample}</section>
  <section><h2>The Digital Life of Every Property</h2><h3>What is Orivaz?</h3>
    <p><strong>One Property. One Identity. Built Once. Trusted Forever.</strong></p>
    <p>Everything a home's history should be — for homeowners, realtors, contractors, and the buyers who trust them.</p>${cards(feats)}</section>
  <section><h2>How it works</h2>${cards(steps)}</section>
  <section><h2>For Home Builders &amp; Developers</h2><h3>Become an Orivaz Verified Builder.</h3>
    ${checks(["Certified badge & public profile on yard signs, MLS, and your website", "QR handoff at closing — warranties, manuals, subs, inspections, no login required", "AI Home Assistant included, branded by you — fewer warranty calls", "Differentiate & sell faster — your brand shows up at every resale"])}
    <article class="card passport"><p>Digital Home Passport · Austin, TX · Built 2026 · <span class="badge">Certified</span></p>
      <p>Built by <strong>${esc(d.builder || "Lone Star Homes (sample)")}</strong> · Transferable for life</p>
      ${checks(["HVAC · 10-yr warranty", "Roof · 30-yr warranty", "Appliances · 1-yr warranty", "Foundation · transferable"])}</article>
    <p><a class="btn" href="#/auth?mode=signup&role=builder">Apply for Certification</a> <a href="#/builders/lone-star-homes">See a Certified Builder</a></p></section>
  <section><h2>Built for Real Estate Pros</h2><p>Close them faster.</p>
    ${cards([["Branded Listing Workspace", "Every listing becomes a polished, shareable property profile."],
      ["AI Listing Assistant", "Listing words, social posts, and history summaries in seconds."],
      ["Earn Rewards & Status", "Climb from Bronze to Elite Partner on certified listings and closings."],
      ["Lifetime Client CRM", "Check-ins for warranties, anniversaries, and maintenance."],
      ["Orivaz Verified Badge", "The trust badge buyers recognize and lenders respect."],
      ["Marketing Center", "Flyers, social graphics, and QR codes for every property."]])}
    <h3>Ready to grow your real estate business?</h3><p>Free 30-day Pro trial. No credit card required.</p>
    <p><a class="btn" href="#/realtor">Open Success Center</a> <a href="#/auth?mode=signup&role=realtor">Start Free Trial</a></p></section>`);
}

/* 2 WhyOrivaz — /why */
export function renderWhyOrivaz() {
  const feats = ["Lifetime Property History","Digital Home Binder","Verified Contractor Records","AI Home Health Score","Maintenance Timeline","Insurance Claim History","Builder Documentation","Permit Tracking","Inspection History","Warranty Storage","Storm & Weather History","Climate Risk Analysis","AI Maintenance Suggestions","Property Timeline","Government Property Data","Transferable Record to Next Owner"];
  const rivals = [["Real Estate Sites","Real estate listings, home estimates, sales history","Does not manage the complete life of the home after purchase"],
    ["Contractor Marketplaces","Finding home service contractors","Does not preserve verified property history"],
    ["Home Management Apps","Home maintenance and budgeting","Mostly homeowner-entered data with limited verification"],
    ["Property Data Providers","Enterprise property data","Data provider for businesses, not a homeowner-owned record"]];
  const diff = [["Permanent Property Identity","A secure record that stays with the property forever."],
    ["Verified Contractor Documentation","Invoices, photos, warranties, permits, notes, and completion records."],
    ["AI That Understands the Home","Condition, maintenance, risk, warranties, repairs, and future needs."],
    ["Insurance & Storm Intelligence","Claims, hail, wind, flood, tornado, and weather risk."],
    ["Builder Portal","Warranties, manuals, materials, plans, and finish schedules at handoff."],
    ["Government & Permit Integration","Public data, permits, inspections, tax assessor, and property lines."],
    ["Transferable Home Record","When the home sells, the verified record goes to the next owner."]];
  const road = [["Phase 1 · Digital Home Records","Homeowner portal, photos, documents, warranty vault, maintenance, AI organization."],
    ["Phase 2 · Verified Documentation","Contractor + builder portals, inspections, permits, AI verification."],
    ["Phase 3 · Property Intelligence","Health score, storm history, climate risk, insurance, predictive maintenance."],
    ["Phase 4 · Transaction Platform","Buyer/seller portals, disclosures, transfer, AI buying assistant, mortgage."],
    ["Phase 5 · National Property Network","Government, insurance, utility, lender integrations and an API platform."]];
  return page("Why Orivaz", `
  <section class="hero"><h1>Every Home Deserves an Orivaz Record</h1><p>The Operating System for Home Ownership</p>
    <p><a class="btn" href="#comparison">View Competitive Advantage</a> <a href="#ecosystem">Explore Orivaz Ecosystem</a></p></section>
  <section id="comparison"><h2>Orivaz vs. Traditional Platforms</h2>
    <p>A side-by-side look at what existing tools cover — and where Orivaz goes further. ● Full coverage · ◐ Partial · ○ Not supported</p>
    <table><thead><tr><th>Feature</th><th>Orivaz</th><th>Others</th></tr></thead>
    <tbody>${list(feats, (f) => `<tr><td>${esc(f)}</td><td>● Full</td><td>◐ / ○</td></tr>`)}</tbody></table>
    <h3>Current Market Competitors</h3>
    <table><thead><tr><th>Competitor</th><th>Focus</th><th>Gap</th></tr></thead>
    <tbody>${list(rivals, (r) => `<tr>${list(r, (c) => `<td>${esc(c)}</td>`)}</tr>`)}</tbody></table></section>
  <section><h2>What Makes Orivaz Different</h2><p>The capabilities that turn a property into a verified, lifelong digital asset.</p>${cards(diff)}</section>
  <section id="ecosystem"><h2>One Property. Every Stakeholder Connected.</h2>
    <p><strong>Orivaz Property Record</strong> — the single source of truth for every home: homeowner, builder, contractor, realtor, insurer, and next owner.</p>
    <h3>The Record Never Resets</h3><ol>${list(["Land Development","Certificate of Occupancy","First Owner","Maintenance History","Roof Replacement","HVAC Installation","Insurance Claim","Kitchen Remodel","Home Sale","Next Owner","Future Improvements"], (x) => `<li>${esc(x)}</li>`)}</ol>
    <h3>AI Intelligence</h3>${checks(["Home Health Score","Maintenance Forecasting","Repair Recommendations","Component Life Expectancy","Insurance Risk Analysis","Climate Risk Monitoring","Code Compliance Assistance","Renovation Planning","Cost Forecasting","Home Value Insights"])}</section>
  <section><h2>Orivaz Growth Roadmap</h2><p>A staged path from homeowner records to a national property network.</p>${cards(road)}</section>
  <section><h2>Orivaz Is More Than a Real Estate App</h2>
    <p><a class="btn" href="#/auth?mode=signup">Start Building Your Orivaz Record</a>
    <a href="#/auth?mode=signup&role=builder">Builders</a> · <a href="#/auth?mode=signup&role=contractor">Contractors</a></p></section>`);
}

/* 3 Auth — /auth */
export function renderAuth(d = {}) {
  const mode = d.mode === "signup" ? "signup" : "signin", role = d.role || "homeowner";
  return page("Sign in", `<section class="auth"><h1>Orivaz</h1>${d.verify ? `<p class="alert">Verify your email to continue — check your inbox for the link we sent.</p>` : ""}
  <div role="tablist"><a role="tab" aria-selected="${mode === "signin"}" href="#/auth">Sign in</a>
  <a role="tab" aria-selected="${mode === "signup"}" href="#/auth?mode=signup">Create account</a></div>
  ${mode === "signin" ? `<form data-action="signin">${field("e", "Email", "email", "required autocomplete=email")}
    ${field("p", "Password", "password", "required autocomplete=current-password")}
    <p><a href="#/forgot-password">Forgot password?</a></p><button class="btn">Sign in</button></form>`
  : `<form data-action="signup">${field("n", "Full name", "text", "required autocomplete=name")}
    ${field("se", "Email", "email", "required autocomplete=email")}
    ${field("sp", "Password (at least 8 characters)", "password", "required minlength=8 autocomplete=new-password")}
    <fieldset><legend>I am a…</legend>${list(["homeowner", "realtor", "contractor", "builder"], (r) =>
      `<label><input type="radio" name="role" value="${r}" ${r === role ? "checked" : ""}> ${r}</label>`)}</fieldset>
    <button class="btn">Create account</button></form>`}
  <button data-action="google-signin">Continue with Google</button>
  <p>By continuing you agree to our <a href="#/terms">Terms</a> and <a href="#/privacy">Privacy Policy</a>.</p>
  <p class="sample">Preview only — no account is created and no password is sent anywhere.</p></section>`, false);
}

/* 4–5 password */
export function renderForgotPassword(d = {}) {
  return page("Forgot password", `<section class="auth"><h1>Orivaz</h1>${d.sent
    ? `<h2>Check your inbox</h2><p>If that email has an account, a reset link is on its way.</p>`
    : `<h2>Reset your password</h2><p>Enter the email you signed up with and we'll send a reset link.</p>
       <form data-action="forgot">${field("email", "Email", "email", "required")}<button class="btn">Send reset link</button></form>`}
  <p><a href="#/auth">Back to sign in</a></p></section>`, false);
}
export function renderResetPassword(d = {}) {
  return page("Choose a new password", `<section class="auth"><h1>Orivaz</h1><h2>Choose a new password</h2>
  ${d.invalid ? `<p class="alert">This reset link is no longer valid. <a href="#/forgot-password">Ask for a new one</a>.</p>` : ""}
  <form data-action="reset">${field("np", "New password", "password", "required minlength=8 autocomplete=new-password")}
  ${field("cp", "Confirm password", "password", "required autocomplete=new-password")}
  <button class="btn">Save new password</button></form><p><a href="#/">Home</a></p></section>`, false);
}

/* 6–8 legal (plain-English rendering of source sections; lawyer review before real use) */
const legal = (title, intro, secs, contact) => page(title, `<article class="legal"><h1>${esc(title)}</h1>
  <p>${esc(intro)}</p><p class="muted">Last updated: shown at publish time in the original.</p>
  ${list(secs, ([h, b], i) => `<h2>${i + 1}. ${esc(h)}</h2><p>${esc(b)}</p>`)}
  <p>Questions: <a href="mailto:${esc(contact)}">${esc(contact)}</a></p></article>`);
export const renderPrivacy = () => legal("Privacy Policy",
  "How Orivaz collects, uses, and protects information about you and your property.",
  [["Information we collect", "Account information, property information, estate-planning records, payment information, and usage data."],
   ["How we use information", "To provide the Service (account, reports, records), secure it (abuse, rate limits, fraud), improve it in aggregate, and communicate about your account."],
   ["How we share information", "Only with subprocessors who run the Service, people you authorize, and legal authorities when required. We do not sell personal information."],
   ["Data retention", "Kept while your account and property record are active, then deleted or anonymized per policy."],
   ["Your rights", "Access, correct, export, or delete your information; contact us to exercise these rights."],
   ["Security", "Encryption in transit, access controls, and monitoring. No system is perfect — use a strong, unique password."],
   ["Cookies", "Used to keep you signed in and understand aggregate usage."],
   ["Children", "Orivaz is for adults; we do not knowingly collect children's data."],
   ["Changes", "We will post changes here and note the new date."],
   ["Contact", "Reach the privacy team below."]], "privacy@orivaz.com");
export const renderTerms = () => legal("Terms of Service",
  "The terms governing your use of the Orivaz property intelligence service.",
  [["Eligibility and accounts", "You must be old enough to form a contract and keep your account details accurate and secure."],
   ["Your content", "You own what you upload; you grant Orivaz a license to store and display it to run the Service."],
   ["Acceptable use", "You agree not to misuse the Service, scrape or harvest data at volume without written permission, upload illegal or infringing content, or impersonate or defraud anyone."],
   ["Payments", "Paid plans bill as shown at checkout; cancel anytime to stop future billing."],
   ["Informational use only — no professional advice", "Reports inform; they do not replace a licensed inspector, appraiser, attorney, or contractor."],
   ["No warranty", "The Service is provided “as is” without warranties of any kind."],
   ["Limitation of liability", "To the extent allowed by law, Orivaz's liability is limited as stated in the full terms."],
   ["Termination", "You may stop anytime; we may suspend accounts that break these Terms."],
   ["Changes", "We may modify these Terms; continued use after changes means acceptance."],
   ["Governing law", "These Terms are governed by the laws of the State of Delaware, USA."],
   ["Contact", "Reach the legal team below."]], "legal@orivaz.com");
export function renderDisclaimer() {
  return page("Disclaimer", `<article class="legal"><h1>Disclaimer</h1>
  ${cards([["Informational use only.", "Orivaz provides property information for informational purposes only."],
    ["Not professional advice.", "Nothing here replaces a licensed inspector, appraiser, attorney, insurer, or contractor."],
    ["Modeled and third-party data.", "Scores and estimates are modeled from records that may be incomplete or out of date."],
    ["No warranty.", "Information is provided “as is,” without warranty of accuracy or completeness."],
    ["Your responsibility.", "Verify important facts yourself before buying, selling, insuring, or repairing a home."]])}
  <p>See also our <a href="#/terms">Terms of Service</a> and <a href="#/privacy">Privacy Policy</a>.</p></article>`);
}

/* 9–10 status */
export const renderUnauthorized = () => page("No access", `<section class="center"><p aria-hidden="true">🔒</p>
  <h1>You don't have access</h1><p>This page is for a different kind of account. If you think that's a mistake, sign in with the right email.</p>
  <p><a class="btn" href="#/dashboard">Back to dashboard</a> <a href="#/auth">Sign in</a></p></section>`, false);
export const renderNotFound = (d = {}) => page("Page not found", `<section class="center"><h1>404</h1>
  <h2>Oops! Page not found</h2><p>We couldn't find ${d.path ? `<code>${esc(d.path)}</code>` : "that page"}. It may have moved.</p>
  <p><a class="btn" href="#/">Return to Home</a></p></section>`, false);

/* 11 Pricing — /pricing */
export function renderPricing(d = {}) {
  const yearly = d.interval === "year";
  const rows = [["Address search & basic property facts", 1, 1], ["Property map & home history timeline", 1, 1],
    ["Full risk breakdown & system scores", 0, 1], ["Professional fraud-check details", 0, 1],
    ["Downloadable PDF reports", 0, 1], ["Unlimited saved reports", 0, 1]];
  const cell = (v) => v ? "✓ Included" : "—";
  return page("Pricing", `<section><h1>Pricing</h1><p>Start free. Upgrade when you need the full report.</p>
  <p>Simple plans for homeowners, builders, contractors, and realtors.</p>
  <p role="group" aria-label="Billing period"><a href="#/pricing?interval=month" aria-pressed="${!yearly}">Monthly</a>
  <a href="#/pricing?interval=year" aria-pressed="${yearly}">Yearly · save 17%</a></p>
  <div class="grid">
   <article class="card"><h2>Free</h2><p class="price">$0<span>/mo</span></p><p>Browse, search, and preview reports.</p>
     <a class="btn ghost" href="#/search">Search a property</a></article>
   <article class="card"><p class="badge">Most popular</p><h2>Orivaz Pro</h2>
     <p class="price">${yearly ? "$190" : "$19"}<span>/${yearly ? "yr" : "mo"}</span></p>
     <p>Everything you need to evaluate a home.</p>
     ${d.isPro ? `<p>You're on Pro</p>` : d.signedIn
       ? `<button class="btn" data-action="checkout" data-price="${yearly ? "pro_yearly" : "pro_monthly"}">Upgrade to Pro</button>`
       : `<a class="btn" href="#/auth">Sign in to upgrade</a>`}</article></div>
  <table><thead><tr><th>What's included</th><th>Free</th><th>Pro</th></tr></thead>
  <tbody>${list(rows, (r) => `<tr><td>${esc(r[0])}</td><td>${cell(r[1])}</td><td>${cell(r[2])}</td></tr>`)}</tbody></table>
  <dialog data-checkout><h2>Complete your purchase</h2><p>Checkout opens here in the live product. This preview never takes a card.</p></dialog>
  ${sample}</section>`);
}

/* 12 CheckoutReturn — /checkout/return */
export function renderCheckoutReturn(d = {}) {
  const ok = d.status !== "pending";
  return page("Checkout", `<section class="center"><p aria-hidden="true">${ok ? "✅" : "⏳"}</p>
  <h1>${ok ? "Payment complete" : "Confirming your payment…"}</h1>
  <p>${ok ? "Welcome to Orivaz Pro. Your full reports are unlocked." : "This can take a few seconds. Don't pay again — refresh in a moment."}</p>
  <p><a class="btn" href="#/dashboard">Go to dashboard</a> <a href="#/search">Search a property</a></p>${sample}</section>`);
}

/* 13 PropertySearch — /search (source table: properties) */
export function renderPropertySearch(d = {}) {
  const results = d.results || [{ id: "sample-1", address: "1428 Maple Ridge Lane (sample)", city: "Austin", state: "TX", zip: "78704", year: 2008 }];
  return page("Search", `<section><h1>Find a home's story</h1><p>Search by address, city, or ZIP.</p>
  <form data-action="search"><label for="q">Address, city, or ZIP</label>
    <input id="q" name="q" value="${esc(d.q || "")}" placeholder="123 Main St, Austin, 78701…">
    <button class="btn">Search</button></form>
  <button data-action="open-add">Add property</button>${sample}
  ${results.length ? `<ul class="results">${list(results, (p) => `<li><a href="#/property/${esc(p.id)}">${esc(p.address)}</a>
      — ${esc(p.city)}, ${esc(p.state)} ${esc(p.zip)}${p.year ? ` · Built ${esc(p.year)}` : ""}</li>`)}</ul>`
    : `<h2>No properties found</h2><p>Be the first — add this property to start its history.</p>`}
  <dialog data-add><form data-action="add-property"><h2>Add a property</h2>
    ${field("street", "Street address", "text", "required")}${field("city", "City", "text", "required")}
    ${field("state", "State", "text", "required maxlength=2")}${field("zip", "ZIP", "text", "required inputmode=numeric")}
    ${field("year", "Year built", "number")}${field("sqft", "Sq ft", "number")}
    ${field("beds", "Beds", "number")}${field("baths", "Baths", "number")}
    ${field("type", "Property type", "text", 'placeholder="Single family, condo…"')}
    <button class="btn">Create property</button></form></dialog></section>`);
}

/* 14 DemoReport — /demo (fictional source data, kept + labeled) */
export function renderDemoReport() {
  const recs = [["Full kitchen remodel", "2024-08-12", 38500, "Hilltop Renovations LLC", "Custom shaker cabinetry, quartz counters, stainless appliances, permitted."],
    ["Roof replacement — architectural shingles", "2024-03-22", 14200, "Lone Star Roofing", "Full tear-off, GAF Timberline HDZ, 25-year transferable warranty."],
    ["HVAC service & coil cleaning", "2024-06-04", 385, "Cool Breeze HVAC", "Annual tune-up; capacitor replaced."],
    ["Tankless water heater — 12yr warranty registered", "2023-11-09", 4100, "Austin Plumbing Co.", "Rinnai RU199iN; warranty transfers with sale."],
    ["Pre-listing home inspection", "2025-01-18", 525, "Capital Inspections", "4-point inspection; minor items addressed."],
    ["Foundation drainage correction", "2023-05-30", 6800, "Texas Foundation Pros", "French drain; engineer-approved scope."]];
  const spend = recs.reduce((s, r) => s + r[2], 0);
  return page("Sample report", `<p class="alert">You're viewing a sample report. All data is fictional.
    <a class="btn" href="#/auth?mode=signup">Create My Report</a> <a href="#/auth?mode=signup&role=realtor">Realtor Pro Trial</a></p>
  <section><p>Orivaz Property Report · <span class="badge">Verified history</span> <span class="badge">Warranties on file</span> <span class="badge">Move-in ready</span></p>
  <h1>1428 Maple Ridge Lane</h1><p>📍 Austin, TX 78704 · Single Family (sample)</p>
  <table><tbody>${list([["Year built", 2008], ["Square feet", "2,480"], ["Beds / Baths", "4 / 3"],
    ["Total records", recs.length], ["Documented spend", "$" + spend.toLocaleString("en-US")]],
    (r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`)}</tbody></table>
  <h2>Home health &amp; risk</h2><p>Health score and risk badges are computed from the records below in the live product (roof, HVAC, foundation, inspection recency). Sample only — not a real rating.</p>
  <h2>History timeline</h2><ol>${list(recs, (r) => `<li><strong>${esc(r[0])}</strong> · ${esc(r[1])} · $${r[2].toLocaleString("en-US")} · ${esc(r[3])} ✓ verified<br>${esc(r[4])}</li>`)}</ol>
  <h2>Ready to build your own Orivaz Property Report?</h2>
  <p><a class="btn" href="#/auth?mode=signup">Create My Report</a></p></section>`);
}

/* 15 ClaimProperty — /claim/:token (source: property_invites + claim_property_invite RPC) */
export function renderClaimProperty(d = {}) {
  const state = d.state || "verify";
  const body = {
    verify: `<p aria-busy="true">Verifying invite…</p>`,
    signin: `<p>You need to be signed in with the email this invite was sent to.</p><a class="btn" href="#/auth">Sign in to continue</a>`,
    ready: `<p>Signed in as <strong>${esc(d.email || "you@example.com (sample)")}</strong></p>
      <p>Property: <strong>${esc(d.address || "Sample home")}</strong></p>
      <button class="btn" data-action="claim" data-token="${esc(d.token || "")}">Accept and claim property</button>`,
    working: `<p aria-busy="true">Transferring ownership…</p>`,
    done: `<p>🎉 You now own <strong>${esc(d.address || "your property")}</strong>.</p>
      <a class="btn" href="#/property/${esc(d.propertyId || "sample")}">Open my property</a>`,
    error: `<p class="alert">${esc(d.error || "This invite link is invalid or already used. Ask your builder for a new one.")}</p>`,
  }[state] || "";
  return page("Claim your property", `<section class="center"><h1>Claim your property</h1>
  <p>Your builder has invited you to take ownership of a property on Orivaz.</p>${body}${sample}</section>`);
}

/* 16 BeginnerGuide — /home/:token (new-build handoff; source tables in INVENTORY.md) */
export function renderBeginnerGuide(d = {}) {
  if (d.notFound) return page("Guide", `<section class="center"><h1>Handoff link not found.</h1>
    <p>Check the QR code or link from your builder, or ask them to resend it.</p></section>`, false);
  const guide = d.guide || [["Your first week", "Find the water shutoff, breaker box, and HVAC filter. Take a photo of each."],
    ["Keep warranties safe", "Every warranty and manual lives in the Warranties tab — no paper folder to lose."],
    ["When something breaks", "Check the Emergency tab first, then your builder's contact below."]];
  const timeline = d.timeline || [["Build started", ""], ["Certificate of Occupancy", ""], ["Handed off to you", ""]];
  const docs = d.documents || [];
  return page("Homeowner guide", `<section><p class="eyebrow">New Build History · Homeowner Guide</p>
  <h1>${esc(d.address || "Your new home (sample)")}</h1>
  <p>Built by ${d.builderSlug ? `<a href="#/builders/${esc(d.builderSlug)}">${esc(d.builder || "your builder")}</a>` : esc(d.builder || "your builder (sample)")}</p>${sample}
  <div role="tablist">${list(["Move-in & systems", "Warranties", "Timeline", "Documents", "AI Assistant", "Emergency"],
    (t, i) => `<button role="tab" aria-selected="${i === 0}" data-tab="${esc(t)}">${esc(t)}</button>`)}</div>
  <section data-panel="guide"><h2>Move-in &amp; systems</h2>${cards(guide)}</section>
  <section data-panel="warranties"><h2>Warranties</h2><p>Roof, HVAC, appliances, and foundation warranties with end dates and who to call.</p></section>
  <section data-panel="timeline"><h2>Timeline</h2>${timeline.length
    ? `<ol>${list(timeline, (e) => `<li><strong>${esc(e[0])}</strong>${e[1] ? ` · ${esc(e[1])}` : ""}</li>`)}</ol>`
    : `<p>No timeline events yet.</p>`}</section>
  <section data-panel="documents"><h2>Documents</h2>${docs.length
    ? `<ul>${list(docs, (x) => `<li>${esc(x.name || x)} <a href="${esc(x.url || "#")}">Open</a></li>`)}</ul>`
    : `<p>No documents yet.</p>`}</section>
  <section data-panel="assistant"><h2>AI Assistant</h2>
    <form data-action="ask-home"><label for="ask">Ask about your home</label>
    <input id="ask" placeholder="Where is my water shutoff?"><button class="btn">Ask</button></form>
    <p class="muted">Answers come from your home's own record in the live product.</p></section>
  <section data-panel="emergency"><h2>Emergency</h2>
    ${checks(["Water leak: shut off the main valve, then call your builder", "No heat/AC: check breaker + filter before calling", "Gas smell: leave, then call 911 / gas company"])}
    <h3>Builder contact</h3><p>${esc(d.builderContact || "Builder name, phone, and email appear here (sample).")}</p></section>
  </section>`, false);
}

/* 17 AddressReport — /report/:id (source: reports + report_sections) */
export function renderAddressReport(d = {}) {
  if (d.notFound) return page("Report", `<section class="center"><h1>Report not found.</h1>
    <p><a class="btn" href="#/">Back home</a></p></section>`);
  const tabs = ["Overview", "Taxes", "Schools", "Risk", "Amenities", "Utilities", "Civic", "Voting"];
  const sections = d.sections || tabs.map((t) => [t, `Sample ${t.toLowerCase()} details for this address appear here.`]);
  return page("Address report", `<section><p>Address report</p>
  <h1>${esc(d.address || "Sample address")}</h1><p>${esc(d.cityLine || "City, ST ZIP (sample)")}</p>${sample}
  <p><button data-action="print">Print / PDF</button>
  ${d.signedIn ? `<button data-action="save-report">${d.saved ? "Saved to your account" : "Save to my account"}</button>` : ""}</p>
  <div role="tablist">${list(tabs, (t, i) => `<button role="tab" aria-selected="${i === 0}" data-tab="${esc(t)}">${esc(t)}</button>`)}</div>
  ${list(sections, ([t, b]) => `<section data-panel="${esc(t)}" class="${!d.signedIn && t !== "Overview" ? "locked" : ""}">
     <h2>${esc(t)}</h2><p>${esc(b)}</p></section>`)}
  ${d.signedIn ? "" : `<section class="cta"><h2>Sign in to unlock the full report</h2>
    <p>Free — see neighborhood, risk, schools, and market details for this address.</p>
    <a class="btn" href="#/auth?mode=signup">Create free account</a></section>`}
  </section>`);
}

export const ROUTES = [
  ["/", "Index", renderIndex], ["/why", "WhyOrivaz", renderWhyOrivaz], ["/auth", "Auth", renderAuth],
  ["/forgot-password", "ForgotPassword", renderForgotPassword], ["/reset-password", "ResetPassword", renderResetPassword],
  ["/privacy", "Privacy", renderPrivacy], ["/terms", "Terms", renderTerms], ["/disclaimer", "Disclaimer", renderDisclaimer],
  ["/unauthorized", "Unauthorized", renderUnauthorized], ["*", "NotFound", renderNotFound],
  ["/pricing", "Pricing", renderPricing], ["/checkout/return", "CheckoutReturn", renderCheckoutReturn],
  ["/search", "PropertySearch", renderPropertySearch], ["/demo", "DemoReport", renderDemoReport],
  ["/claim/:token", "ClaimProperty", renderClaimProperty], ["/home/:token", "BeginnerGuide", renderBeginnerGuide],
  ["/report/:id", "AddressReport", renderAddressReport],
];
export default ROUTES;
