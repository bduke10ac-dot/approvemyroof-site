/* Orivaz Wave D BUILD 4 — Assets & Work Orders (owned code, offline, sample data only).
   Source: wave-d-fidelity/slice-09.md [86] ServiceChannel and Orivaz
   S9-043 loop Location→Assets→Problem→Work Order→Contractor→Repair→Invoice→History
   S9-044 technician flow · S9-047 roof worked example · S9-050 14-system hierarchy
   S9-051 per-asset fields · S9-052 Request Service prefilled · S9-054 warranty routing
   S9-055 triage · S9-058 QR → job → photos → work → warranty → done (ridiculously easy)
   Pure logic, no DOM. Browser: window.OrivazAssets · Node: module.exports.
   No network, no sends, no real data. Triage is deterministic rules, NOT AI. */
(function (root) {
  "use strict";

  /* ---------- S9-050: the 14 systems, grouped as a hierarchy ---------- */
  var SYSTEMS = [
    { key: "roof",         label: "Roof",         group: "Exterior",       trade: "Roofing",    typicalLife: 22 },
    { key: "siding",       label: "Siding",       group: "Exterior",       trade: "Siding",     typicalLife: 30 },
    { key: "gutters",      label: "Gutters",      group: "Exterior",       trade: "Gutters",    typicalLife: 20 },
    { key: "windows",      label: "Windows",      group: "Exterior",       trade: "Windows",    typicalLife: 25 },
    { key: "foundation",   label: "Foundation",   group: "Structure",      trade: "Foundation", typicalLife: 75 },
    { key: "garage_door",  label: "Garage door",  group: "Exterior",       trade: "Garage door",typicalLife: 18 },
    { key: "hvac",         label: "HVAC",         group: "Comfort & water",trade: "HVAC",       typicalLife: 15 },
    { key: "water_heater", label: "Water heater", group: "Comfort & water",trade: "Plumbing",   typicalLife: 11 },
    { key: "plumbing",     label: "Plumbing",     group: "Comfort & water",trade: "Plumbing",   typicalLife: 40 },
    { key: "electrical",   label: "Electrical",   group: "Power & safety", trade: "Electrical", typicalLife: 40 },
    { key: "appliances",   label: "Appliances",   group: "Kitchen & laundry", trade: "Appliance repair", typicalLife: 12 },
    { key: "solar",        label: "Solar",        group: "Power & safety", trade: "Solar",      typicalLife: 25 },
    { key: "septic",       label: "Septic",       group: "Site",           trade: "Septic",     typicalLife: 30 },
    { key: "pool",         label: "Pool",         group: "Site",           trade: "Pool service", typicalLife: 15 }
  ];
  var SYSTEM_BY_KEY = {};
  SYSTEMS.forEach(function (s) { SYSTEM_BY_KEY[s.key] = s; });

  function hierarchyPath(systemKey) {
    var s = SYSTEM_BY_KEY[systemKey];
    if (!s) throw new Error("unknown system: " + systemKey);
    return ["Home", s.group, s.label];
  }
  function groupedSystems() {
    var out = [], seen = {};
    SYSTEMS.forEach(function (s) {
      if (!seen[s.group]) { seen[s.group] = { group: s.group, systems: [] }; out.push(seen[s.group]); }
      seen[s.group].systems.push(s);
    });
    return out;
  }

  /* ---------- S9-051: per-asset record ---------- */
  var ASSET_FIELDS = ["manufacturer", "model", "serial", "installer", "installDate",
    "warrantyManufacturerUntil", "warrantyWorkmanshipUntil", "expectedLifeYears"];

  function createAsset(systemKey, data) {
    var sys = SYSTEM_BY_KEY[systemKey];
    if (!sys) throw new Error("unknown system: " + systemKey);
    data = data || {};
    var a = {
      id: data.id || ("asset-" + systemKey),
      system: systemKey, label: data.label || sys.label, group: sys.group, trade: sys.trade,
      present: data.present !== false,
      manufacturer: data.manufacturer || "", model: data.model || "", serial: data.serial || "",
      installer: data.installer || "", installDate: data.installDate || "",
      warrantyManufacturerUntil: data.warrantyManufacturerUntil || "",
      warrantyWorkmanshipUntil: data.warrantyWorkmanshipUntil || "",
      expectedLifeYears: data.expectedLifeYears || sys.typicalLife,
      manuals: data.manuals || [], documents: data.documents || [], photos: data.photos || [],
      history: data.history || [], lastServiceDate: data.lastServiceDate || "",
      totalRepairCost: data.totalRepairCost || 0, notes: data.notes || ""
    };
    ["installDate", "warrantyManufacturerUntil", "warrantyWorkmanshipUntil"].forEach(function (f) {
      if (a[f] && isNaN(Date.parse(a[f]))) throw new Error(f + " is not a valid date: " + a[f]);
    });
    return a;
  }

  function completeness(asset) {
    if (!asset.present) return { filled: 0, of: ASSET_FIELDS.length, pct: 0, missing: ASSET_FIELDS.slice() };
    var missing = ASSET_FIELDS.filter(function (f) { return !asset[f]; });
    var filled = ASSET_FIELDS.length - missing.length;
    return { filled: filled, of: ASSET_FIELDS.length, pct: Math.round(100 * filled / ASSET_FIELDS.length), missing: missing };
  }

  function yearsBetween(iso, now) {
    var t = Date.parse(iso); if (isNaN(t)) return null;
    return ((now || Date.now()) - t) / (365.25 * 24 * 3600 * 1000);
  }
  function assetAge(asset, now) {
    var y = yearsBetween(asset.installDate, now);
    return y === null ? null : Math.max(0, Math.round(y * 10) / 10);
  }
  function remainingLife(asset, now) {
    var age = assetAge(asset, now);
    if (age === null || !asset.expectedLifeYears) return { yearsLeft: null, status: "unknown" };
    var left = Math.round((asset.expectedLifeYears - age) * 10) / 10;
    return { yearsLeft: left, status: left <= 0 ? "past_expected_life" : left <= 2 ? "due_soon" : "ok" };
  }

  /* Warranty: manufacturer and workmanship tracked separately (S9-054/055). */
  function warrantyStatus(untilISO, now) {
    if (!untilISO) return { status: "unknown", until: "", daysLeft: null };
    var t = Date.parse(untilISO); if (isNaN(t)) return { status: "unknown", until: untilISO, daysLeft: null };
    var days = Math.floor((t - (now || Date.now())) / 86400000);
    return { status: days < 0 ? "expired" : days <= 90 ? "expiring_soon" : "active", until: untilISO, daysLeft: days };
  }
  function assetWarranties(asset, now) {
    var m = warrantyStatus(asset.warrantyManufacturerUntil, now);
    var w = warrantyStatus(asset.warrantyWorkmanshipUntil, now);
    return { manufacturer: m, workmanship: w,
      anyActive: m.status === "active" || m.status === "expiring_soon" ||
                 w.status === "active" || w.status === "expiring_soon" };
  }

  /* ---------- S9-055 triage (rules, labelled as such — no AI claim) ---------- */
  var STORM_WORDS = ["storm", "hail", "wind", "fallen", "tree", "tornado", "hurricane"];
  var MAINT_WORDS = ["filter", "tune", "clean", "inspect", "inspection", "flush", "service due", "annual"];
  function triage(asset, problem, now) {
    var p = String(problem || "").toLowerCase();
    var w = assetWarranties(asset, now);
    var storm = STORM_WORDS.some(function (x) { return p.indexOf(x) >= 0; });
    if (storm && (asset.system === "roof" || asset.system === "siding" || asset.system === "gutters" || asset.system === "windows")) {
      return { route: "insurance_guidance", label: "Possible storm damage — insurance guidance + contractor inspection",
        choices: ["Contractor inspection", "Insurance guidance", "Warranty service"],
        reason: "Storm words in the problem on an exterior system. Document first; do not assume coverage." };
    }
    if (w.anyActive) {
      var which = (w.manufacturer.status === "active" || w.manufacturer.status === "expiring_soon")
        ? "manufacturer warranty until " + w.manufacturer.until
        : "workmanship warranty until " + w.workmanship.until;
      return { route: "warranty", label: "Start warranty claim first — " + which,
        choices: ["Warranty service", "Contractor inspection"],
        reason: "Coverage appears active, so route covered work to the right provider before paying (S9-054)." };
    }
    if (MAINT_WORDS.some(function (x) { return p.indexOf(x) >= 0; })) {
      return { route: "maintenance", label: "Maintenance visit", choices: ["Maintenance visit", "Contractor inspection"],
        reason: "Problem reads as routine upkeep, and no warranty is active." };
    }
    return { route: "owner_paid", label: "Owner-paid repair", choices: ["Contractor inspection", "Owner-paid repair"],
      reason: "No active warranty found and no storm/maintenance signals. Get an inspection and a written price first." };
  }

  /* ---------- S9-052: Request Service, prefilled from the asset ---------- */
  function priorRepairs(asset) {
    return (asset.history || []).filter(function (h) { return h.type === "repair" || h.type === "service"; });
  }
  function prefillServiceRequest(asset, problem, now) {
    if (!asset.present) throw new Error(asset.label + " is marked not present in this home");
    var age = assetAge(asset, now), w = assetWarranties(asset, now), life = remainingLife(asset, now);
    var priors = priorRepairs(asset);
    var lines = [
      asset.label + ([asset.manufacturer, asset.model].filter(Boolean).length
        ? ": " + [asset.manufacturer, asset.model].filter(Boolean).join(" ") : ""),
      asset.serial ? "Serial " + asset.serial : null,
      asset.installDate ? "Installed " + asset.installDate + (age !== null ? " (age " + age + " yrs)" : "") : null,
      asset.installer ? "Installer " + asset.installer : null,
      "Manufacturer warranty: " + w.manufacturer.status + (w.manufacturer.until ? " until " + w.manufacturer.until : ""),
      "Workmanship warranty: " + w.workmanship.status + (w.workmanship.until ? " until " + w.workmanship.until : ""),
      life.yearsLeft !== null ? "Expected life left: " + life.yearsLeft + " yrs (" + life.status + ")" : null,
      priors.length ? "Previous repairs: " + priors.map(function (h) { return h.date + " " + h.title; }).join("; ") : "Previous repairs: none on record",
      asset.manuals.length ? "Manuals on file: " + asset.manuals.join(", ") : "Manuals on file: none",
      "Problem: " + (problem || "(describe the problem)")
    ].filter(Boolean);
    return {
      assetId: asset.id, system: asset.system, trade: asset.trade,
      problem: problem || "", brief: lines.join("\n"),
      equipment: [asset.manufacturer, asset.model].filter(Boolean).join(" "),
      ageYears: age, installer: asset.installer,
      warranty: w, priorRepairCount: priors.length,
      triage: triage(asset, problem, now)
    };
  }

  /* ---------- S9-043/044: work-order loop + technician flow ---------- */
  var WO_FLOW = ["requested", "accepted", "scheduled", "checked_in", "in_progress", "completed", "invoiced", "closed"];
  var WO_LABELS = { requested: "Requested", accepted: "Accepted by contractor", scheduled: "Scheduled",
    checked_in: "Contractor checked in", in_progress: "Work in progress", completed: "Work completed",
    invoiced: "Invoiced", closed: "Closed — in home history", cancelled: "Cancelled" };
  var seq = 0;
  function nextId(prefix) { seq += 1; return prefix + "-" + Date.now().toString(36) + "-" + seq; }

  function createWorkOrder(request, opts) {
    opts = opts || {};
    if (!request || !request.assetId) throw new Error("work order needs a prefilled service request");
    if (!String(request.problem || "").trim()) throw new Error("describe the problem before requesting service");
    var wo = {
      id: opts.id || nextId("wo"), assetId: request.assetId, system: request.system, trade: request.trade,
      problem: request.problem, brief: request.brief, triageRoute: request.triage.route,
      status: "requested", contractor: opts.contractor || "", scheduledFor: opts.scheduledFor || "",
      createdAt: opts.now || new Date().toISOString(),
      photos: [], workPerformed: "", parts: [], minutes: 0, warrantyOffered: "",
      invoice: null, historyEntryId: null,
      log: [{ status: "requested", at: opts.now || new Date().toISOString(), note: "Service requested from asset" }]
    };
    wo.jobCode = jobCodeFor(wo.id);
    return wo;
  }

  function transition(wo, to, opts) {
    opts = opts || {};
    if (to === "cancelled") {
      if (wo.status === "closed" || wo.status === "cancelled") throw new Error("cannot cancel a " + wo.status + " work order");
    } else {
      var cur = WO_FLOW.indexOf(wo.status), nxt = WO_FLOW.indexOf(to);
      if (nxt < 0) throw new Error("unknown status: " + to);
      if (nxt !== cur + 1) throw new Error("work order must go " + wo.status + " → " + WO_FLOW[cur + 1] + ", not → " + to);
      if (to === "accepted" && !(opts.contractor || wo.contractor)) throw new Error("name the contractor accepting the job");
      if (to === "scheduled" && !(opts.scheduledFor || wo.scheduledFor)) throw new Error("pick a scheduled date/time");
      if (to === "completed" && !String(opts.workPerformed || wo.workPerformed).trim())
        throw new Error("record the work performed before completing");
      if (to === "invoiced" && !wo.invoice) throw new Error("attach the invoice before marking invoiced");
      if (to === "closed" && !wo.historyEntryId) throw new Error("invoice must land in home history before closing");
    }
    if (opts.contractor) wo.contractor = opts.contractor;
    if (opts.scheduledFor) wo.scheduledFor = opts.scheduledFor;
    if (opts.workPerformed) wo.workPerformed = opts.workPerformed;
    if (opts.photos) wo.photos = wo.photos.concat(opts.photos);
    if (opts.parts) wo.parts = wo.parts.concat(opts.parts);
    if (opts.minutes) wo.minutes += opts.minutes;
    if (opts.warrantyOffered) wo.warrantyOffered = opts.warrantyOffered;
    wo.status = to;
    wo.log.push({ status: to, at: opts.now || new Date().toISOString(), note: opts.note || WO_LABELS[to] });
    return wo;
  }

  /* Contractor checklist (S9-058: QR → job → photos → work → warranty → done). */
  function contractorChecklist(wo) {
    var idx = WO_FLOW.indexOf(wo.status);
    return [
      { step: "Open the job (scan QR / enter job code)", done: true },
      { step: "Check in on arrival", done: idx >= WO_FLOW.indexOf("checked_in") },
      { step: "Photos of the problem and the finished work", done: wo.photos.length > 0 },
      { step: "Work performed + parts/time", done: !!wo.workPerformed },
      { step: "Warranty on this work (if any)", done: !!wo.warrantyOffered },
      { step: "Invoice", done: !!wo.invoice },
      { step: "Done — saved to home history", done: wo.status === "closed" }
    ];
  }

  /* ---------- Invoice → history (S9-043 tail of the loop) ---------- */
  function makeInvoice(wo, lines, opts) {
    opts = opts || {};
    if (!lines || !lines.length) throw new Error("invoice needs at least one line");
    var clean = lines.map(function (l) {
      var amount = Number(l.amount);
      if (!String(l.description || "").trim()) throw new Error("every invoice line needs a description");
      if (!isFinite(amount) || amount < 0) throw new Error("invoice amounts must be numbers ≥ 0");
      return { description: l.description, amount: Math.round(amount * 100) / 100 };
    });
    var subtotal = Math.round(clean.reduce(function (a, l) { return a + l.amount; }, 0) * 100) / 100;
    var taxRate = Number(opts.taxRate || 0);
    var tax = Math.round(subtotal * taxRate * 100) / 100;
    wo.invoice = { id: opts.id || nextId("inv"), workOrderId: wo.id, contractor: wo.contractor,
      date: opts.date || new Date().toISOString().slice(0, 10), lines: clean,
      subtotal: subtotal, taxRate: taxRate, tax: tax, total: Math.round((subtotal + tax) * 100) / 100,
      paidBy: opts.paidBy || "owner" }; /* owner | warranty | insurance — recorded, never assumed */
    return wo.invoice;
  }

  /* Lands the finished job on the asset: history entry, spend, last service.
     Replacement optionally refreshes the asset's identity/warranty (S9-051 replacement history). */
  function invoiceToHistory(asset, wo, opts) {
    opts = opts || {};
    if (!wo.invoice) throw new Error("no invoice to file — invoice the job first");
    if (wo.assetId !== asset.id) throw new Error("work order belongs to a different asset");
    if (wo.historyEntryId) throw new Error("this job is already in home history");
    var entry = {
      id: nextId("hist"), type: opts.replacement ? "replacement" : "repair",
      date: wo.invoice.date, title: wo.workPerformed || wo.problem,
      contractor: wo.contractor, workOrderId: wo.id, invoiceId: wo.invoice.id,
      cost: wo.invoice.total, paidBy: wo.invoice.paidBy,
      path: hierarchyPath(asset.system).concat(["Service History"]).join(" → "),
      photos: wo.photos.slice(), parts: wo.parts.slice(), minutes: wo.minutes,
      warrantyOffered: wo.warrantyOffered || ""
    };
    asset.history.push(entry);
    asset.history.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    asset.totalRepairCost = Math.round((asset.totalRepairCost + entry.cost) * 100) / 100;
    asset.lastServiceDate = entry.date;
    if (opts.replacement) {
      ["manufacturer", "model", "serial", "installer"].forEach(function (f) { if (opts.replacement[f]) asset[f] = opts.replacement[f]; });
      asset.installDate = opts.replacement.installDate || entry.date;
      if (opts.replacement.warrantyManufacturerUntil) asset.warrantyManufacturerUntil = opts.replacement.warrantyManufacturerUntil;
      if (opts.replacement.warrantyWorkmanshipUntil) asset.warrantyWorkmanshipUntil = opts.replacement.warrantyWorkmanshipUntil;
    }
    wo.historyEntryId = entry.id;
    return entry;
  }

  /* ---------- S9-058 QR job flow, local ----------
     Payload + link + short job code are real and parseable. The on-screen tile is a
     deterministic demo pattern, NOT a camera-scannable QR — a real QR encoder +
     signed expiring token is a backend step. Code entry / link open the same job. */
  function hashCode(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h;
  }
  function jobCodeFor(workOrderId) {
    var alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; /* no look-alikes */
    var h = hashCode("orivaz-job:" + workOrderId), code = "";
    for (var i = 0; i < 6; i++) { code += alphabet[h % alphabet.length]; h = Math.floor(h / alphabet.length) + hashCode(code); }
    return code;
  }
  function qrPayload(homeId, wo) {
    return "orivaz://job/" + encodeURIComponent(homeId) + "/" + encodeURIComponent(wo.id) + "?code=" + wo.jobCode;
  }
  function jobLink(wo) { return "#/job/" + wo.jobCode; }
  function parseJobCode(input) {
    var s = String(input || "").trim();
    if (!s) return null;
    var m = s.match(/[?&]code=([A-Za-z0-9]{6})/) || s.match(/#\/job\/([A-Za-z0-9]{6})/) || s.match(/^([A-Za-z0-9]{6})$/);
    return m ? m[1].toUpperCase() : null;
  }
  function openJobByCode(workOrders, input) {
    var code = parseJobCode(input);
    if (!code) throw new Error("that does not look like an Orivaz job code, link, or QR payload");
    var wo = workOrders.filter(function (w) { return w.jobCode === code; })[0];
    if (!wo) throw new Error("no local job matches code " + code + " (sample data lives on this device only)");
    return wo;
  }
  /* Deterministic 21×21 demo tile modules (finder squares + hashed cells). */
  function demoTileModules(payload) {
    var n = 21, grid = [], h = hashCode(payload);
    for (var y = 0; y < n; y++) { grid.push([]); for (var x = 0; x < n; x++) {
      h = (h * 1103515245 + 12345) >>> 0; grid[y].push((h >> 16) % 2 === 0);
    } }
    function finder(fx, fy) {
      for (var y = 0; y < 7; y++) for (var x = 0; x < 7; x++)
        grid[fy + y][fx + x] = x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
    }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    return grid;
  }

  /* ---------- Summary for the home screen ---------- */
  function summarize(assets, workOrders, now) {
    var present = assets.filter(function (a) { return a.present; });
    return {
      systemsPresent: present.length, systemsTotal: SYSTEMS.length,
      warrantyExpiringSoon: present.filter(function (a) {
        var w = assetWarranties(a, now);
        return w.manufacturer.status === "expiring_soon" || w.workmanship.status === "expiring_soon";
      }).map(function (a) { return a.label; }),
      pastExpectedLife: present.filter(function (a) { return remainingLife(a, now).status === "past_expected_life"; })
        .map(function (a) { return a.label; }),
      openWorkOrders: workOrders.filter(function (w) { return w.status !== "closed" && w.status !== "cancelled"; }).length,
      lifetimeRepairSpend: Math.round(present.reduce(function (a, x) { return a + x.totalRepairCost; }, 0) * 100) / 100,
      avgCompletenessPct: present.length
        ? Math.round(present.reduce(function (a, x) { return a + completeness(x).pct; }, 0) / present.length) : 0
    };
  }

  /* ---------- Sample home (fictional — S9-047 roof + S9-052 HVAC worked examples) ---------- */
  function sampleHome() {
    var A = function (key, data) { return createAsset(key, data); };
    var assets = [
      A("roof", { manufacturer: "CertainTeed", model: "Landmark Pro (sample)", serial: "SAMPLE-ROOF-001",
        installer: "Sample Roofing Co. (fictional)", installDate: "2026-05-15",
        warrantyManufacturerUntil: "2076-05-15", warrantyWorkmanshipUntil: "2036-05-15", expectedLifeYears: 30,
        manuals: ["Roof warranty packet (sample)"], documents: ["Permit (sample)", "Install invoice (sample)"],
        photos: ["install-day.jpg (sample)"] }),
      A("hvac", { manufacturer: "Carrier", model: "3-ton heat pump (sample)", serial: "SAMPLE-HVAC-001",
        installer: "Sample Builder HVAC (fictional)", installDate: "2026-05-01",
        warrantyManufacturerUntil: "2036-05-01", warrantyWorkmanshipUntil: "2028-05-01", expectedLifeYears: 15,
        manuals: ["Owner manual (sample)"],
        history: [{ id: "hist-sample-1", type: "repair", date: "2030-06-10", title: "Capacitor replaced (sample)",
          contractor: "Sample HVAC (fictional)", cost: 240, paidBy: "owner" }],
        totalRepairCost: 240, lastServiceDate: "2030-06-10" }),
      A("water_heater", { manufacturer: "Rheem", model: "50-gal electric (sample)", serial: "SAMPLE-WH-001",
        installer: "Sample Plumbing (fictional)", installDate: "2026-04-20",
        warrantyManufacturerUntil: "2032-04-20", warrantyWorkmanshipUntil: "2027-04-20", expectedLifeYears: 11,
        manuals: ["Owner manual (sample)"] }),
      A("electrical", { manufacturer: "Square D", model: "200A panel (sample)", serial: "SAMPLE-EL-001",
        installer: "Sample Electric (fictional)", installDate: "2026-04-10",
        warrantyManufacturerUntil: "2036-04-10", warrantyWorkmanshipUntil: "2028-04-10", expectedLifeYears: 40 }),
      A("plumbing", { manufacturer: "PEX / PVC (sample)", model: "Whole-home (sample)", serial: "",
        installer: "Sample Plumbing (fictional)", installDate: "2026-04-15",
        warrantyManufacturerUntil: "", warrantyWorkmanshipUntil: "2028-04-15", expectedLifeYears: 40 }),
      A("windows", { manufacturer: "Sample Windows Inc. (fictional)", model: "Low-E double-hung (sample)", serial: "SAMPLE-WIN-SET",
        installer: "Sample Builder (fictional)", installDate: "2026-03-01",
        warrantyManufacturerUntil: "2046-03-01", warrantyWorkmanshipUntil: "2028-03-01", expectedLifeYears: 25 }),
      A("siding", { manufacturer: "Sample Siding (fictional)", model: "Fiber-cement lap (sample)", serial: "",
        installer: "Sample Builder (fictional)", installDate: "2026-03-15",
        warrantyManufacturerUntil: "2056-03-15", warrantyWorkmanshipUntil: "2028-03-15", expectedLifeYears: 30 }),
      A("gutters", { manufacturer: "Sample Gutters (fictional)", model: "6-inch seamless (sample)", serial: "",
        installer: "Sample Gutters (fictional)", installDate: "2026-05-20",
        warrantyManufacturerUntil: "2046-05-20", warrantyWorkmanshipUntil: "2031-05-20", expectedLifeYears: 20 }),
      A("appliances", { manufacturer: "Sample Appliances (fictional)", model: "Kitchen set (sample)", serial: "SAMPLE-APP-SET",
        installer: "Sample Builder (fictional)", installDate: "2026-05-25",
        warrantyManufacturerUntil: "2027-02-25", warrantyWorkmanshipUntil: "", expectedLifeYears: 12,
        manuals: ["Fridge manual (sample)", "Range manual (sample)", "Dishwasher manual (sample)"] }),
      A("foundation", { manufacturer: "Poured concrete (sample)", model: "Slab (sample)", serial: "",
        installer: "Sample Builder (fictional)", installDate: "2025-11-01",
        warrantyManufacturerUntil: "", warrantyWorkmanshipUntil: "2036-11-01", expectedLifeYears: 75 }),
      A("garage_door", { manufacturer: "Sample Garage Doors (fictional)", model: "Insulated 16-ft (sample)", serial: "SAMPLE-GD-001",
        installer: "Sample Garage Doors (fictional)", installDate: "2026-05-10",
        warrantyManufacturerUntil: "2031-05-10", warrantyWorkmanshipUntil: "2028-05-10", expectedLifeYears: 18 }),
      A("solar", { present: false, notes: "Not installed in the sample home." }),
      A("septic", { present: false, notes: "Sample home is on city sewer." }),
      A("pool", { present: false, notes: "No pool in the sample home." })
    ];
    return { id: "sample-home-001", name: "Sample Home", address: "123 Example Lane (fictional)",
      assets: assets, workOrders: [] };
  }

  var api = { SYSTEMS: SYSTEMS, SYSTEM_BY_KEY: SYSTEM_BY_KEY, ASSET_FIELDS: ASSET_FIELDS,
    hierarchyPath: hierarchyPath, groupedSystems: groupedSystems, createAsset: createAsset,
    completeness: completeness, assetAge: assetAge, remainingLife: remainingLife,
    warrantyStatus: warrantyStatus, assetWarranties: assetWarranties, triage: triage,
    priorRepairs: priorRepairs, prefillServiceRequest: prefillServiceRequest,
    WO_FLOW: WO_FLOW, WO_LABELS: WO_LABELS, createWorkOrder: createWorkOrder, transition: transition,
    contractorChecklist: contractorChecklist, makeInvoice: makeInvoice, invoiceToHistory: invoiceToHistory,
    jobCodeFor: jobCodeFor, qrPayload: qrPayload, jobLink: jobLink, parseJobCode: parseJobCode,
    openJobByCode: openJobByCode, demoTileModules: demoTileModules, summarize: summarize, sampleHome: sampleHome };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OrivazAssets = api;
})(typeof window !== "undefined" ? window : globalThis);
