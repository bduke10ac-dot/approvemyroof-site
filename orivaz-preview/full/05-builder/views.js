// Orivaz Lovable-fidelity wave C — cluster 05-builder (17 pages).
// Owned code, framework-free: every view is a pure function returning an HTML
// string. No Lovable/Supabase/network dependence; all data below is SAMPLE.
// Pricing truth: first 10 homes free, then $149/home; homeowner core free
// for life; 939 paid homes = $100k profit (internal math, see README).

export const PRICING = Object.freeze({
  freeHomes: 10,
  perHome: 149,
  homeownerCore: "free for life",
  paidHomesFor100kProfit: 939,
});
export const pricingLine = () =>
  `First ${PRICING.freeHomes} homes free, then $${PRICING.perHome}/home. Homeowner core is ${PRICING.homeownerCore}.`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const card = (title, body, sub = "") =>
  `<section class="card"><h2>${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}${body}</section>`;
const stats = (rows) =>
  `<div class="stats">${rows.map(([k, v]) => `<div class="stat"><strong>${esc(v)}</strong><span>${esc(k)}</span></div>`).join("")}</div>`;
const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
const table = (head, rows) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const field = (label, value = "", type = "text") =>
  `<label class="field"><span>${esc(label)}</span><input type="${type}" value="${esc(value)}" data-field="${esc(label)}"></label>`;
const fields = (pairs) => `<div class="grid">${pairs.map(([l, v, t]) => field(l, v, t)).join("")}</div>`;
const btn = (label, action) => `<button type="button" data-action="${esc(action)}">${esc(label)}</button>`;
const badge = (t) => `<span class="badge">${esc(t)}</span>`;
const progress = (pct, label) =>
  `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i style="width:${pct}%"></i></div><p class="sub">${esc(label)} — ${pct}%</p>`;
const page = (title, sub, body) =>
  `<main class="orivaz-builder"><p class="sample">Sample data — no real homes, people, or payments.</p><h1>${esc(title)}</h1><p class="lede">${esc(sub)}</p>${body}</main>`;

// ---- Sample dataset (fictional) ----
export const SAMPLE = Object.freeze({
  builder: { name: "Demo Builder Co.", slug: "demo-builder", founding: "#001 (sample)", years: 24, license: "TN-000000 (sample)", insurance: "Sample Mutual", verifiedSince: "2026", areas: ["Spring Hill, TN", "Columbia, TN", "Franklin, TN"] },
  communities: [
    { id: "bellsford", name: "Bellsford Landing (sample)", city: "Spring Hill, TN", amenities: "Walking trails, playground, open green space", schools: "Maury County Public Schools", hoa: "$65/mo (sample)", utilities: { Electric: "Sample Electric Co-op", Water: "City water", Gas: "Sample Gas", Internet: "Fiber available" } },
    { id: "harvest", name: "Harvest Grove (sample)", city: "Columbia, TN", amenities: "Pool, clubhouse, dog park", schools: "Maury County Public Schools", hoa: "$80/mo (sample)", utilities: { Electric: "Sample Electric Co-op", Water: "City water", Gas: "Propane", Internet: "Cable + fiber" } },
  ],
  plans: [
    { id: "magnolia", name: "The Magnolia", style: "Craftsman", sqft: 2140, beds: 4, baths: 2.5, garage: "2-car", features: "Quartz counters, LVP flooring, smart thermostat" },
    { id: "juniper", name: "The Juniper", style: "Farmhouse", sqft: 1785, beds: 3, baths: 2, garage: "2-car", features: "Tankless water heater, LED lighting, covered porch" },
  ],
  homes: [
    { id: "lot-12", address: "120 Sample Meadow Ln", lot: "12", parcel: "000-00.00 (sample)", plan: "The Magnolia", community: "Bellsford Landing (sample)", status: "Under construction", homeowner: "Sample Buyer A", phase: "Framing" },
    { id: "lot-13", address: "124 Sample Meadow Ln", lot: "13", parcel: "000-00.01 (sample)", plan: "The Juniper", community: "Bellsford Landing (sample)", status: "Ready for handoff", homeowner: "Sample Buyer B", phase: "Final walkthrough" },
    { id: "lot-14", address: "128 Sample Meadow Ln", lot: "14", parcel: "000-00.02 (sample)", plan: "The Magnolia", community: "Harvest Grove (sample)", status: "Handed off", homeowner: "Sample Buyer C", phase: "Homeowner handoff" },
    { id: "lot-15", address: "132 Sample Meadow Ln", lot: "15", parcel: "000-00.03 (sample)", plan: "The Juniper", community: "Harvest Grove (sample)", status: "Draft", homeowner: "—", phase: "Lot preparation" },
  ],
  templates: [
    { id: "tpl-magnolia", name: "The Magnolia — Bellsford", kind: "Model / Floor plan", homes: 14 },
    { id: "tpl-juniper", name: "The Juniper — Harvest Grove", kind: "Model / Floor plan", homes: 9 },
    { id: "tpl-series", name: "Heritage Series", kind: "Series", homes: 3 },
  ],
  stages: ["Lot preparation", "Foundation", "Framing", "Roofing", "Windows and doors", "Rough plumbing", "Rough electrical", "HVAC rough-in", "Insulation", "Drywall", "Cabinets", "Countertops", "Flooring", "Paint", "Landscaping", "Final inspection", "Final walkthrough", "Homeowner handoff"],
  subs: [
    { company: "Sample Framing LLC", trade: "Framing", contact: "Sam Sample", phone: "555-0100", license: "TN-SAMPLE", warrantyMonths: 12 },
    { company: "Sample HVAC Co.", trade: "HVAC", contact: "Pat Sample", phone: "555-0101", license: "TN-SAMPLE", warrantyMonths: 24 },
    { company: "Sample Roofing Inc.", trade: "Roofing", contact: "Jo Sample", phone: "555-0102", license: "TN-SAMPLE", warrantyMonths: 60 },
  ],
  warranties: [
    { title: "Structural warranty", type: "structural", issuer: "Demo Builder Co.", years: 10 },
    { title: "Workmanship coverage", type: "workmanship", issuer: "Demo Builder Co.", years: 1 },
    { title: "HVAC manufacturer warranty", type: "systems", issuer: "Sample HVAC Co.", years: 10 },
    { title: "Roof shingle warranty", type: "manufacturer", issuer: "Sample Roofing Inc.", years: 25 },
  ],
  docs: ["Plat map", "Plot plan", "Survey", "HOA documents", "Covenants", "Design guidelines", "Community map", "Final walkthrough documents"],
  referrals: [
    { name: "Sample Homes LLC", region: "Middle Tennessee", status: "Invited" },
    { name: "Example Builders Inc.", region: "North Alabama", status: "Joined — first 10 homes free" },
  ],
});
const B = SAMPLE;

// ---- 1. BuilderProgram /builders (public) ----
export function BuilderProgram() {
  return page("Orivaz Builder Program", "Give every new home a verified digital record from day one.",
    `${btn("Join the Builder Program", "join")} ${btn("See Founding Builder #001 →", "founding")}
     ${card("What the Builder Program is", `<p>Every home you build ships with its construction history, warranties, documents, and maintenance plan in one verified digital record the homeowner keeps for life — and transfers to the next owner.</p>`)}
     ${card("Benefits for homeowners", list(["Verified digital record from day one", "All warranties in one place", "Construction history with photos", "Maintenance reminders tied to the home", "Easy transfer to the next owner", `Homeowner core is ${PRICING.homeownerCore}`]))}
     ${card("Benefits for builders", list(["Orivaz Verified Builder badge", "Reduced warranty inquiries", "Marketing block for every listing", "Bulk-clone home records per lot", "Founding Builder Spotlight", "QR handoff at closing — passport loads instantly, no login required"]))}
     ${card("Pricing", `<p><strong>${esc(pricingLine())}</strong></p><p class="sub">No per-seat fees for your team. You pay per documented home after your first ${PRICING.freeHomes} free.</p>`)}
     ${card("Founding Builder Spotlight", `<p>${esc(B.builder.name)} — Founding Builder ${esc(B.builder.founding)} (sample profile).</p>${btn("View Builder Profile", "profile")}`)}
     ${card("Ready to join?", `<p>Become an Orivaz Verified Builder and start delivering homes with verified digital records.</p>${btn("Join the Builder Program", "join")}`)}`);
}

// ---- 2. BuilderProfile /builders/:slug (public) ----
export function BuilderProfile() {
  return page(B.builder.name, `Orivaz Verified Builder · Founding Builder ${B.builder.founding}`,
    `${stats([["Certified homes", 26], ["Communities", B.communities.length], ["Floor plans", B.plans.length], ["Years in business", B.builder.years]])}
     ${card("Credentials", list([`License: ${B.builder.license}`, `Insurance: ${B.builder.insurance}`, `Orivaz Verified since: ${B.builder.verifiedSince}`, `Service areas: ${B.builder.areas.join(", ")}`]))}
     ${card("Communities", B.communities.map((c) => `<article><h3>${esc(c.name)}</h3><p>${esc(c.city)} — Explore amenities, floor plans, and available homes.</p>${btn("View community", "community:" + c.id)}</article>`).join(""))}
     ${card("Floor plans", table(["Plan", "Style", "Sq ft", "Beds", "Baths", "Garage"], B.plans.map((p) => [p.name, p.style, p.sqft, p.beds, p.baths, p.garage])))}
     ${card("Demo homes", table(["Address", "Plan", "Status"], B.homes.map((h) => [h.address, h.plan, h.status])))}
     ${card("Standard features", `<p>Energy-efficient HVAC · LED lighting · Smart thermostat · Tankless water heater · Builder limited warranty</p>`)}
     ${card("Warranties", `<p>Structural warranty, workmanship coverage, and manufacturer warranties are organized in each home's digital record.</p>`)}
     ${card("HOA documents", `<p>Available in each home's Orivaz record after closing.</p>`)}
     ${card("Lot maps & school zones", `<p>Plat maps and school assignment info are attached to each home record.</p>`)}
     ${card("Construction photo history", `<p>Stage-by-stage photos appear on each home's Construction Timeline.</p>`)}
     ${card("Final walkthrough documents", `<p>Stored in the Handoff packet at closing.</p>`)}
     ${card("Contact", `${fields([["Your name", ""], ["Email", "", "email"], ["Message", ""]])}${btn("Contact builder", "contact")}`)}`);
}

// ---- 3. BuilderCommunity /builders/:slug/communities/:id (public) ----
export function BuilderCommunity() {
  const c = B.communities[0];
  return page(c.name, `${c.city} · by ${B.builder.name}`,
    `${card("Community amenities", `<p>${esc(c.amenities)}</p>`)}
     ${card("Nearby schools", `<p>${esc(c.schools)}</p>`)}
     ${card("Nearby shopping & dining", `<p>Crossings of Spring Hill, Publix, Kroger, Target, and the historic Columbia square are all within 15 minutes. (Sample copy from source page.)</p>`)}
     ${card("Parks & walking trails", `<p>Harvey Park, Port Royal State Park, and community walking trails surround the area. (Sample copy from source page.)</p>`)}
     ${card("Utilities", list(Object.entries(c.utilities).map(([k, v]) => `${k}: ${v}`)))}
     ${card("HOA information", `<p>${esc(c.hoa)} — covenants and welcome packet live in each home's record.</p>`)}
     ${card("Floor plans", table(["Plan", "Sq ft", "Beds/Baths", "Features"], B.plans.map((p) => [p.name, p.sqft, `${p.beds}/${p.baths}`, p.features])))}
     ${card("Homes in this community", table(["Address", "Lot", "Plan", "Status"], B.homes.filter((h) => h.community === c.name).map((h) => [h.address, h.lot, h.plan, h.status])))}
     ${card("Community gallery", `<p>Gallery photos attach here in the live build (no external images in this owned-code cluster).</p>${btn("View available homes", "available-homes")}`)}`);
}

// ---- 4. BuilderCertification /builder/certification (public) ----
export function BuilderCertification() {
  const tiers = [
    ["Builder Partner", "Profile complete + first homes documented."],
    ["Certified Builder", "Warranty package, manuals, and property documents uploaded; 10+ properties created."],
    ["Premier Builder", "Consistent digital handoff on every closing, full photo timeline."],
  ];
  const reqs = [["Profile complete", 100], ["Warranty package uploaded", 100], ["Manuals uploaded", 80], ["Property documents uploaded", 65], ["10+ properties created", 100], ["Consistent digital handoff", 50]];
  return page("Builder Certification", "Three tiers based on documentation completeness and homeowner handoff quality.",
    `${tiers.map(([t, d]) => card(t, `<p>${esc(d)}</p>${badge(t)}`)).join("")}
     ${card("Requirements progress", reqs.map(([r, p]) => progress(p, r)).join(""))}
     ${card("All tiers", `<p>${esc(pricingLine())} Certification is earned by documentation quality, not bought.</p>${btn("Open Builder Dashboard", "dashboard")}`)}`);
}

// ---- 5. BuilderDashboard /builder (builder) ----
export function BuilderDashboard() {
  const nav = ["Homes", "Communities", "Documents", "Warranties", "Contractors", "Handoff", "Analytics", "Referrals", "Marketing", "Settings"];
  return page("Builder Portal", `Managing properties for ${B.builder.name}`,
    `<nav>${nav.map((n) => btn(n, "nav:" + n.toLowerCase())).join(" ")}</nav>
     ${stats([["Total homes added", 26], ["Active communities", 2], ["Homes under construction", 11], ["Ready for handoff", 4], ["Warranty requests", 3], ["Documents uploaded", 148], ["Homeowner activations", 19], ["Templates", B.templates.length]])}
     ${card("Your plan", `<p><strong>${esc(pricingLine())}</strong></p><p class="sub">Sample usage: 26 documented homes = ${PRICING.freeHomes} free + 16 × $${PRICING.perHome} = $${16 * PRICING.perHome}. Internal math: ${PRICING.paidHomesFor100kProfit} paid homes = $100k profit.</p>`)}
     ${card("How it works", `<ol><li>Build a master template per model or subdivision.</li><li>Bulk-clone the template for each lot.</li><li>Track each home's construction timeline through 18 stages.</li><li>Generate the homeowner handoff packet + QR at closing.</li></ol>${btn("Manage templates", "templates")} ${btn("Manage homes", "homes")} ${btn("Public profile", "profile")}`)}`);
}

// ---- 6. BuilderPortal /builder/portal (builder) ----
export function BuilderPortal() {
  return page("Builder Property Upload Portal", `Builder Property Operating System — managing properties for ${B.builder.name}`,
    `${btn("Add Property", "add-property")}
     ${card("Search & filter", `${field("Search address, lot, parcel, floor plan, homeowner...", "")}
       <label class="field"><span>Status</span><select data-field="status"><option>All statuses</option><option>Draft</option><option>Under construction</option><option>Ready for handoff</option><option>Handed off</option><option>Transferred</option></select></label>`)}
     ${card("Properties", table(["Address", "Lot", "Parcel", "Plan", "Homeowner", "Status", "Actions"],
       B.homes.map((h) => [h.address, h.lot, h.parcel, h.plan, h.homeowner, h.status, "Open · Duplicate · Record"])))}
     <p class="sub">Empty state (source): “No properties yet. Click Add Property to create your first Digital Home Record.” Duplicating a property clones its template documents, subs, and warranties.</p>`);
}

// ---- 7. BuilderPropertyEditor /builder/portal/:id (builder, 685 LOC source) ----
export function BuilderPropertyEditor() {
  const h = B.homes[1];
  const tabs = ["Intake", "Lot", "Neighbors", "Community", "Build", "Finishes", "Timeline", "Documents", "Contractors", "Warranty", "Handoff"];
  return page(h.address, "Property editor — every tab from the source page, sample values.",
    `<p>${btn("← All properties", "portal")} ${btn("View Record", "record")} ${btn("Generate Homeowner Handoff", "handoff")} <span class="sub">Saving… / Saved indicator lives here in the live build.</span></p>
     <nav role="tablist">${tabs.map((t) => `<button type="button" role="tab" data-tab="${esc(t.toLowerCase())}">${esc(t)}</button>`).join(" ")}</nav>
     ${card("Property Intake", fields([["Status", h.status], ["Address", h.address], ["Lot #", h.lot], ["Parcel ID", h.parcel], ["Phase", h.phase], ["Section", "2"], ["Block", "A"], ["Street", "Sample Meadow Ln"], ["City", "Spring Hill"], ["County", "Maury"], ["State", "TN"], ["ZIP", "37174"], ["GPS lat", "35.7500", "number"], ["GPS lng", "-86.9300", "number"], ["Sold date", "2026-11-01", "date"], ["Closed date", "", "date"], ["C.O. date", "", "date"], ["Homeowner name", h.homeowner], ["Homeowner email", "buyer@example.com", "email"], ["Homeowner phone", "555-0103", "tel"]]))}
     ${card("Lot & Plot Information", `${fields([["Setback lines", "25 ft front / 10 ft side (sample)"], ["Easements", "Utility easement rear (sample)"], ["Drainage areas", "Swale along rear lot line"], ["Utility easements", "Electric + fiber front"], ["Fence restrictions", "HOA approval required"]])}
       ${list(["Upload: Plat map", "Upload: Plot plan", "Upload: Survey"])}`)}
     ${card("Neighbors", fields([["Left neighbor", "Sample neighbor A"], ["Right neighbor", "Sample neighbor B"], ["Across street", "Common area"], ["Notes", "Shared fence line (sample)"]]))}
     ${card("Community", `${fields([["Community", h.community], ["HOA", "$65/mo (sample)"], ["Schools", "Maury County Public Schools"], ["Community description", "A welcoming community of new homes with parks and walking trails."]])}
       ${list(["Upload: HOA documents", "Upload: Covenants", "Upload: Design guidelines", "Upload: Community map"])}`)}
     ${card("Build", fields([["Floor plan", h.plan], ["Elevation", "Craftsman B"], ["Square footage", "2140", "number"], ["Bedrooms", "4", "number"], ["Bathrooms", "2.5", "number"], ["Garage", "2-car"], ["Foundation", "Crawlspace (sample)"], ["Roof", "Architectural shingle"], ["HVAC", "Sample 3-ton heat pump"], ["Water heater", "Tankless gas"]]))}
     ${card("Finishes", fields([["Counters", "Quartz"], ["Flooring", "LVP main / carpet bedrooms"], ["Cabinets", "Shaker white"], ["Paint", "Sample warm white"], ["Fixtures", "Brushed nickel"], ["Appliances", "Sample stainless package"]]))}
     ${card("Timeline", table(["Stage", "Status", "Completed", "Contractor", "Permit #", "Inspection result"],
       B.stages.map((s, i) => [s, i < 16 ? "Done" : i === 16 ? "In progress" : "Pending", i < 16 ? "2026-11-15" : "", B.subs[i % 3].company, "P-SAMPLE", i < 16 ? "Passed" : ""])))}
     ${card("Documents", `${list(B.docs)}${btn("Upload document", "upload-doc")}`)}
     ${card("Contractors", table(["Company", "Trade / scope", "Contact", "Phone", "License #", "Warranty months"],
       B.subs.map((s) => [s.company, s.trade, s.contact, s.phone, s.license, s.warrantyMonths])))}
     ${card("Warranty", `${table(["Title", "Type", "Issuer", "Years", "Coverage"], B.warranties.map((w) => [w.title, w.type, w.issuer, w.years, "Coverage description on file (sample)"]))}${btn("New warranty", "new-warranty")}`)}
     ${card("Handoff", `${field("Invite homeowner email", "buyer@example.com", "email")}${btn("Generate Homeowner Handoff", "handoff")}
       <p class="sub">Generates the handoff packet + QR and emails the claim invite (live build). Source toast: “Homeowner Handoff package generated.”</p>`)}`);
}

// ---- 8. BuilderTemplates /builder/templates (builder) ----
export function BuilderTemplates() {
  return page("Templates", "Master template per model or subdivision — clone it for every lot.",
    `${btn("New template", "new-template")}
     ${card("Your templates", table(["Name", "Kind", "Homes cloned", "Actions"], B.templates.map((t) => [t.name, t.kind, t.homes, "Open · Clone · Bulk-clone"])))}
     ${card("New template", `${fields([["Name", "The Hill Country"], ["Description", ""]])}
       <label class="field"><span>Kind</span><select data-field="kind"><option>Subdivision</option><option>Model / Floor plan</option><option>Series</option><option>Custom</option></select></label>
       ${btn("Cancel", "cancel")} ${btn("Create", "create-template")}<p class="sub">Validation (source): “Name is required.” Locked templates can't be edited after homes are cloned.</p>`)}`);
}

// ---- 9. BuilderTemplateDetail /builder/templates/:id (builder) ----
export function BuilderTemplateDetail() {
  const p = B.plans[0];
  return page("The Magnolia — Bellsford", "Template detail — everything cloned into each home.",
    `${btn("← Back to templates", "templates")}
     ${card("Overview", fields([["Name", "The Magnolia — Bellsford"], ["Square feet", p.sqft, "number"], ["Bedrooms", p.beds, "number"], ["Bathrooms", p.baths, "number"], ["Elevation", "Craftsman B"], ["Garage", p.garage]]))}
     ${card("Subcontractors", table(["Company", "Trade", "Warranty months"], B.subs.map((s) => [s.company, s.trade, s.warrantyMonths])))}
     ${card("Warranties", table(["Title", "Type", "Issuer", "Years"], B.warranties.map((w) => [w.title, w.type, w.issuer, w.years])))}
     ${card("Standard documents", list(B.docs.slice(0, 5)))}
     ${card("Guide items", list(["Welcome to your new home", "Appliance manuals, HVAC manual, water heater manual", "Seasonal checklist included", "Utility setup guide", "Pre-closing walkthrough form"]))}
     <p class="sub">Empty states (source): “No subcontractors yet.” / “No warranties yet.” / “No standard documents yet.” / “No guide content yet.”</p>`);
}

// ---- 10. BuilderClones /builder/clones (builder) ----
export function BuilderClones() {
  return page("Homes", "Homes cloned from templates, one record per lot.",
    `${btn("Clone from template", "clone")} ${btn("Bulk-clone lots", "bulk-clone")}
     ${card("All homes", table(["Address", "Lot", "Plan", "Community", "Status", "Phase"],
       B.homes.map((h) => [h.address, h.lot, h.plan, h.community, h.status, h.phase])))}
     <p class="sub">Empty state (source): “No homes yet. Clone from a template to create some.”</p>`);
}

// ---- 11. BuilderCloneDetail /builder/clones/:id (builder) ----
export function BuilderCloneDetail() {
  const h = B.homes[1];
  return page(h.address, `${h.plan} · ${h.community}`,
    `${btn("← Back to homes", "clones")} ${btn("Construction Timeline", "timeline")} ${btn("Homeowner Handoff", "handoff")}
     ${card("Overview", fields([["Lot number", h.lot], ["Parcel ID", h.parcel], ["Build start", "2026-06-01", "date"], ["Completion", "2026-12-10", "date"], ["Certificate of occupancy", "", "date"]]) +
       `<label class="field"><span>Status</span><select data-field="status"><option>Draft</option><option>Under construction</option><option selected>Ready for handoff</option><option>Handed off</option><option>Transferred</option></select></label>`)}
     ${card("Warranties", table(["Title", "Type", "Issuer", "Years"], B.warranties.map((w) => [w.title, w.type, w.issuer, w.years])))}
     ${card("Subs", table(["Company", "Trade", "Contact", "Phone"], B.subs.map((s) => [s.company, s.trade, s.contact, s.phone])))}
     ${card("Inspections", table(["Inspection", "Date", "Result"], [["Foundation", "2026-07-02", "Passed"], ["Framing", "2026-08-19", "Passed"], ["Final inspection", "2026-12-08", "Passed"]]))}
     ${card("Documents", list(B.docs))}
     <p class="sub">Empty states (source): “No subcontractors on this home.” / “No inspections recorded.” / “No documents uploaded.”</p>`);
}

// ---- 12. ConstructionTimeline /builder/clones/:id/timeline (builder) ----
export function ConstructionTimeline() {
  const done = 16;
  return page("Construction Timeline", "Lot preparation → final walkthrough, 18 stages.",
    `${btn("Back to homes", "clones")}${progress(Math.round((done / B.stages.length) * 100), "Progress")}
     ${card("Stages", table(["#", "Stage", "Status", "Contractor", "Inspection status", "Notes / photos"],
       B.stages.map((s, i) => [i + 1, s, i < done ? "Done" : i === done ? "In progress" : "Pending", B.subs[i % 3].company, i < done ? "Passed" : "—", i < done ? "Photos on file (sample)" : ""])))}
     ${btn("Toggle status", "toggle-stage")} ${btn("Save timeline", "save-timeline")}
     <p class="sub">Source toast on save: “Timeline saved.” Each stage carries contractor, inspection status, and notes/photo URLs.</p>`);
}

// ---- 13. HomeownerHandoff /builder/clones/:id/handoff (builder) ----
export function HomeownerHandoff() {
  const h = B.homes[1];
  return page("Homeowner Handoff", `Orivaz digital home profile for ${h.address} — verified record of this home for the next owner.`,
    `${btn("Back to homes", "clones")}
     ${card("Welcome packet", `<p>Welcome to your new home, ${esc(h.homeowner)}.</p>`)}
     ${card("Warranty packet", `<p>All warranties pulled from the home record.</p>${table(["Title", "Issuer", "Years"], B.warranties.map((w) => [w.title, w.issuer, w.years]))}`)}
     ${card("Maintenance checklist", `<p>Monthly / quarterly / yearly tasks.</p>${list(["Replace HVAC filter monthly", "Flush water heater yearly", "Inspect roof yearly", "Clean gutters twice yearly", "Service HVAC twice yearly", "Inspect caulking yearly"])}`)}
     ${card("Emergency contact sheet", `<p>Shut-offs and key numbers: water main, gas, breaker panel, builder warranty line 555-0100 (sample).</p>`)}
     ${card("Contractor list", `<p>All subcontractors on the build.</p>${table(["Company", "Trade", "Phone"], B.subs.map((s) => [s.company, s.trade, s.phone]))}`)}
     ${card("Utility setup guide", `<p>Step-by-step move-in.</p>${list(["Electric: contact your local provider with the address above", "Water/sewer: call the municipal water department", "Gas: set up service before move-in", "Internet: check available providers in this neighborhood", "Trash/recycling: contact your HOA or municipality"])}`)}
     ${card("Documents on file", list(B.docs))}
     ${card("Digital home record", `<p>QR for the panel, garage, or welcome packet — scan to view this home's digital history. Homeowner core is ${PRICING.homeownerCore}.</p>
       ${btn("Generate printable handoff packet", "generate-packet")}
       <p class="sub">Source toasts: “Handoff packet generated” / “Failed to build packet.”</p>`)}`);
}

// ---- 14. BuilderMarketing /builder/marketing (builder) ----
export function BuilderMarketing() {
  return page("Marketing Toolkit", "Showcase your Orivaz Verified Builder status across your sales channels.",
    `${card("Orivaz Certified badge", `<p>${badge("Orivaz Certified")} ${esc(B.builder.name)}</p>${btn("Print badge", "print-badge")}`)}
     ${card("Public Builder Profile", `<p>Share your verified profile with prospects and partners.</p>${btn("View profile", "profile")}`)}
     ${card("Sales Office Demo · Sample Digital Home Passport", `<p>Print this QR for model home displays — “Scan to view this home's digital history.”</p>${btn("Preview sample passport", "sample-passport")}
       <p class="sub">Empty state (source): “Hand off your first home to generate a sample QR.”</p>`)}
     ${card("Window decal text", `<p>“This Home Includes an Orivaz Digital Home Passport”</p>`)}
     ${card("Yard sign rider", `<p>“Orivaz Verified — Lifetime Property History Included”</p>`)}
     ${card("Closing Day Welcome Script", `<ol><li>Hand the buyer their printed Orivaz QR card.</li><li>Walk them through scanning it — passport loads instantly, no login required.</li><li>Show the Warranty Center color-coded dashboard.</li><li>Demo the AI Home Assistant: “When do I change my HVAC filter?”</li><li>Invite them to claim the home in their Orivaz account to receive maintenance reminders.</li></ol>`)}`);
}

// ---- 15. BuilderAnalytics /builder/analytics (builder) ----
export function BuilderAnalytics() {
  return page("Builder Analytics", "How your homes and homeowners are using Orivaz.",
    `${btn("Back to dashboard", "dashboard")}
     ${stats([["Homes documented", 26], ["Communities added", 2], ["Homeowner activations", 19], ["QR code scans", 142], ["Warranty documents uploaded", 61], ["Construction photos uploaded", 318], ["Maintenance reminders completed", 87], ["Homeowner engagement score", "78/100"]])}
     ${card("Profile & listing clicks", table(["Metric", "Sample value"], [["Customer satisfaction", "4.8/5"], ["Builder profile visits", 412], ["Clicks to builder website", 96], ["Schedule tour clicks", 23], ["Available homes clicks", 58]]))}
     ${card("Activation funnel", `${progress(73, "Homes activated by homeowners")}${progress(54, "QR scans → claim started")}`)}`);
}

// ---- 16. BuilderReferrals /builder/referrals (builder) ----
export function BuilderReferrals() {
  return page("Builder Referrals", "Refer another builder into the Orivaz Builder Program. Founding builders help us grow the network.",
    `${btn("Back to dashboard", "dashboard")}
     ${card("Refer a builder", `${fields([["Builder name", ""], ["Contact name", ""], ["Contact email", "", "email"], ["Contact phone", "", "tel"], ["Region / market", ""]])}
       ${btn("Submit referral", "submit-referral")}<p class="sub">Validation (source): “Builder name required.” Referred builders get the same deal: ${esc(pricingLine().toLowerCase())}</p>`)}
     ${card("Your referrals", table(["Builder", "Region / market", "Status"], B.referrals.map((r) => [r.name, r.region, r.status])))}
     <p class="sub">Empty state (source): “No referrals yet.”</p>`);
}

// ---- 17. BuilderImportWizard /builder/import (admin) ----
export function BuilderImportWizard() {
  const steps = ["Builder Website", "Builder Profile", "Communities", "Floor Plans", "Available Homes", "Warranty & Resources", "Review & Publish"];
  return page("Builder Import Wizard", "Set up an Orivaz Builder Program partner. Sample builder preloaded as Founding Builder #001.",
    `<ol class="steps">${steps.map((s, i) => `<li${i === 0 ? ' aria-current="step"' : ""}>${esc(s)}</li>`).join("")}</ol>
     ${card("1 · Builder Website", `<p>Tell us where to find this builder.</p>${field("Builder website URL", "https://example.com", "url")}${btn("Import Builder Info", "import-info")}<p class="sub">Validation (source): “Enter a website URL first.”</p>`)}
     ${card("2 · Builder Profile", `<p>Branding, contact info, and partner status.</p>${fields([["Builder name", B.builder.name], ["Office address", "100 Sample Office Way"], ["Service areas", B.builder.areas.join(", ")], ["Certifications", "Orivaz Verified Builder"], ["Instagram", "@samplebuilder"], ["Primary color", "#1d4ed8", "color"], ["Secondary color", "#0f766e", "color"], ["Builder description", "Middle Tennessee new homes (sample)."], ["Founding builder #", "1", "number"]])}
       ${list(["Upload: Builder logo", "Toggle: Founding Builder", "Toggle: Certified Builder"])}`)}
     ${card("3 · Communities", `<p>Add communities the builder is actively building in.</p>${table(["Community name", "Location (city, state)", "Amenities", "Schools"], B.communities.map((c) => [c.name, c.city, c.amenities, c.schools]))}${btn("Add community", "add-community")}`)}
     ${card("4 · Floor Plans", `<p>Add the floor plans available to homebuyers.</p>${table(["Plan", "Style", "Sq ft", "Features"], B.plans.map((p) => [p.name, p.style, p.sqft, p.features]))}${btn("Add floor plan", "add-plan")}`)}
     ${card("5 · Available Homes", `<p>Add specific available homes to publish.</p>${table(["Address", "Lot", "Plan", "Status"], B.homes.map((h) => [h.address, h.lot, h.plan, h.status]))}${btn("Add available home", "add-home")}`)}
     ${card("6 · Warranty & Resources", `<p>Warranty, manuals, and homeowner handoff resources.</p>${list(["Appliance manuals, HVAC manual, water heater manual", "Seasonal checklist included", "Electric, water, gas, internet provider list", "Pre-closing walkthrough form", "HOA covenants and welcome packet", "Final closing package"])}`)}
     ${card("7 · Review & Publish", `<p>Review and publish your builder partner. ${esc(pricingLine())}</p>
       ${btn("Save draft", "save-draft")} ${btn("Publish builder profile", "publish")}
       <p class="sub">Source toasts: “Draft saved” · “Builder profile published” · “Digital Home Records generated for all demo homes.”</p>`)}`);
}

// ---- Registry: exact section-5 list, in inventory order ----
export const PAGES = Object.freeze([
  { id: "builder-program", name: "BuilderProgram", route: "/builders", access: "public", sourceLoc: 175, view: BuilderProgram },
  { id: "builder-profile", name: "BuilderProfile", route: "/builders/:slug", access: "public", sourceLoc: 236, view: BuilderProfile },
  { id: "builder-community", name: "BuilderCommunity", route: "/builders/:slug/communities/:id", access: "public", sourceLoc: 199, view: BuilderCommunity },
  { id: "builder-certification", name: "BuilderCertification", route: "/builder/certification", access: "public", sourceLoc: 146, view: BuilderCertification },
  { id: "builder-dashboard", name: "BuilderDashboard", route: "/builder", access: "builder", sourceLoc: 148, view: BuilderDashboard },
  { id: "builder-portal", name: "BuilderPortal", route: "/builder/portal", access: "builder", sourceLoc: 208, view: BuilderPortal },
  { id: "builder-property-editor", name: "BuilderPropertyEditor", route: "/builder/portal/:id", access: "builder", sourceLoc: 684, view: BuilderPropertyEditor },
  { id: "builder-templates", name: "BuilderTemplates", route: "/builder/templates", access: "builder", sourceLoc: 113, view: BuilderTemplates },
  { id: "builder-template-detail", name: "BuilderTemplateDetail", route: "/builder/templates/:id", access: "builder", sourceLoc: 137, view: BuilderTemplateDetail },
  { id: "builder-clones", name: "BuilderClones", route: "/builder/clones", access: "builder", sourceLoc: 65, view: BuilderClones },
  { id: "builder-clone-detail", name: "BuilderCloneDetail", route: "/builder/clones/:id", access: "builder", sourceLoc: 144, view: BuilderCloneDetail },
  { id: "construction-timeline", name: "ConstructionTimeline", route: "/builder/clones/:id/timeline", access: "builder", sourceLoc: 121, view: ConstructionTimeline },
  { id: "homeowner-handoff", name: "HomeownerHandoff", route: "/builder/clones/:id/handoff", access: "builder", sourceLoc: 160, view: HomeownerHandoff },
  { id: "builder-marketing", name: "BuilderMarketing", route: "/builder/marketing", access: "builder", sourceLoc: 110, view: BuilderMarketing },
  { id: "builder-analytics", name: "BuilderAnalytics", route: "/builder/analytics", access: "builder", sourceLoc: 101, view: BuilderAnalytics },
  { id: "builder-referrals", name: "BuilderReferrals", route: "/builder/referrals", access: "builder", sourceLoc: 101, view: BuilderReferrals },
  { id: "builder-import-wizard", name: "BuilderImportWizard", route: "/builder/import", access: "admin", sourceLoc: 442, view: BuilderImportWizard },
]);

export const listPages = () => PAGES.map(({ view, ...meta }) => meta);
export function renderPage(idOrRoute) {
  const p = PAGES.find((x) => x.id === idOrRoute || x.name === idOrRoute || x.route === idOrRoute);
  if (!p) throw new Error(`Unknown builder page: ${idOrRoute}`);
  return p.view();
}
export default PAGES;
