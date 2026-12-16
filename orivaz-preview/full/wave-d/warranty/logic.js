/* Orivaz Warranty Engine — owned standalone logic (Wave D Build 2).
   Sources: MASTER-SPEC "Warranty: hub/wallet, auto-detect, registration assistant,
   transfer wizard/package, expiration/recall, claim from asset, annual checkup";
   slice-01 Warranty Center/Hub + expiry status (active/expiring <=90d/expired);
   slice-04 Warranty Center one-click; slice-10 N3 transferable-warranty flagging;
   SPEC §5.4 Warranty Health score; insurance routing maintenance vs warranty vs
   claim vs owner-pay. Sample data only. No network, no sends. All dates are
   injected (`today`, 'YYYY-MM-DD') so results are deterministic and testable. */
(function (root) {
  'use strict';
  var DAY = 86400000;
  function parseDate(s) {
    if (!s || typeof s !== 'string') return null;
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return null;
    var d = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return isFinite(d) ? d : null;
  }
  function fmtDate(ms) { return ms == null ? null : new Date(ms).toISOString().slice(0, 10); }
  function addDays(s, n) { var d = parseDate(s); return d == null ? null : fmtDate(d + n * DAY); }
  function daysBetween(a, b) { var x = parseDate(a), y = parseDate(b);
    return (x == null || y == null) ? null : Math.round((y - x) / DAY); }
  var clamp = function (n, lo, hi) { n = Number(n); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };

  /* ---------- 19 warranty categories ---------- */
  /* typicalYears is a planning estimate only, never a promise of coverage. */
  var CATEGORIES = [
    { key:'roof',            label:'Roof',                    plain:'Shingles and roof covering',     typicalYears:25, core:true,  registerHint:'Register with the shingle maker and keep the installer labor warranty separate.' },
    { key:'hvac',            label:'Heating & cooling',       plain:'Furnace, AC, heat pump',         typicalYears:10, core:true,  registerHint:'Registration often extends parts coverage — do it within the window on the paperwork.' },
    { key:'water-heater',    label:'Water heater',            plain:'Tank or tankless water heater',  typicalYears:6,  core:true,  registerHint:'Note tank vs parts terms; they often differ.' },
    { key:'plumbing',        label:'Plumbing',                plain:'Pipes, fixtures, sewer/water line', typicalYears:5, core:true, registerHint:'Keep fixture model numbers; cartridges are often covered for life.' },
    { key:'electrical',      label:'Electrical',              plain:'Panel, wiring, generator',       typicalYears:5,  core:true,  registerHint:'Panel and generator terms differ — record both.' },
    { key:'kitchen-appliances', label:'Kitchen appliances',   plain:'Fridge, range, dishwasher, microwave', typicalYears:5, core:true, registerHint:'Register each appliance separately; serial is on the door frame.' },
    { key:'laundry-appliances', label:'Laundry appliances',   plain:'Washer and dryer',               typicalYears:5,  core:false, registerHint:'Motor/drum terms often run longer than the rest.' },
    { key:'windows-doors',   label:'Windows & doors',         plain:'Windows, entry and patio doors', typicalYears:20, core:true,  registerHint:'Glass-seal failure is often covered longer than hardware.' },
    { key:'siding-exterior', label:'Siding & exterior',       plain:'Siding, gutters, exterior trim', typicalYears:20, core:false, registerHint:'Fade/chalk terms are usually shorter than the main term.' },
    { key:'foundation',      label:'Foundation & structure',  plain:'Foundation, framing, waterproofing', typicalYears:10, core:true, registerHint:'Builder structural terms often have year 1 / 2 / 10 tiers.' },
    { key:'flooring',        label:'Flooring',                plain:'Hardwood, LVP, tile, carpet',    typicalYears:15, core:false, registerHint:'Wear vs manufacturing-defect terms differ.' },
    { key:'paint-finishes',  label:'Paint & finishes',        plain:'Interior/exterior paint, cabinets, counters', typicalYears:5, core:false, registerHint:'Keep paint brand, color code, and sheen with the warranty.' },
    { key:'garage-door',     label:'Garage door & opener',    plain:'Door sections, springs, opener', typicalYears:10, core:false, registerHint:'Springs are often excluded or short-term.' },
    { key:'deck-outdoor',    label:'Deck & outdoor',          plain:'Deck, fence, patio, irrigation', typicalYears:10, core:false, registerHint:'Composite decking fade terms differ from structural terms.' },
    { key:'solar-energy',    label:'Solar & energy',          plain:'Panels, inverter, battery, EV charger', typicalYears:25, core:false, registerHint:'Panel, inverter, and workmanship terms are three different clocks.' },
    { key:'smart-home',      label:'Smart home & security',   plain:'Thermostat, locks, cameras, alarms', typicalYears:3, core:false, registerHint:'Keep account email used at setup with the record.' },
    { key:'pest-termite',    label:'Pest & termite',          plain:'Termite bond, pest contract',    typicalYears:1,  core:false, registerHint:'Bonds usually need a paid annual renewal to stay alive.' },
    { key:'builder',         label:'Builder warranty',        plain:'Whole-home builder coverage',    typicalYears:2,  core:true,  registerHint:'Log the walkthrough dates; year-1 lists are time-sensitive.' },
    { key:'home-warranty-plan', label:'Home warranty plan',   plain:'Paid service-contract plan',     typicalYears:1,  core:false, registerHint:'Note the service-call fee and what the plan excludes.' }
  ];
  var CAT = {}; CATEGORIES.forEach(function (c) { CAT[c.key] = c; });
  var CORE_KEYS = CATEGORIES.filter(function (c) { return c.core; }).map(function (c) { return c.key; });

  /* ---------- structured fields (one schema drives form, validation, packet) ---------- */
  var COVERAGE_TYPES = ['manufacturer','labor','builder','extended','plan','bond'];
  var FIELDS = [
    { key:'category',      label:'Category',              type:'select', required:true,  options:CATEGORIES.map(function(c){return c.key;}) },
    { key:'itemName',      label:'Item',                  type:'text',   required:true,  help:'e.g. "Roof — architectural shingles"' },
    { key:'brand',         label:'Brand / maker',         type:'text',   required:false },
    { key:'model',         label:'Model',                 type:'text',   required:false },
    { key:'serial',        label:'Serial number',         type:'text',   required:false },
    { key:'provider',      label:'Who stands behind it',  type:'text',   required:true,  help:'Manufacturer, installer, builder, or plan company' },
    { key:'coverageType',  label:'Coverage type',         type:'select', required:true,  options:COVERAGE_TYPES },
    { key:'startDate',     label:'Coverage starts',       type:'date',   required:true },
    { key:'endDate',       label:'Coverage ends',         type:'date',   required:false, help:'Or give term years and we work it out' },
    { key:'termYears',     label:'Term (years)',          type:'number', required:false },
    { key:'registered',    label:'Registered with maker', type:'bool',   required:false },
    { key:'registrationDate', label:'Registration date',  type:'date',   required:false },
    { key:'registrationRef',  label:'Registration #',     type:'text',   required:false },
    { key:'registrationWindowDays', label:'Register-within window (days)', type:'number', required:false, help:'From the paperwork; 90 if unstated (assumption, labeled)' },
    { key:'transferable',  label:'Transfers to next owner', type:'select', required:false, options:['yes','no','unknown'] },
    { key:'transferFee',   label:'Transfer fee ($)',      type:'number', required:false },
    { key:'transferDeadlineDays', label:'Transfer deadline after sale (days)', type:'number', required:false },
    { key:'claimPhone',    label:'Claim phone',           type:'text',   required:false },
    { key:'claimUrl',      label:'Claim / registration link', type:'text', required:false },
    { key:'serviceFee',    label:'Service-call fee / deductible ($)', type:'number', required:false },
    { key:'proofOfPurchase', label:'Proof of purchase saved', type:'bool', required:false },
    { key:'docsAttached',  label:'Documents attached (count)', type:'number', required:false },
    { key:'installer',     label:'Installer / contractor', type:'text',  required:false },
    { key:'room',          label:'Room / location',       type:'text',   required:false },
    { key:'exclusions',    label:'Key exclusions (plain words)', type:'text', required:false },
    { key:'recallCheckedDate', label:'Last recall check', type:'date',   required:false },
    { key:'notes',         label:'Notes',                 type:'text',   required:false }
  ];
  var FIELD = {}; FIELDS.forEach(function (f) { FIELD[f.key] = f; });

  function deriveEndDate(w) {
    if (w && parseDate(w.endDate)) return w.endDate;
    var s = parseDate(w && w.startDate), t = Number(w && w.termYears);
    if (s == null || !isFinite(t) || t <= 0) return null;
    var d = new Date(s); d.setUTCFullYear(d.getUTCFullYear() + Math.floor(t));
    if (t % 1) d = new Date(d.getTime() + Math.round((t % 1) * 365) * DAY);
    return fmtDate(d.getTime());
  }

  function validateWarranty(w) {
    w = w || {}; var errors = [], warnings = [];
    FIELDS.forEach(function (f) {
      var v = w[f.key];
      if (f.required && (v === undefined || v === null || v === '')) errors.push(f.label + ' is required.');
      if (f.type === 'select' && v && f.options.indexOf(v) < 0) errors.push(f.label + ' "' + v + '" is not a known option.');
      if (f.type === 'date' && v && !parseDate(v)) errors.push(f.label + ' must be a YYYY-MM-DD date.');
      if (f.type === 'number' && v !== undefined && v !== null && v !== '' && (!isFinite(Number(v)) || Number(v) < 0))
        errors.push(f.label + ' must be a number, 0 or more.');
    });
    var end = deriveEndDate(w);
    if (!end) warnings.push('No end date or term — expiration alerts cannot run for this one.');
    if (end && parseDate(w.startDate) && parseDate(end) <= parseDate(w.startDate))
      errors.push('Coverage ends on or before it starts — check the dates.');
    if (!w.serial && ['kitchen-appliances','laundry-appliances','hvac','water-heater'].indexOf(w.category) >= 0)
      warnings.push('No serial number — most makers ask for it first.');
    if (!w.proofOfPurchase) warnings.push('No proof of purchase saved.');
    if (!w.claimPhone && !w.claimUrl) warnings.push('No claim phone or link saved.');
    if (!w.transferable || w.transferable === 'unknown') warnings.push('Transferability unknown — matters at resale.');
    var filled = FIELDS.filter(function (f) { var v = w[f.key];
      return v !== undefined && v !== null && v !== '' && v !== false; }).length;
    return { ok: errors.length === 0, errors: errors, warnings: warnings,
             completeness: Math.round(filled / FIELDS.length * 100), endDate: end };
  }

  /* ---------- status (slice-01: active / expiring <=90d / expired) ---------- */
  function warrantyStatus(w, today) {
    var end = deriveEndDate(w), left = end ? daysBetween(today, end) : null;
    var status = left == null ? 'unknown' : left < 0 ? 'expired' : left <= 90 ? 'expiring' : 'active';
    return { status: status, endDate: end, daysLeft: left,
      label: { active:'Covered', expiring:'Ending soon', expired:'Ended', unknown:'End date unknown' }[status] };
  }

  /* ---------- registration assistant (packet to copy; nothing is sent) ---------- */
  function registrationAssistant(w, today) {
    var cat = CAT[w.category] || {};
    var windowDays = isFinite(Number(w.registrationWindowDays)) && Number(w.registrationWindowDays) > 0
      ? Number(w.registrationWindowDays) : 90;
    var assumed = !(Number(w.registrationWindowDays) > 0);
    var deadline = addDays(w.startDate, windowDays);
    var daysLeft = deadline ? daysBetween(today, deadline) : null;
    var done = !!w.registered;
    var steps = [
      { step:'Find the serial plate', detail:'Photo it — model and serial together.', done: !!w.serial },
      { step:'Save proof of purchase', detail:'Invoice/receipt with date and seller.', done: !!w.proofOfPurchase },
      { step:'Register with ' + (w.provider || 'the maker'),
        detail:(cat.registerHint || 'Follow the paperwork.') +
          (deadline ? ' Window closes ' + deadline + (assumed ? ' (90-day assumption — check paperwork)' : '') + '.' : ''),
        done: done },
      { step:'Save the confirmation', detail:'Registration number and date back into this record.', done: !!(w.registrationRef && w.registrationDate) },
      { step:'Note transfer rules', detail:'Does coverage move to the next owner? Fee? Deadline?', done: !!(w.transferable && w.transferable !== 'unknown') }
    ];
    return { done: done, deadline: deadline, daysLeft: daysLeft, windowAssumed: assumed,
      urgency: done ? 'done' : daysLeft == null ? 'unknown' : daysLeft < 0 ? 'overdue' : daysLeft <= 14 ? 'urgent' : 'open',
      steps: steps,
      packet: { item:w.itemName||'', brand:w.brand||'', model:w.model||'', serial:w.serial||'',
        provider:w.provider||'', startDate:w.startDate||'', installer:w.installer||'',
        claimUrl:w.claimUrl||'', claimPhone:w.claimPhone||'' },
      note:'Assistant only — Orivaz does not submit registrations. You register with the maker; this keeps the packet and deadline straight.' };
  }

  /* ---------- transfer wizard (resale) ---------- */
  function transferWizard(warranties, saleDate, today) {
    today = today || saleDate;
    var items = (warranties || []).map(function (w) {
      var st = warrantyStatus(w, saleDate);
      var deadline = (w.transferable === 'yes' && Number(w.transferDeadlineDays) > 0)
        ? addDays(saleDate, Number(w.transferDeadlineDays)) : null;
      var state = st.status === 'expired' ? 'ended-before-sale'
        : w.transferable === 'yes' ? 'transferable'
        : w.transferable === 'no' ? 'not-transferable' : 'unknown-ask-provider';
      return { id:w.id||null, item:w.itemName||'(unnamed)', category:w.category, state:state,
        endDate:st.endDate, fee: state === 'transferable' ? (Number(w.transferFee) || 0) : 0,
        deadline:deadline, daysToDeadline: deadline ? daysBetween(today, deadline) : null,
        provider:w.provider||'', claimPhone:w.claimPhone||'',
        steps: state === 'transferable'
          ? ['Tell ' + (w.provider||'the provider') + ' about the sale' + (deadline ? ' by ' + deadline : '') + '.',
             'Send the new owner name/address and closing date' + (Number(w.transferFee) > 0 ? '; pay the $' + Number(w.transferFee) + ' transfer fee' : '') + '.',
             'Give the buyer this record: serial, dates, claim phone, documents.']
          : state === 'unknown-ask-provider'
          ? ['Ask ' + (w.provider||'the provider') + ' in writing whether coverage transfers, the fee, and the deadline.', 'Record the answer here before listing.']
          : state === 'not-transferable'
          ? ['Tell the buyer plainly this coverage does not transfer.', 'Price/plan accordingly — do not advertise it as covered.']
          : ['Coverage ended ' + (st.endDate||'') + ' — nothing to transfer.'] };
    });
    var live = items.filter(function (i) { return i.state !== 'ended-before-sale'; });
    return { saleDate:saleDate, items:items,
      summary:{ total:items.length, transferable:items.filter(function(i){return i.state==='transferable';}).length,
        unknown:items.filter(function(i){return i.state==='unknown-ask-provider';}).length,
        notTransferable:items.filter(function(i){return i.state==='not-transferable';}).length,
        ended:items.filter(function(i){return i.state==='ended-before-sale';}).length,
        liveAtSale:live.length,
        totalFees:items.reduce(function(a,i){return a+i.fee;},0) },
      note:'Wizard only — no forms are submitted and nobody is contacted. Deadlines come from each record; unknown means ask the provider.' };
  }

  /* ---------- Warranty Health Score 0-100 (SPEC §5.4) ---------- */
  function warrantyHealthScore(warranties, today) {
    warranties = warranties || [];
    if (!warranties.length) return { score:null, band:'No warranties yet', coverage:0,
      parts:[], actions:['Add your first warranty — roof, HVAC, and water heater first.'],
      note:'No score is shown until there is something to score. Unknown is never guessed.' };
    var statuses = warranties.map(function (w) { return warrantyStatus(w, today); });
    var knownEnd = statuses.filter(function (s) { return s.status !== 'unknown'; });
    var active = statuses.filter(function (s) { return s.status === 'active' || s.status === 'expiring'; }).length;
    var coveredCore = CORE_KEYS.filter(function (k) {
      return warranties.some(function (w, i) { return w.category === k && statuses[i].status !== 'expired'; });
    }).length;
    var frac = function (n, d) { return d ? n / d : 0; };
    var parts = [
      { key:'core-coverage', label:'Big systems covered', weight:30,
        value: Math.round(frac(coveredCore, CORE_KEYS.length) * 100),
        detail: coveredCore + ' of ' + CORE_KEYS.length + ' core categories have live coverage' },
      { key:'still-active', label:'Coverage still alive', weight:25,
        value: knownEnd.length ? Math.round(frac(active, knownEnd.length) * 100) : null,
        detail: active + ' of ' + knownEnd.length + ' dated warranties still active' },
      { key:'registered', label:'Registered with makers', weight:20,
        value: Math.round(frac(warranties.filter(function(w){return w.registered;}).length, warranties.length) * 100),
        detail: warranties.filter(function(w){return w.registered;}).length + ' of ' + warranties.length + ' registered' },
      { key:'documented', label:'Paperwork saved', weight:15,
        value: Math.round(warranties.reduce(function(a,w){return a+validateWarranty(w).completeness;},0) / warranties.length),
        detail:'Average record completeness' },
      { key:'transfer-known', label:'Resale-ready (transfer known)', weight:10,
        value: Math.round(frac(warranties.filter(function(w){return w.transferable && w.transferable!=='unknown';}).length, warranties.length) * 100),
        detail:'Transferability answered, yes or no' }
    ];
    var known = parts.filter(function (p) { return p.value != null; });
    var wsum = known.reduce(function (a, p) { return a + p.weight; }, 0);
    var score = wsum ? Math.round(known.reduce(function (a, p) { return a + p.value * p.weight; }, 0) / wsum) : null;
    var actions = parts.filter(function (p) { return p.value != null && p.value < 80; })
      .sort(function (a, b) { return (a.value * a.weight) - (b.value * b.weight); })
      .map(function (p) { return { part:p.key, action:{
        'core-coverage':'Add or renew coverage for uncovered core systems (roof, HVAC, water heater first).',
        'still-active':'Some coverage has ended — decide renew, replace, or self-insure on purpose.',
        'registered':'Register unregistered items before their windows close.',
        'documented':'Fill in serials, claim phones, and proof of purchase.',
        'transfer-known':'Ask providers whether coverage transfers — buyers pay for certainty.'
      }[p.key] }; });
    return { score:score, band: score == null ? 'Not enough info yet' : score >= 80 ? 'Strong' : score >= 60 ? 'Needs review' : 'Needs attention soon',
      coverage: wsum, parts:parts, actions:actions,
      note:'Score measures how well coverage is tracked and alive — not whether any claim will be paid.' };
  }

  /* ---------- expiration / registration / recall alerts (local only) ---------- */
  /* recalls: [{id, brand, modelIncludes, category, title, date, remedy}] — matched
     locally against the wallet. Sample recalls are labeled SAMPLE by the caller. */
  function alerts(warranties, recalls, today) {
    var out = [];
    (warranties || []).forEach(function (w) {
      var st = warrantyStatus(w, today), name = w.itemName || '(unnamed warranty)';
      if (st.status === 'expiring') out.push({ kind:'expiration', severity: st.daysLeft <= 7 ? 'high' : st.daysLeft <= 30 ? 'medium' : 'low',
        item:name, date:st.endDate, daysLeft:st.daysLeft,
        message:name + ' coverage ends ' + st.endDate + ' (' + st.daysLeft + ' days). Decide: renew, extend, or plan the replacement.' });
      if (st.status === 'expired' && st.daysLeft >= -30) out.push({ kind:'expired', severity:'medium',
        item:name, date:st.endDate, daysLeft:st.daysLeft,
        message:name + ' coverage ended ' + st.endDate + '. Record stays for history; it no longer protects you.' });
      if (!w.registered) { var r = registrationAssistant(w, today);
        if (r.urgency === 'urgent' || r.urgency === 'overdue') out.push({ kind:'registration',
          severity: r.urgency === 'overdue' ? 'high' : 'medium', item:name, date:r.deadline, daysLeft:r.daysLeft,
          message:name + ' is not registered; window ' + (r.daysLeft < 0 ? 'closed ' + r.deadline : 'closes ' + r.deadline + ' (' + r.daysLeft + ' days)') +
            (r.windowAssumed ? ' — 90-day assumption, check paperwork.' : '.') }); }
      (recalls || []).forEach(function (rc) {
        var brandHit = rc.brand && w.brand && w.brand.toLowerCase() === String(rc.brand).toLowerCase();
        var modelHit = !rc.modelIncludes || (w.model && w.model.toLowerCase().indexOf(String(rc.modelIncludes).toLowerCase()) >= 0);
        var catHit = !rc.category || rc.category === w.category;
        if (brandHit && modelHit && catHit) out.push({ kind:'recall', severity:'high', item:name,
          date:rc.date || null, daysLeft:null,
          message:'Possible recall match for ' + name + ': ' + rc.title + '. Remedy: ' + (rc.remedy || 'contact the maker') +
            '. Verify model/serial with the maker — a match here is a prompt to check, not proof.' });
      });
    });
    var rank = { high:0, medium:1, low:2 };
    out.sort(function (a, b) { return rank[a.severity] - rank[b.severity] ||
      ((a.daysLeft == null ? 9999 : a.daysLeft) - (b.daysLeft == null ? 9999 : b.daysLeft)); });
    return { alerts:out, counts:{ high:out.filter(function(a){return a.severity==='high';}).length,
      medium:out.filter(function(a){return a.severity==='medium';}).length,
      low:out.filter(function(a){return a.severity==='low';}).length },
      note:'Alerts are computed on this device from your records. Nothing is sent anywhere.' };
  }

  /* ---------- annual warranty checkup ---------- */
  function annualCheckup(warranties, today, lastCheckupDate) {
    warranties = warranties || [];
    var due = lastCheckupDate ? addDays(lastCheckupDate, 365) : today;
    var daysToDue = daysBetween(today, due);
    var tasks = [
      { key:'expiring-review', label:'Review anything ending in the next 12 months', detail:'Renew/extend/replace decisions before deadlines, not after.' },
      { key:'registration-sweep', label:'Register anything unregistered', detail:'Check windows; late registration is sometimes still accepted — ask.' },
      { key:'recall-sweep', label:'Recall sweep', detail:'Check model/serial of appliances, HVAC, water heater against maker/CPSC recalls; stamp the check date.' },
      { key:'docs-sweep', label:'Paperwork sweep', detail:'Proof of purchase, serial photos, claim phones for every record.' },
      { key:'transfer-sweep', label:'Transferability sweep', detail:'Answer yes/no for every record so a sale never stalls on it.' },
      { key:'maintenance-proof', label:'Maintenance proof', detail:'Some warranties require service records (HVAC, roof, termite). File this year\u2019s.' }
    ];
    var missingCore = CORE_KEYS.filter(function (k) {
      return !warranties.some(function (w) { return w.category === k && warrantyStatus(w, today).status !== 'expired'; });
    }).map(function (k) { return CAT[k].label; });
    if (missingCore.length) tasks.push({ key:'core-gaps', label:'Core gaps: ' + missingCore.join(', '),
      detail:'No live coverage on file. Add the record if it exists, or decide on purpose to self-insure.' });
    var endingSoon = warranties.filter(function (w) { var s = warrantyStatus(w, today);
      return s.daysLeft != null && s.daysLeft >= 0 && s.daysLeft <= 365; })
      .map(function (w) { return w.itemName; });
    return { dueDate:due, daysToDue:daysToDue, overdue: daysToDue < 0, tasks:tasks,
      endingWithinYear:endingSoon, missingCore:missingCore,
      note:'Once a year, 30 minutes. Checkup state is kept on this device only.' };
  }

  /* ---------- claim triage: warranty vs insurance vs maintenance vs owner-pay ---------- */
  /* input: {cause:'defect'|'storm'|'water-sudden'|'water-slow'|'fire'|'theft'|'wear'|'accident'|'unknown',
             category, warranties, today, costEstimate, deductible, maintenanceOverdue:bool, safetyRisk:bool} */
  function claimTriage(input) {
    input = input || {};
    var today = input.today, cause = input.cause || 'unknown';
    var match = (input.warranties || []).filter(function (w) { return w.category === input.category; })
      .map(function (w) { return { w:w, st:warrantyStatus(w, today) }; })
      .sort(function (a, b) { return (b.st.daysLeft == null ? -1e9 : b.st.daysLeft) - (a.st.daysLeft == null ? -1e9 : a.st.daysLeft); })[0];
    var covered = !!(match && (match.st.status === 'active' || match.st.status === 'expiring'));
    var cost = Number(input.costEstimate), ded = Number(input.deductible);
    var reasons = [], steps = [], route, confidence = 'medium';
    if (input.safetyRisk) steps.push('Safety first: shut off water/power/gas if needed and get people safe before paperwork.');
    if (cause === 'defect' && covered) {
      route = 'warranty'; confidence = 'high';
      reasons.push('A defect/failure while ' + match.w.itemName + ' is still covered (ends ' + match.st.endDate + ') is the warranty\u2019s job first.');
      steps.push('Call ' + (match.w.provider || 'the provider') + (match.w.claimPhone ? ' at ' + match.w.claimPhone : '') + ' with model/serial ready.');
      steps.push('Do not pay a third party to open it up first — that can void coverage.');
    } else if (cause === 'defect' && !covered) {
      route = 'owner-pay';
      reasons.push(match ? 'Coverage for this category ended ' + (match.st.endDate || '(date unknown)') + ', so a defect repair is owner-pay unless a recall or goodwill applies.'
                         : 'No warranty on file for this category, so a defect repair is owner-pay unless a recall applies.');
      steps.push('Check for a recall on the model/serial before paying.');
      steps.push('Ask the maker about goodwill/parts-only help — worst answer is no.');
      steps.push('Get two quotes; record the repair so the next warranty starts clean.');
    } else if (['storm','fire','theft','water-sudden'].indexOf(cause) >= 0) {
      if (isFinite(cost) && isFinite(ded) && cost <= ded) {
        route = 'owner-pay'; confidence = 'high';
        reasons.push('Sudden-event damage is normally insurance territory, but the estimate ($' + cost + ') is at or under the deductible ($' + ded + ') — filing would pay nothing and still count as a claim.');
        steps.push('Fix it, keep invoices/photos; revisit only if hidden damage pushes cost well past the deductible.');
      } else {
        route = 'insurance';
        reasons.push('Sudden, accidental damage (' + cause.replace('-',' ') + ') is what homeowners insurance is for; warranties cover defects, not events.');
        if (covered) reasons.push('Note: ' + match.w.itemName + ' is also under warranty — tell both sides; insurance may pursue the maker, and warranty may cover the failed part itself.');
        steps.push('Mitigate now (tarp, shut-off, dry-out) and photograph everything before cleanup.');
        steps.push('Compare the estimate to your deductible before filing; small claims can raise premiums.');
        steps.push('Keep every invoice — the claim file becomes part of the home record.');
      }
    } else if (cause === 'water-slow' || cause === 'wear' || input.maintenanceOverdue) {
      route = 'maintenance';
      reasons.push(cause === 'water-slow' ? 'Slow leaks and gradual damage are usually excluded by insurance and are not defects — this is maintenance, fixed early and cheap or late and expensive.'
        : 'Wear-out and upkeep are maintenance, not warranty defects or insurance events.');
      if (covered) reasons.push('Check exclusions on ' + match.w.itemName + ' anyway — some plans cover resulting damage or a failed part.');
      steps.push('Fix the source first, then the damage; photograph both.');
      steps.push('Add the upkeep task to the annual checkup so it stops recurring.');
    } else if (cause === 'accident') {
      route = covered ? 'warranty' : 'owner-pay'; confidence = 'low';
      reasons.push(covered ? 'Accidental damage is often excluded from standard warranties — check ' + match.w.itemName + ' exclusions before assuming either way.'
                           : 'Accidental damage with no coverage on file is owner-pay.');
      steps.push('Read the exclusions line on the record; if unclear, ask the provider in writing.');
    } else {
      route = covered ? 'warranty' : 'owner-pay'; confidence = 'low';
      reasons.push('Cause is not pinned down yet. ' + (covered
        ? 'Start with the warranty on ' + match.w.itemName + ' (ends ' + match.st.endDate + ') — their diagnosis is usually free under coverage.'
        : 'Get a diagnosis first; route follows the cause.'));
      steps.push('Get the cause in writing from a tech before choosing who pays.');
    }
    return { route:route, confidence:confidence, reasons:reasons, steps:steps,
      matchedWarranty: match ? { item:match.w.itemName, status:match.st.status, endDate:match.st.endDate } : null,
      routes:{ warranty:'Maker/installer/plan pays for defects under coverage.',
        insurance:'Homeowners policy pays for sudden covered events above the deductible.',
        maintenance:'Upkeep/wear — owner-funded, scheduled before it gets expensive.',
        'owner-pay':'Owner pays directly; still record it in the home history.' },
      disclaimer:'Triage guidance from your records, not insurance or legal advice. Coverage is decided by the policy/warranty wording.' };
  }

  var api = { CATEGORIES:CATEGORIES, CORE_KEYS:CORE_KEYS, FIELDS:FIELDS, COVERAGE_TYPES:COVERAGE_TYPES,
    deriveEndDate:deriveEndDate, validateWarranty:validateWarranty, warrantyStatus:warrantyStatus,
    registrationAssistant:registrationAssistant, transferWizard:transferWizard,
    warrantyHealthScore:warrantyHealthScore, alerts:alerts, annualCheckup:annualCheckup,
    claimTriage:claimTriage, addDays:addDays, daysBetween:daysBetween };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OrivazWarranty = api;
})(typeof window !== 'undefined' ? window : globalThis);
