/* Orivaz™ Home Passport core — pure logic, no DOM. Works in browser (window.OrivazCore) and Node (module.exports). */
(function (root) {
  "use strict";
  var ROLES = {
    homeowner: { label: "Homeowner", can: ["view_own", "add_record", "share_report", "transfer", "invite"] },
    realtor:   { label: "Realtor",   can: ["view_shared", "share_report", "request_access"] },
    contractor:{ label: "Contractor",can: ["view_shared", "add_record_scoped", "upload_warranty"] },
    builder:   { label: "Builder",   can: ["create_property", "add_record", "handoff", "view_own"] },
    admin:     { label: "Admin",     can: ["*"] }
  };
  function can(role, action) {
    var r = ROLES[role]; if (!r) return false;
    return r.can.indexOf("*") >= 0 || r.can.indexOf(action) >= 0;
  }
  // Dec 14 test ladder (per home at closing, done-for-you only, not for sale in pilot).
  // Homeowner core record is $0 under pilot terms (never promise "free forever"/
  // permanence without export+shutdown terms, legal pack 03) and is NOT a tier below. Payer (builder vs buyer
  // selection-sheet option) is unresolved — Brian decision; UI must not state who pays.
  var PLANS = [
    { id: "passport", name: "Passport", price: 99, unit: "per home at closing · volume, batch ≥10 · test ladder, not for sale in pilot", blurb: "Volume tier for standard/repeat plans. Never a discount on Pro.",
      features: ["Done-for-you record entry", "Plans/docs vault", "Warranty list", "Handoff link + QR", "Homeowner core record $0 (pilot terms)", "Free basic transfer at resale"] },
    { id: "passport-pro", name: "Passport Pro", price: 149, unit: "per home at closing · anchor price · first 10 pilot closings free", blurb: "The pilot offer: done-for-you handoff passport.", popular: true,
      features: ["Everything in Passport", "Selections/finishes + trade contacts", "Maintenance calendar (Home Care Lights)", "1 update pass at 11-month warranty walk"] },
    { id: "passport-portfolio", name: "Passport Portfolio", price: 249, unit: "per home at closing · test ladder, not for sale in pilot", blurb: "Differentiation / resale story tier.",
      features: ["Everything in Passport Pro", "Resale transfer packet", "Warranty/document bundle for owner sharing (not an insurance product)", "Annual refresh, year 1"] }
  ];
  var BUILDER_PRICING = { freeHomes: 10, perHome: 149, note: "Founding Builder pilot: first 10 closings free (done-for-you entry), then $149 per home." };
  function builderCost(homes) {
    if (!Number.isInteger(homes) || homes < 0) throw new Error("homes must be a whole number >= 0");
    return Math.max(0, homes - BUILDER_PRICING.freeHomes) * BUILDER_PRICING.perHome;
  }
  // Lifetime Cost Engine: typical system lifespans (years) + replacement cost ranges (USD, planning estimates only)
  var SYSTEMS = [
    { key: "roof", label: "Roof (shingle)", life: 22, low: 9000, high: 18000 },
    { key: "hvac", label: "Heating and cooling (HVAC)", life: 15, low: 7000, high: 14000 },
    { key: "water_heater", label: "Water heater", life: 11, low: 1200, high: 2800 },
    { key: "appliances", label: "Kitchen appliances", life: 12, low: 3000, high: 8000 },
    { key: "exterior_paint", label: "Exterior paint / siding care", life: 8, low: 2500, high: 7000 },
    { key: "deck", label: "Deck / porch", life: 18, low: 4000, high: 15000 }
  ];
  function ageYears(installISO, now) {
    var t = Date.parse(installISO); if (isNaN(t)) return null;
    return Math.max(0, ((now || Date.now()) - t) / (365.25 * 24 * 3600 * 1000));
  }
  function systemForecast(sys, installISO, now) {
    var age = ageYears(installISO, now);
    if (age === null) return { key: sys.key, label: sys.label, status: "unknown", yearsLeft: null, reservePerYear: null };
    var left = sys.life - age, mid = (sys.low + sys.high) / 2;
    return { key: sys.key, label: sys.label, age: Math.round(age * 10) / 10, life: sys.life,
      yearsLeft: Math.round(left * 10) / 10, low: sys.low, high: sys.high,
      status: left <= 0 ? "overdue" : left <= 2 ? "due_soon" : "ok",
      reservePerYear: Math.round(mid / sys.life) };
  }
  function lifetimeForecast(property, now) {
    var installs = (property && property.systems) || {};
    var rows = SYSTEMS.map(function (s) { return systemForecast(s, installs[s.key], now); });
    var reserve = rows.reduce(function (a, r) { return a + (r.reservePerYear || 0); }, 0);
    var next10 = rows.filter(function (r) { return r.yearsLeft !== null && r.yearsLeft <= 10; })
      .reduce(function (a, r) { return a + (r.low + r.high) / 2; }, 0);
    return { rows: rows, reservePerYear: reserve, reservePerMonth: Math.round(reserve / 12), expectedNext10Years: Math.round(next10) };
  }
  // Home Care Lights: recurring tasks, interval months, why it matters / cost of skipping
  var CARE_TASKS = [
    { key: "hvac_filter", label: "Change the air filter (HVAC)", months: 3, why: "A dirty filter makes heating and cooling work harder and costs more.", skip: "Higher bills and a shorter life for the system." },
    { key: "smoke_co", label: "Test smoke and carbon monoxide alarms", months: 6, why: "Detectors only help if they work.", skip: "Safety risk; may affect insurance." },
    { key: "gutters", label: "Clean gutters", months: 6, why: "Water that spills over can rot wood and flood the base of the house.", skip: "Water damage repairs cost far more." },
    { key: "hvac_service", label: "Heating and cooling service visit (HVAC)", months: 12, why: "Keeps the warranty good and finds small problems early.", skip: "The warranty may not pay if care was skipped." },
    { key: "water_heater_flush", label: "Flush water heater", months: 12, why: "Sand and grit build up and can ruin the tank.", skip: "The tank may leak or fail early." },
    { key: "dryer_vent", label: "Clean dryer vent", months: 12, why: "Lint in the vent can catch fire.", skip: "Fire risk, longer dry times." },
    { key: "termite", label: "Termite inspection", months: 12, why: "Found early, termites cost much less to treat.", skip: "Wood damage found too late." },
    { key: "roof_check", label: "Roof check", months: 12, why: "A small leak can ruin a ceiling.", skip: "Interior water damage." },
    { key: "frost_covers", label: "Frost covers on outdoor faucets", months: 12, why: "Burst pipes flood walls.", skip: "Plumbing + drywall repair." },
    { key: "insurance_review", label: "Check your home insurance price", months: 12, why: "Prices change. A quick check can save money.", skip: "You may pay too much, or have too little cover to rebuild." }
  ];
  function careLights(property, completions, now) {
    now = now || Date.now(); completions = completions || {};
    var base = property && property.closingDate ? Date.parse(property.closingDate) : now;
    if (isNaN(base)) base = now;
    return CARE_TASKS.map(function (t) {
      var last = completions[t.key] ? Date.parse(completions[t.key]) : base;
      if (isNaN(last)) last = base;
      var due = last + t.months * 30.44 * 24 * 3600 * 1000;
      var days = Math.round((due - now) / (24 * 3600 * 1000));
      return { key: t.key, label: t.label, why: t.why, skip: t.skip, dueISO: new Date(due).toISOString().slice(0, 10),
        daysUntilDue: days, status: days < 0 ? "needs_attention" : days <= 90 ? "coming_up" : "ok" };
    }).sort(function (a, b) { return a.daysUntilDue - b.daysUntilDue; });
  }
  function completeness(property, records) {
    var checks = [
      !!(property && property.address), !!(property && property.yearBuilt),
      !!(property && property.systems && Object.keys(property.systems).length >= 3),
      (records || []).some(function (r) { return r.type === "warranty"; }),
      (records || []).some(function (r) { return r.type === "document"; }),
      (records || []).length >= 5
    ];
    return Math.round(100 * checks.filter(Boolean).length / checks.length);
  }
  function searchProperties(properties, q) {
    q = String(q || "").trim().toLowerCase(); if (!q) return properties.slice();
    return (properties || []).filter(function (p) {
      if (!p) return false;
      return [p.address, p.city, p.state, p.zip, p.builder, p.plan].join(" ").toLowerCase().indexOf(q) >= 0;
    });
  }
  function transferChecklist() {
    return ["All co-owners agree to transfer", "Export your own copy first", "Choose what transfers — private, insurance, and money records stay out unless you pick specific warranty papers",
      "Confirm new owner name + email", "New owner accepts — access for helpers, pros, and old links resets; your access ends unless the new owner grants it"];
  }
  function validateRecord(r) {
    var errs = [];
    if (!r || !r.title || !String(r.title).trim()) errs.push("Title is required.");
    if (r && String(r.title || "").length > 300) errs.push("Title is too long (300 characters max).");
    if (r && String(r.detail || "").length > 10000) errs.push("Details are too long (10,000 characters max).");
    if (!r || ["repair","improvement","warranty","document","inspection","permit","claim","note"].indexOf(r.type) < 0) errs.push("Pick a record type.");
    if (r && r.date) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(r.date)), ok = false;
      if (m) { var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
        ok = d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; }
      else ok = !isNaN(Date.parse(r.date));
      if (!ok) errs.push("Date is not valid.");
    }
    if (r && r.cost !== "" && r.cost != null && !(Number.isFinite(Number(r.cost)) && Number(r.cost) >= 0 && Number(r.cost) <= 100000000)) errs.push("Cost must be between 0 and 100,000,000.");
    if (r && r.verification && !VERIFICATION[r.verification]) errs.push("Pick a valid verification level.");
    if (r && r.expires && isNaN(Date.parse(r.expires))) errs.push("Warranty expiry date is not valid.");
    return errs;
  }

  // ---- Young-to-old life-stage modes (self-selected, never age-gated) ----
  var MODES = [
    { id: "first", label: "Just getting started", who: "First home, or first time using Orivaz",
      lead: "We show the next 3 things only. No long lists. No homework.",
      steps: ["See the next 3 jobs for your home, in order.",
              "Tap a job to learn what it is and why it matters.",
              "When it is done, tap Mark done. We keep the date for you."],
      safety: ["Find your water shut-off valve. Take a photo of it.",
               "Test your smoke alarms. Press the test button.",
               "Save one photo of each warranty paper."] },
    { id: "family", label: "Family home", who: "More than one person helps with the home",
      lead: "One record for the whole house. Each person sees only what you allow.",
      steps: ["Add a partner as a co-owner. They see the same record.",
              "Helpers can mark jobs done. They cannot sell or share the home record.",
              "Keep the emergency card on the fridge. Print it in big letters."],
      safety: ["Smoke and carbon monoxide alarms on each floor.",
               "Know how to turn off water, gas, and power.",
               "Clean the dryer vent once a year. Lint can catch fire."] },
    { id: "simple", label: "Large text, simple steps", who: "Big letters, one thing at a time",
      lead: "Big letters. Big buttons. One step at a time. You can hear each page read out loud.",
      steps: ["Tap Read this page to hear it out loud.",
              "Tap Mark done when a job is finished. That is all you must do.",
              "A trusted helper can see what is due. They cannot change who owns the record."],
      safety: ["Never pay a worker who knocks on your door and asks for cash today.",
               "Orivaz will never ask for your bank login or gift cards.",
               "If a message scares you, stop and call your helper first."] },
    { id: "estate", label: "Planning ahead", who: "For family, heirs, and the person who will handle things later",
      lead: "Name one person to help later. Naming them gives them no access today.",
      steps: ["Name a successor. This is not a will and not a power of attorney.",
              "Keep warranties, shut-off spots, and key contacts in one packet.",
              "Access starts only after papers are checked. Nothing opens on a tap alone."],
      safety: ["Tell your family where the printed packet is kept.",
               "Keep the house story apart from money papers.",
               "Ask a lawyer in your state before you rely on this for estate plans."] },
    { id: "helper", label: "I help with this home", who: "Family or trusted helper view",
      lead: "You can see what is due and mark jobs done. You cannot transfer or delete the record.",
      steps: ["Check what is due this month.",
              "Mark a job done when you finish it.",
              "The owner can remove your access at any time."],
      safety: ["Do not share the owner's papers with anyone else.",
               "Tell the owner before you hire a worker.",
               "Every change you make is logged for the owner to see."] }
  ];
  function modeById(id) { return MODES.filter(function (m) { return m.id === id; })[0] || MODES[0]; }
  // Next 3 jobs only — first-time / simple modes never face the full wall.
  function nextThree(lights) {
    return (lights || []).slice().sort(function (a, b) { return a.daysUntilDue - b.daysUntilDue; }).slice(0, 3);
  }
  function plainDue(days) {
    if (days < 0) return Math.abs(days) + (Math.abs(days) === 1 ? " day late" : " days late");
    if (days === 0) return "due today";
    if (days === 1) return "due tomorrow";
    if (days <= 30) return "due in " + days + " days";
    var months = Math.round(days / 30.44);
    return "due in about " + months + (months === 1 ? " month" : " months");
  }
  function plainStatus(status) {
    return { needs_attention: "Needs attention", coming_up: "Coming up", ok: "On track",
             overdue: "Past due", due_soon: "Due soon", unknown: "Date not known yet" }[status] || status;
  }
  var GLOSSARY = [
    ["HVAC", "Your heating and cooling system (furnace and air conditioner)."],
    ["Warranty", "A maker or builder promise to repair or replace covered problems for a set time. The warranty papers control what is covered."],
    ["Shut-off valve", "The handle that stops water or gas to the whole house."],
    ["Reserve / set-aside", "Money you save each month for big repairs later."],
    ["Lifetime cost", "A guess of what big parts of the home will cost over the years. It is not a bill."],
    ["Care Light", "A reminder that a job is due, like the oil light in a car."],
    ["Successor", "The person you name to help with the record later. Naming them gives no access today."],
    ["Trusted helper", "A person you allow to see what is due and mark jobs done. They cannot transfer or delete."],
    ["Transfer", "Handing the home record to the next owner when the home is sold."],
    ["Estimate", "A best guess of cost. The real price can be higher or lower."]
  ];
  var WHO_SEES = [
    ["You, the owner", "Everything. Only you can transfer or delete the record."],
    ["Co-owner", "The same as you. Both of you must agree to transfer."],
    ["Trusted helper", "What is due, and marking jobs done. No money papers. No transfer. No delete."],
    ["Successor (named for later)", "Nothing today. Access only after papers are checked."],
    ["Builder, realtor, contractor", "Only the parts you share, for as long as you allow. You can take access away."],
    ["Anyone with a report link", "In the full product: only the report you shared, until it expires or you turn it off. Copies they download cannot be taken back. This test build has no expiring links — do not share real records with it."]
  ];
  var EMERGENCY_FIELDS = [
    ["water", "Water shut-off is here"], ["gas", "Gas shut-off is here"],
    ["power", "Power breaker box is here"], ["helper", "Call this helper (name and phone)"],
    ["plumber", "Plumber (name and phone)"], ["electrician", "Electrician (name and phone)"]
  ];
  // Provenance: every fact labeled by source + verification level; never "verified" by default.
  var VERIFICATION = { self_reported: "Reported — not verified (not independently checked)", document: "Documented (Document on file)",
    professional: "Builder/contractor-reported", public_record: "Public record (source + date shown)", estimate: "Estimate — planning only" };
  function provenanceLabel(r) {
    var level = (r && VERIFICATION[r.verification]) ? r.verification : "self_reported";
    return "Source: " + ((r && (r.source || r.by)) || "unknown") + " · " + VERIFICATION[level];
  }
  function warrantyStatus(r, now) {
    if (!r || r.type !== "warranty") return null;
    var t = Date.parse(r.expires || ""); if (isNaN(t)) return { status: "unknown", daysLeft: null, label: "Expiry not recorded" };
    var days = Math.round((t - (now || Date.now())) / 86400000);
    return { status: days < 0 ? "expired" : days <= 90 ? "expiring_soon" : "active", daysLeft: days,
      label: days < 0 ? "Expired " + Math.abs(days) + " days ago" : days + " days of coverage left" };
  }
  function money(n) { n = Number(n); return "$" + (Number.isFinite(n) ? n : 0).toLocaleString("en-US"); }
  var api = { ROLES: ROLES, can: can, PLANS: PLANS, BUILDER_PRICING: BUILDER_PRICING, builderCost: builderCost,
    SYSTEMS: SYSTEMS, lifetimeForecast: lifetimeForecast, CARE_TASKS: CARE_TASKS, careLights: careLights,
    completeness: completeness, searchProperties: searchProperties, transferChecklist: transferChecklist,
    validateRecord: validateRecord, money: money, MODES: MODES, modeById: modeById, nextThree: nextThree,
    plainDue: plainDue, plainStatus: plainStatus, GLOSSARY: GLOSSARY, WHO_SEES: WHO_SEES, EMERGENCY_FIELDS: EMERGENCY_FIELDS, VERIFICATION: VERIFICATION, provenanceLabel: provenanceLabel, warrantyStatus: warrantyStatus };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OrivazCore = api;
})(typeof window !== "undefined" ? window : globalThis);
