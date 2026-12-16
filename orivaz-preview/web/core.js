/* Orivaz core — pure logic, no DOM. Works in browser (window.OrivazCore) and Node (module.exports). */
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
  var PLANS = [
    { id: "essential", name: "Essential", price: 99, unit: "demo tier — not for sale in pilot", blurb: "The permanent record for one home.",
      features: ["Property history timeline", "Document vault", "Warranty tracking", "Shareable report link"] },
    { id: "plus", name: "Plus", price: 149, unit: "demo tier — not for sale in pilot", blurb: "Record + the oil-change light for your house.", popular: true,
      features: ["Everything in Essential", "Home Care Lights reminders", "Lifetime Cost forecast", "Transfer to next owner included"] },
    { id: "pro", name: "Pro", price: 249, unit: "demo tier — not for sale in pilot", blurb: "For sellers, landlords, and multi-home owners.",
      features: ["Everything in Plus", "Realtor-ready report pack", "Contractor scoped access", "Priority record review"] }
  ];
  var BUILDER_PRICING = { freeHomes: 10, perHome: 149, note: "Founding Builder pilot: first 10 closings free (done-for-you entry), then $149 per home." };
  function builderCost(homes) {
    if (!Number.isFinite(homes) || homes < 0) throw new Error("homes must be >= 0");
    return Math.max(0, homes - BUILDER_PRICING.freeHomes) * BUILDER_PRICING.perHome;
  }
  // Lifetime Cost Engine: typical system lifespans (years) + replacement cost ranges (USD, planning estimates only)
  var SYSTEMS = [
    { key: "roof", label: "Roof (shingle)", life: 22, low: 9000, high: 18000 },
    { key: "hvac", label: "HVAC system", life: 15, low: 7000, high: 14000 },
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
    { key: "hvac_filter", label: "Change HVAC filter", months: 3, why: "Dirty filters strain the system and raise bills.", skip: "Higher energy cost, shorter HVAC life." },
    { key: "smoke_co", label: "Test smoke & CO detectors", months: 6, why: "Detectors only help if they work.", skip: "Safety risk; may affect insurance." },
    { key: "gutters", label: "Clean gutters", months: 6, why: "Overflow rots fascia and floods foundations.", skip: "Water damage repairs cost far more." },
    { key: "hvac_service", label: "HVAC professional service", months: 12, why: "Keeps warranty valid and catches small faults.", skip: "Warranty claims can be denied for neglect." },
    { key: "water_heater_flush", label: "Flush water heater", months: 12, why: "Sediment kills efficiency and the tank.", skip: "Early tank failure / leak." },
    { key: "dryer_vent", label: "Clean dryer vent", months: 12, why: "Lint buildup is a fire hazard.", skip: "Fire risk, longer dry times." },
    { key: "termite", label: "Termite inspection", months: 12, why: "Early catch = cheap treatment.", skip: "Structural damage found late." },
    { key: "roof_check", label: "Roof & flashing check", months: 12, why: "Small leaks become big ceilings.", skip: "Interior water damage." },
    { key: "frost_covers", label: "Frost covers on outdoor faucets", months: 12, why: "Burst pipes flood walls.", skip: "Plumbing + drywall repair." },
    { key: "insurance_review", label: "Shop / review home insurance", months: 12, why: "Loyalty should be to your wallet, not a carrier.", skip: "Overpaying; wrong rebuild limits." }
  ];
  function careLights(property, completions, now) {
    now = now || Date.now(); completions = completions || {};
    var base = property && property.closingDate ? Date.parse(property.closingDate) : now;
    return CARE_TASKS.map(function (t) {
      var last = completions[t.key] ? Date.parse(completions[t.key]) : base;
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
    return properties.filter(function (p) {
      return [p.address, p.city, p.state, p.zip, p.builder, p.plan].join(" ").toLowerCase().indexOf(q) >= 0;
    });
  }
  function transferChecklist() {
    return ["Confirm new owner name + email", "Choose what transfers (records, warranties, documents)",
      "Revoke contractor/realtor scoped access", "Send shareable report to new owner",
      "New owner accepts — record ownership moves, history stays with the home"];
  }
  function validateRecord(r) {
    var errs = [];
    if (!r || !r.title || !String(r.title).trim()) errs.push("Title is required.");
    if (!r || ["repair","improvement","warranty","document","inspection","permit","claim","note"].indexOf(r.type) < 0) errs.push("Pick a record type.");
    if (r && r.date && isNaN(Date.parse(r.date))) errs.push("Date is not valid.");
    if (r && r.cost !== "" && r.cost != null && !(Number(r.cost) >= 0)) errs.push("Cost must be 0 or more.");
    return errs;
  }
  function money(n) { return "$" + Number(n || 0).toLocaleString("en-US"); }
  var api = { ROLES: ROLES, can: can, PLANS: PLANS, BUILDER_PRICING: BUILDER_PRICING, builderCost: builderCost,
    SYSTEMS: SYSTEMS, lifetimeForecast: lifetimeForecast, CARE_TASKS: CARE_TASKS, careLights: careLights,
    completeness: completeness, searchProperties: searchProperties, transferChecklist: transferChecklist,
    validateRecord: validateRecord, money: money };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OrivazCore = api;
})(typeof window !== "undefined" ? window : globalThis);
