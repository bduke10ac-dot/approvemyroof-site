/* Orivaz Wave D BUILD 11 — Realtor Success Center + Verified Pros (pure logic, no network).
   Sources: wave-d-fidelity slice-03 §5.11–5.25, slice-02 #54–58, slice-05 S5-064/S5-141.
   All data below is SAMPLE / fictional. Nothing here verifies a real license or person. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OrivazRealtorPros = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CERT_ITEMS = [
    ['ownership','Ownership verified'],['maintenance','Maintenance history'],['permits','Permits on file'],
    ['licensed-contractors','Licensed contractors used'],['warranties','Warranties documented'],
    ['appliances','Appliances listed'],['roof','Roof verified'],['hvac','HVAC verified'],
    ['plumbing','Plumbing verified'],['electrical','Electrical verified'],['inspections','Inspections on file'],
    ['photos','Photos documented'],['claims','Claims history disclosed'],['storm','Storm history checked'],
    ['utilities','Utilities listed'],['survey','Survey on file'],['closing','Closing packet ready']
  ];
  var SELLER_STEPS = [
    ['verify','Verify you own the home'],['docs','Gather core documents'],['warranties','Add warranties'],
    ['permits','Add permits'],['inspections','Add inspections'],['maintenance','Add maintenance records'],
    ['invoices','Add invoices & receipts'],['manuals','Add manuals'],['photos','Add photos'],
    ['complete','Review & complete']
  ];

  function pct(done, total) { return total ? Math.round((done / total) * 100) : 0; }

  /* Certified Listing (slice-03 5.13): % progress + badge. Badge at >=85% with roof+permits+warranties ticked. */
  function certificationProgress(checked) {
    checked = checked || {};
    var done = CERT_ITEMS.filter(function (i) { return !!checked[i[0]]; }).length;
    var p = pct(done, CERT_ITEMS.length);
    var core = !!(checked.roof && checked.permits && checked.warranties);
    var badge = (p >= 85 && core) ? 'Orivaz Certified Listing™'
      : p >= 60 ? 'Certification in progress'
      : p > 0 ? 'Documentation started' : 'Not started';
    return { done: done, total: CERT_ITEMS.length, percent: p, coreComplete: core,
      certified: badge === 'Orivaz Certified Listing™', badge: badge,
      missing: CERT_ITEMS.filter(function (i) { return !checked[i[0]]; }).map(function (i) { return i[1]; }) };
  }

  /* Seller onboarding wizard (slice-03 5.14): 10 steps, % + missing-item recommendations. */
  var STEP_TIPS = {
    verify:'Confirm ownership so buyers trust the record.', docs:'Deed, survey and HOA docs answer buyer questions early.',
    warranties:'Transferable warranties are a selling point — list expiry dates.',
    permits:'Permits prove work was done to code.', inspections:'A recent inspection reduces buyer fear.',
    maintenance:'Service records support your asking price.', invoices:'Invoices prove what was spent and when.',
    manuals:'Manuals save the next owner hours.', photos:'Before/after photos prove improvements.',
    complete:'Final review before the badge is issued.'
  };
  function sellerWizardProgress(doneSteps) {
    doneSteps = doneSteps || {};
    var done = SELLER_STEPS.filter(function (s) { return !!doneSteps[s[0]]; }).length;
    var next = SELLER_STEPS.filter(function (s) { return !doneSteps[s[0]]; })[0] || null;
    return { done: done, total: SELLER_STEPS.length, percent: pct(done, SELLER_STEPS.length),
      complete: done === SELLER_STEPS.length,
      nextStep: next ? { id: next[0], label: next[1], tip: STEP_TIPS[next[0]] } : null,
      recommendations: SELLER_STEPS.filter(function (s) { return !doneSteps[s[0]]; })
        .map(function (s) { return { id: s[0], label: s[1], tip: STEP_TIPS[s[0]] }; }) };
  }

  function daysUntil(dateStr, todayStr) {
    if (!dateStr) return null;
    var a = Date.parse(dateStr + 'T00:00:00Z'), b = Date.parse((todayStr || new Date().toISOString().slice(0,10)) + 'T00:00:00Z');
    if (isNaN(a) || isNaN(b)) return null;
    return Math.round((a - b) / 86400000);
  }

  /* Verified Professional traffic light (slice-02 #56):
     Green active/insured/clean · Yellow active but missing docs/expiring/minor concerns ·
     Red expired/suspended/revoked/confirmed-uninsured/mismatch/major complaints · Gray unverifiable. */
  function verificationLevel(pro, todayStr) {
    pro = pro || {};
    var reasons = [];
    if (!pro.licenseNo || pro.licenseStatus === 'unverifiable' || !pro.sourceChecked) {
      return { level: 'gray', label: 'Gray — unverifiable', reasons: ['No license record could be checked against a source.'] };
    }
    if (['expired','suspended','revoked'].indexOf(pro.licenseStatus) >= 0) reasons.push('License is ' + pro.licenseStatus + '.');
    if (pro.nameMismatch) reasons.push('Name on license does not match the business name.');
    if (pro.insuranceStatus === 'none') reasons.push('Confirmed uninsured.');
    if ((pro.majorComplaints || 0) > 0) reasons.push(pro.majorComplaints + ' major complaint(s) on record.');
    var exp = daysUntil(pro.licenseExpiry, todayStr);
    if (exp !== null && exp < 0 && pro.licenseStatus === 'active') reasons.push('License expiry date has passed.');
    if (reasons.length) return { level: 'red', label: 'Red — do not rely', reasons: reasons };
    var yellow = [];
    if (pro.insuranceStatus !== 'verified') yellow.push('Insurance document not yet verified.');
    if (!pro.bondVerified) yellow.push('Bond not verified.');
    if (!pro.workersCompVerified) yellow.push('Workers-comp not verified.');
    if (exp !== null && exp <= 60) yellow.push('License expires within 60 days (' + exp + ' days).');
    if ((pro.minorComplaints || 0) > 0) yellow.push(pro.minorComplaints + ' minor concern(s) on record.');
    if (yellow.length) return { level: 'yellow', label: 'Yellow — active, gaps to close', reasons: yellow };
    return { level: 'green', label: 'Green — active, insured, clean', reasons: ['License active, insurance/bond/workers-comp verified, no complaints on record.'] };
  }

  /* Fraud checks (slice-02 #58). Returns list of flags; empty = none found in sample data. */
  function fraudChecks(pro) {
    pro = pro || {}; var flags = [];
    if (pro.nameMismatch) flags.push('Name/license mismatch');
    if (pro.licenseStatus === 'expired') flags.push('Expired license presented as current');
    if (pro.wrongTrade) flags.push('License is for a different trade');
    if (pro.businessRegistered === false) flags.push('Business not registered');
    if (pro.insuranceStatus === 'none') flags.push('Missing insurance');
    if ((pro.minorComplaints || 0) + (pro.majorComplaints || 0) >= 3) flags.push('Repeat complaints');
    if (pro.permitByNonContractor) flags.push('Permit pulled by someone other than the contractor');
    return flags;
  }

  /* Confidence score 0–100 from verified evidence only (slice-02 #54). */
  function confidenceScore(pro, todayStr) {
    pro = pro || {}; var s = 0;
    if (pro.licenseNo && pro.sourceChecked) s += 25;
    if (pro.licenseStatus === 'active') s += 20;
    if (pro.insuranceStatus === 'verified') s += 20;
    if (pro.bondVerified) s += 10;
    if (pro.workersCompVerified) s += 10;
    if ((pro.permitHistory || []).length) s += 10;
    if (!fraudChecks(pro).length && (pro.majorComplaints || 0) === 0) s += 5;
    var lvl = verificationLevel(pro, todayStr).level;
    if (lvl === 'red') s = Math.min(s, 25);
    if (lvl === 'gray') s = Math.min(s, 10);
    return s;
  }

  /* Contractor tiers (slice-05 S5-141): Verified=license+insurance, Elite=+3 projects+warranty,
     Master=+10 projects+no unresolved complaints+high satisfaction. */
  function contractorTier(pro) {
    pro = pro || {};
    var base = !!(pro.licenseNo && pro.licenseStatus === 'active' && pro.insuranceStatus === 'verified');
    if (!base) return { tier: 'Unverified', next: 'Upload license + insurance to reach Orivaz Verified.' };
    var projects = pro.verifiedProjects || 0;
    if (projects >= 10 && !(pro.unresolvedComplaints > 0) && (pro.satisfaction || 0) >= 90)
      return { tier: 'Orivaz Master', next: 'Top tier reached.' };
    if (projects >= 3 && pro.warrantyInfo)
      return { tier: 'Orivaz Elite', next: 'Reach 10 verified projects, no unresolved complaints, 90%+ satisfaction for Master.' };
    return { tier: 'Orivaz Verified', next: 'Document 3 verified projects + warranty info to reach Elite.' };
  }

  /* Contractor-upload points (slice-05 S5-064). */
  function pointsForWork(type) {
    return { 'roof-installed': 500, 'hvac-replacement': 300, 'inspection-uploaded': 150 }[type] || 0;
  }

  /* Realtor levels (slice-03 5.17). */
  function realtorLevel(points) {
    points = points || 0;
    var bands = [[5000,'Elite'],[2500,'Platinum'],[1000,'Gold'],[400,'Silver'],[0,'Bronze']];
    for (var i = 0; i < bands.length; i++) if (points >= bands[i][0])
      return { level: bands[i][1], points: points, nextAt: i === 0 ? null : bands[i-1][0] };
  }

  /* QR yard-sign scan analytics (slice-03 5.12): total/unique/downloads/shares/returning. */
  function scanAnalytics(events) {
    events = events || [];
    var visitors = {}, counts = { scan: 0, download: 0, share: 0 };
    events.forEach(function (e) {
      if (counts.hasOwnProperty(e.type)) counts[e.type]++;
      if (e.type === 'scan' && e.visitor) visitors[e.visitor] = (visitors[e.visitor] || 0) + 1;
    });
    var uniq = Object.keys(visitors);
    return { totalScans: counts.scan, uniqueVisitors: uniq.length, downloads: counts.download,
      shares: counts.share, returningVisitors: uniq.filter(function (v) { return visitors[v] > 1; }).length };
  }

  /* Deterministic sample QR-style matrix (placeholder pattern, NOT a scannable QR code).
     Real QR encoding is a backend/print step; this keeps the yard-sign mock honest + labeled. */
  function qrMatrix(seed, size) {
    size = size || 25; var h = 2166136261, s = String(seed || 'orivaz-sample');
    function rnd() { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; }
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    var m = [];
    for (var y = 0; y < size; y++) { m.push([]); for (var x = 0; x < size; x++) m[y].push(rnd() > 0.52 ? 1 : 0); }
    function finder(fx, fy) {
      for (var dy = 0; dy < 7; dy++) for (var dx = 0; dx < 7; dx++) {
        var edge = dx === 0 || dy === 0 || dx === 6 || dy === 6;
        var core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
        m[fy + dy][fx + dx] = (edge || core) ? 1 : 0;
      }
    }
    finder(0, 0); finder(size - 7, 0); finder(0, size - 7);
    return m;
  }

  /* Marketing Center copy (slice-03 5.19/5.24) — generated locally, never sent. */
  function marketingCopy(listing, channel) {
    listing = listing || {};
    var addr = listing.address || 'Sample address', badge = listing.certified ? 'Orivaz Certified Listing™' : 'Orivaz documented home';
    var highlights = (listing.highlights || []).join(' · ');
    var link = listing.sampleLink || 'orivaz.example/sample-listing';
    var agent = listing.agent || 'Sample Agent';
    var copy = {
      social: '🏠 Just listed: ' + addr + ' — a ' + badge + '. Verified history, warranties and permits in one record. ' + highlights + ' Scan the yard sign or see the sample record: ' + link + ' (Sample post — not published.)',
      email: 'Subject: ' + addr + ' — verified home history inside\n\nHi — this ' + badge + ' comes with a documented record: ' + highlights + '. Review the sample record here: ' + link + '\n— ' + agent + ' (Sample draft — not sent.)',
      flyer: addr.toUpperCase() + '\n' + badge + '\n' + highlights + '\nScan the QR on the yard sign for the full documented history.\n' + link + ' (Sample flyer text.)',
      'open-house': 'Open house handout — ' + addr + ': ' + badge + '. Ask us about the verified roof, HVAC, permits and transferable warranties. ' + highlights + ' (Sample handout.)',
      'yard-sign': 'SCAN FOR VERIFIED HOME HISTORY\n' + badge + '\n' + addr + '\n' + link + ' (Sample sign rider.)'
    };
    return copy[channel] || copy.social;
  }

  function filterPros(pros, opts, todayStr) {
    opts = opts || {};
    return (pros || []).filter(function (p) {
      if (opts.trade && p.trade !== opts.trade) return false;
      if (opts.verifiedOnly && verificationLevel(p, todayStr).level !== 'green') return false;
      if (opts.licensedOnly && p.licenseStatus !== 'active') return false;
      if (opts.insuredOnly && p.insuranceStatus !== 'verified') return false;
      if (opts.level && verificationLevel(p, todayStr).level !== opts.level) return false;
      return true;
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---- SAMPLE data (fictional people, companies, licenses, listings) ---- */
  var SAMPLE_LISTINGS = [
    { id: 'L1', address: '123 Sample Oak Ln, Exampletown, TN', price: 425000, status: 'Active', certified: true,
      agent: 'Sample Agent A', brokerage: 'Example Realty (sample)', sampleLink: 'orivaz.example/sample/L1',
      highlights: ['Roof verified 2023', 'HVAC serviced 2026', 'Transferable warranties'],
      checked: { ownership:1, maintenance:1, permits:1, 'licensed-contractors':1, warranties:1, appliances:1, roof:1, hvac:1, plumbing:1, electrical:1, inspections:1, photos:1, claims:1, storm:1, utilities:1, survey:1, closing:0 } },
    { id: 'L2', address: '48 Demo Maple Ct, Exampletown, TN', price: 339900, status: 'Pending', certified: false,
      agent: 'Sample Agent A', brokerage: 'Example Realty (sample)', sampleLink: 'orivaz.example/sample/L2',
      highlights: ['New water heater 2025', 'Permits on file'],
      checked: { ownership:1, maintenance:1, permits:1, warranties:1, roof:1, hvac:1, photos:1, utilities:1 } },
    { id: 'L3', address: '9 Fictional Pine St, Exampletown, TN', price: 512000, status: 'Closed', certified: true,
      agent: 'Sample Agent B', brokerage: 'Example Realty (sample)', sampleLink: 'orivaz.example/sample/L3',
      highlights: ['Full documented history', 'Survey on file'],
      checked: { ownership:1, maintenance:1, permits:1, 'licensed-contractors':1, warranties:1, appliances:1, roof:1, hvac:1, plumbing:1, electrical:1, inspections:1, photos:1, claims:1, storm:1, utilities:1, survey:1, closing:1 } }
  ];
  var SAMPLE_PROS = [
    { id:'P1', name:'Sample Roofer One', company:'Example Roofing Co. (sample)', trade:'Roofing', licenseNo:'SAMPLE-R-1001',
      licenseType:'Residential roofing', licenseStatus:'active', issuer:'Sample State Board', licenseExpiry:'2027-06-30',
      insuranceStatus:'verified', bondVerified:true, workersCompVerified:true, minorComplaints:0, majorComplaints:0,
      unresolvedComplaints:0, verifiedProjects:14, satisfaction:96, warrantyInfo:true, sourceChecked:true,
      verifiedDate:'2026-12-01', sourceLabel:'Sample licensing-board lookup (fictional)', businessRegistered:true,
      permitHistory:['Sample permit 2026-041','Sample permit 2026-118'] },
    { id:'P2', name:'Sample HVAC Tech', company:'Demo Heating & Air (sample)', trade:'HVAC', licenseNo:'SAMPLE-H-2042',
      licenseType:'HVAC contractor', licenseStatus:'active', issuer:'Sample State Board', licenseExpiry:'2027-01-20',
      insuranceStatus:'missing-doc', bondVerified:false, workersCompVerified:true, minorComplaints:1, majorComplaints:0,
      unresolvedComplaints:1, verifiedProjects:4, satisfaction:88, warrantyInfo:true, sourceChecked:true,
      verifiedDate:'2026-11-15', sourceLabel:'Sample licensing-board lookup (fictional)', businessRegistered:true,
      permitHistory:['Sample permit 2026-077'] },
    { id:'P3', name:'Sample Electrician', company:'Fictional Electric LLC (sample)', trade:'Electrical', licenseNo:'SAMPLE-E-0777',
      licenseType:'Electrical contractor', licenseStatus:'expired', issuer:'Sample State Board', licenseExpiry:'2025-09-30',
      insuranceStatus:'none', bondVerified:false, workersCompVerified:false, minorComplaints:2, majorComplaints:1,
      unresolvedComplaints:2, verifiedProjects:2, satisfaction:71, warrantyInfo:false, sourceChecked:true,
      verifiedDate:'2026-12-01', sourceLabel:'Sample licensing-board lookup (fictional)', businessRegistered:true,
      permitHistory:[] },
    { id:'P4', name:'Sample Handyman', company:'Unverified Demo Services (sample)', trade:'General', licenseNo:'',
      licenseType:'Unknown', licenseStatus:'unverifiable', issuer:'—', licenseExpiry:'',
      insuranceStatus:'unknown', bondVerified:false, workersCompVerified:false, minorComplaints:0, majorComplaints:0,
      unresolvedComplaints:0, verifiedProjects:0, satisfaction:0, warrantyInfo:false, sourceChecked:false,
      verifiedDate:'', sourceLabel:'No source checked (sample)', businessRegistered:false, permitHistory:[] }
  ];
  var SAMPLE_SCANS = [
    { type:'scan', visitor:'sample-v1' }, { type:'scan', visitor:'sample-v2' }, { type:'scan', visitor:'sample-v1' },
    { type:'scan', visitor:'sample-v3' }, { type:'download', visitor:'sample-v1' }, { type:'share', visitor:'sample-v2' }
  ];
  var SAMPLE_KPIS = { active: 2, pending: 1, closed: 1, certified: 2, invitedSellers: 3, reportViews: 128,
    qrScans: 4, reportsGenerated: 6, points: 1250, referrals: 2 };

  return { CERT_ITEMS: CERT_ITEMS, SELLER_STEPS: SELLER_STEPS, certificationProgress: certificationProgress,
    sellerWizardProgress: sellerWizardProgress, verificationLevel: verificationLevel, fraudChecks: fraudChecks,
    confidenceScore: confidenceScore, contractorTier: contractorTier, pointsForWork: pointsForWork,
    realtorLevel: realtorLevel, scanAnalytics: scanAnalytics, qrMatrix: qrMatrix, marketingCopy: marketingCopy,
    filterPros: filterPros, escapeHtml: escapeHtml, daysUntil: daysUntil,
    SAMPLE_LISTINGS: SAMPLE_LISTINGS, SAMPLE_PROS: SAMPLE_PROS, SAMPLE_SCANS: SAMPLE_SCANS, SAMPLE_KPIS: SAMPLE_KPIS };
});
