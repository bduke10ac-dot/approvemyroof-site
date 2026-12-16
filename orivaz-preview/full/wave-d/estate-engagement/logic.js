/* Orivaz Wave D BUILD 10 — estate / emergency / engagement. Pure logic, no DOM/network.
   Browser: window.OrivazEstate · Node: module.exports. Sample/local only.
   Guardrails (MASTER-SPEC 2026-12-15 lines 63-71): successor = NO access today, not a will/POA;
   staged verified release, attorney-gated, freeze until verified / on dispute; grief UX, no upsell;
   life-stage self-selected, never age-gated/DOB; no shame/streaks; rewards local, no cash value. */
(function (root) {
  "use strict";
  var DISCLAIMER = "Orivaz is a home record, not a will, trust, or power of attorney, and not legal advice. " +
    "Naming a successor here gives them no access today and transfers nothing. Release requires verified " +
    "legal documents and attorney review; rules vary by state.";

  /* ---------- Estate readiness ---------- */
  var ESTATE_ITEMS = [
    { key: "successor_named", label: "Successor named (no access today)", w: 15, next: "Name one successor and a backup. They get nothing today." },
    { key: "executor_named", label: "Executor / estate manager identified", w: 10, next: "Note who your will names as executor (Orivaz does not create a will)." },
    { key: "will_located", label: "Will / trust location noted (not uploaded contents)", w: 15, next: "Record where the signed originals live and who holds copies." },
    { key: "poa_located", label: "Power of attorney location noted", w: 10, next: "Record where POA/health directives live; incapacity release is POA + attorney gated." },
    { key: "shutoffs_mapped", label: "Water / gas / electric shutoffs mapped with photos", w: 10, next: "Photograph each shutoff and label it in plain words." },
    { key: "systems_listed", label: "Systems, warranties & insurance listed", w: 10, next: "List HVAC, roof, water heater, warranties, insurer + policy location." },
    { key: "trades_listed", label: "Trusted trades & contacts listed", w: 5, next: "Add plumber, electrician, roofer, insurer, attorney contacts." },
    { key: "documents_vault", label: "Deed / closing / permit documents in vault", w: 10, next: "Add deed, closing packet, permits, surveys to the vault." },
    { key: "legacy_story", label: "Legacy story / home story written (kept separate)", w: 5, next: "Optional: the home's story, kept apart from legal records." },
    { key: "reviewed_year", label: "Reviewed in the last 12 months", w: 10, next: "Reconfirm successor, contacts, and locations once a year." }
  ];
  function estateReadiness(done) {
    done = done || {};
    var total = ESTATE_ITEMS.reduce(function (a, i) { return a + i.w; }, 0);
    var got = ESTATE_ITEMS.filter(function (i) { return done[i.key]; })
      .reduce(function (a, i) { return a + i.w; }, 0);
    var score = Math.round(100 * got / total);
    var gaps = ESTATE_ITEMS.filter(function (i) { return !done[i.key]; })
      .sort(function (a, b) { return b.w - a.w; })
      .map(function (i) { return { key: i.key, label: i.label, next: i.next }; });
    return { score: score, band: score >= 85 ? "Ready" : score >= 55 ? "Getting there" : "Just starting",
      gaps: gaps, nextThree: gaps.slice(0, 3), disclaimer: DISCLAIMER };
  }

  /* ---------- Successor staged release (attorney-gated state machine) ---------- */
  // Stages unlock in order only; every transition is audited. No stage = data access beyond its scope.
  var RELEASE_STAGES = [
    { id: 0, key: "named", label: "Named — no access", scope: [] },
    { id: 1, key: "executor_packet", label: "Stage 1: Executor packet", scope: ["shutoffs", "systems", "warranties", "insurance_location", "due_tasks", "trades", "first_steps"] },
    { id: 2, key: "records_readonly", label: "Stage 2: Records, read-only", scope: ["shutoffs", "systems", "warranties", "insurance_location", "due_tasks", "trades", "first_steps", "timeline", "documents", "photos"] },
    { id: 3, key: "manager_transfer", label: "Stage 3: Manager transfer", scope: ["full_record_management"] }
  ];
  function newSuccessorPlan(o) {
    o = o || {};
    if (!o.successor) throw new Error("successor name required (sample label ok)");
    return { successor: o.successor, backup: o.backup || null,
      heirs: (o.heirs || []).slice(), manager: null, // heirs read-only; exactly one manager at stage 3
      stage: 0, status: "named_no_access", frozen: false, freezeReason: null,
      verified: { deathCertificate: false, lettersTestamentary: false, poa: false, attorney: false },
      claimType: null, audit: [{ at: o.at || "sample", event: "successor_named_no_access", by: "owner" }] };
  }
  function audit(p, event, by, at) { p.audit.push({ at: at || "sample", event: event, by: by || "system" }); return p; }
  function submitClaim(p, claimType, by, at) { // death | incapacity
    if (claimType !== "death" && claimType !== "incapacity") throw new Error("claimType must be death or incapacity");
    if (p.stage > 0) throw new Error("release already started");
    p.claimType = claimType; p.status = "claim_submitted_frozen"; p.frozen = true;
    p.freezeReason = "Frozen until documents and attorney review are verified.";
    return audit(p, "claim_submitted_" + claimType + "_frozen", by, at);
  }
  function verifyDocument(p, doc, by, at) {
    if (!p.claimType) throw new Error("no claim submitted");
    if (!(doc in p.verified)) throw new Error("unknown document: " + doc);
    p.verified[doc] = true; return audit(p, "verified_" + doc, by, at);
  }
  function releaseBlockers(p) {
    var b = [];
    if (!p.claimType) b.push("No claim submitted — successor has no access.");
    if (p.claimType === "death") {
      if (!p.verified.deathCertificate) b.push("Death certificate not verified.");
      if (!p.verified.lettersTestamentary) b.push("Letters testamentary / court authority not verified.");
    }
    if (p.claimType === "incapacity" && !p.verified.poa) b.push("Power of attorney not verified (incapacity is POA-gated).");
    if (p.claimType && !p.verified.attorney) b.push("Attorney review not completed — release is attorney-gated.");
    if (p.frozen && p.freezeReason && /dispute/i.test(p.freezeReason)) b.push("Frozen: " + p.freezeReason);
    return b;
  }
  function advanceStage(p, by, at) {
    var blockers = releaseBlockers(p);
    if (blockers.length) throw new Error("Release blocked: " + blockers.join(" "));
    if (p.stage >= 3) throw new Error("already at final stage");
    p.stage += 1; p.frozen = false; p.freezeReason = null;
    p.status = RELEASE_STAGES[p.stage].key;
    if (p.stage === 3) p.manager = p.successor; // one manager; heirs stay read-only
    return audit(p, "advanced_to_stage_" + p.stage + "_" + p.status, by, at);
  }
  function freezeForDispute(p, reason, by, at) {
    p.frozen = true; p.freezeReason = "dispute: " + (reason || "heir dispute — frozen until resolved with attorney/court");
    p.status = "frozen_dispute"; return audit(p, "frozen_dispute", by, at);
  }
  function successorScope(p) { // what the successor can see right now
    if (p.frozen || p.stage === 0) return [];
    return RELEASE_STAGES[p.stage].scope.slice();
  }
  function executorPacket(home) { // stage-1 content shape; sample values only in UI
    home = home || {};
    return { shutoffs: home.shutoffs || [], systems: home.systems || [], warranties: home.warranties || [],
      insuranceLocation: home.insuranceLocation || "not recorded", dueTasks: home.dueTasks || [],
      trades: home.trades || [],
      firstSteps: ["Secure the home and pets.", "Find shutoffs before touching systems.",
        "Call the insurer and the estate attorney.", "Do not throw away documents or mail.",
        "Grief first: nothing here needs upselling or rushing."] };
  }

  /* ---------- Emergency / disaster / vacation modes ---------- */
  var MODES = {
    emergency: { label: "Emergency", blurb: "Burst pipe, no heat, storm damage — shutoffs and who to call, in ≤2 taps.",
      checklist: ["Shut off water / gas / power if unsafe", "Call 911 for fire, gas smell, or injury",
        "Call insurer + trusted trade", "Photograph damage before cleanup", "Start a claim note with date/time"] },
    disaster: { label: "Disaster", blurb: "Before, during, after a storm/flood/fire. Offline card + documents.",
      checklist: ["Before: charge phones, fill tubs, secure outdoor items, grab paper packet",
        "During: safest room, away from windows; never walk through floodwater",
        "After: check shutoffs, photograph everything, call insurer",
        "Keep receipts for every emergency repair", "Beware door-to-door contractors; verify license/insurance"] },
    vacation: { label: "Vacation / away", blurb: "Home looks lived-in, helper sees only what they need, auto-expires on return.",
      checklist: ["Thermostat set, water heater vacation mode if fitted", "Main water off if away >3 days (note sprinkler/fire needs)",
        "Mail/packages held or collected", "Lights on timers", "Trusted helper named with limited, expiring view",
        "Fridge perishables cleared, trash out"] }
  };
  function modePlan(mode, opts) {
    opts = opts || {};
    var m = MODES[mode]; if (!m) throw new Error("unknown mode: " + mode);
    var plan = { mode: mode, label: m.label, blurb: m.blurb, checklist: m.checklist.slice(),
      helperView: mode === "vacation" ? ["shutoffs", "due_tasks", "emergency_contacts"] : ["shutoffs", "emergency_contacts"],
      helperNeverSees: ["documents", "insurance_policy_numbers", "estate", "financials", "full_timeline"] };
    if (mode === "vacation") {
      if (!opts.returnDate || isNaN(Date.parse(opts.returnDate))) throw new Error("vacation mode needs a return date (helper view auto-expires)");
      plan.returnDate = opts.returnDate; plan.helperExpires = opts.returnDate;
    }
    return plan;
  }
  function emergencyCard(home) { // printable, redacted: no policy numbers / financials / estate
    home = home || {};
    return { title: "Emergency card — " + (home.label || "Sample home"),
      shutoffs: home.shutoffs || [], contacts: home.emergencyContacts || [],
      note: "Print me. Keep on the fridge. No policy numbers or private records on this card." };
  }

  /* ---------- Badges / points / rewards (local only, no cash, no shame/streaks) ---------- */
  var POINT_ACTIONS = { add_document: 20, add_photo: 10, complete_care_task: 15, map_shutoff: 25,
    name_successor: 30, annual_review: 50, add_warranty: 20, invite_helper: 15, emergency_card_printed: 20 };
  var BADGES = [
    { key: "first_steps", label: "First Steps", at: 50 }, { key: "record_keeper", label: "Record Keeper", at: 150 },
    { key: "safety_ready", label: "Safety Ready", at: 300 }, { key: "legacy_guardian", label: "Legacy Guardian", at: 500 },
    { key: "certified_home_path", label: "Certified Orivaz Home path", at: 800 }
  ];
  var REWARDS = [ // local recognition only — never cash, never a purchase promise
    { key: "annual_report", label: "Annual home health report (sample)", cost: 200 },
    { key: "paper_packet", label: "Large-print paper packet (sample)", cost: 300 },
    { key: "certified_badge", label: "Certified Orivaz Home badge review (sample)", cost: 800 }
  ];
  function newEngagement() { return { points: 0, awarded: {}, redeemed: [] }; }
  function award(e, action, dedupeKey) { // idempotent per dedupeKey; no streaks, no penalties, points never expire down
    var pts = POINT_ACTIONS[action]; if (!pts) throw new Error("unknown action: " + action);
    var k = dedupeKey || action;
    if (e.awarded[k]) return { awarded: 0, duplicate: true, points: e.points, badges: badgesFor(e.points) };
    e.awarded[k] = action; e.points += pts;
    return { awarded: pts, duplicate: false, points: e.points, badges: badgesFor(e.points) };
  }
  function badgesFor(points) { return BADGES.filter(function (b) { return points >= b.at; }).map(function (b) { return b.key; }); }
  function nextBadge(points) { var n = BADGES.filter(function (b) { return points < b.at; })[0];
    return n ? { key: n.key, label: n.label, pointsToGo: n.at - points } : null; }
  function redeem(e, rewardKey) {
    var r = REWARDS.filter(function (x) { return x.key === rewardKey; })[0];
    if (!r) throw new Error("unknown reward: " + rewardKey);
    if (e.redeemed.indexOf(rewardKey) >= 0) throw new Error("already redeemed (local sample)");
    if (e.points < r.cost) throw new Error("Not enough points yet — " + (r.cost - e.points) + " to go. No pressure, points don't expire.");
    e.points -= r.cost; e.redeemed.push(rewardKey);
    return { redeemed: rewardKey, pointsLeft: e.points, note: "Local sample reward. No cash value, nothing shipped or charged." };
  }

  /* ---------- Young → old lenses (self-selected, never age-gated) ---------- */
  var LENSES = {
    young: { label: "First home", bodyPx: 17, titlePx: 24, buttonPx: 52, focus: ["next 3 things only", "what-is-this explainers", "monthly set-aside", "no shame, no streaks"] },
    family: { label: "Family", bodyPx: 18, titlePx: 26, buttonPx: 56, focus: ["one reminder to the right person", "emergency card ≤2 taps", "safety defaults"] },
    senior: { label: "Large text / aging in place", bodyPx: 20, titlePx: 28, buttonPx: 64, focus: ["single column", "read-aloud", "trusted helper (no sensitive/transfer/delete)", "scam shield", "paper large-print"] },
    estate: { label: "Estate / heirs", bodyPx: 19, titlePx: 27, buttonPx: 60, focus: ["successor naming", "executor packet", "calm, no upsell"] }
  };
  function lens(key) { var l = LENSES[key]; if (!l) throw new Error("unknown lens: " + key);
    return Object.assign({ key: key, selfSelected: true, ageGated: false }, l); }

  var SAMPLE = { // fictional sample only — no real people, addresses, or policy numbers
    home: { label: "Sample home (fictional)", shutoffs: [
        { what: "Water main", where: "Front yard meter box + garage wall valve (sample)" },
        { what: "Gas", where: "Side of house at meter (sample)" },
        { what: "Electric panel", where: "Garage, left wall (sample)" }],
      systems: ["Roof 2021 (sample)", "HVAC 2022 (sample)", "Water heater 2023 (sample)"],
      warranties: ["Roof warranty on file (sample)"], insuranceLocation: "Vault: policy location noted, number not shown",
      dueTasks: ["HVAC filter (sample)"], trades: ["Sample Plumbing Co.", "Sample Electric Co."],
      emergencyContacts: [{ who: "Trusted neighbor (sample)", how: "555-0100 (fictional)" }] },
    estateDone: { successor_named: true, shutoffs_mapped: true, systems_listed: true, trades_listed: true }
  };

  var api = { DISCLAIMER: DISCLAIMER, ESTATE_ITEMS: ESTATE_ITEMS, estateReadiness: estateReadiness,
    RELEASE_STAGES: RELEASE_STAGES, newSuccessorPlan: newSuccessorPlan, submitClaim: submitClaim,
    verifyDocument: verifyDocument, releaseBlockers: releaseBlockers, advanceStage: advanceStage,
    freezeForDispute: freezeForDispute, successorScope: successorScope, executorPacket: executorPacket,
    MODES: MODES, modePlan: modePlan, emergencyCard: emergencyCard,
    POINT_ACTIONS: POINT_ACTIONS, BADGES: BADGES, REWARDS: REWARDS, newEngagement: newEngagement,
    award: award, badgesFor: badgesFor, nextBadge: nextBadge, redeem: redeem,
    LENSES: LENSES, lens: lens, SAMPLE: SAMPLE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OrivazEstate = api;
})(typeof window !== "undefined" ? window : globalThis);
