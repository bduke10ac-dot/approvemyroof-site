/* Orivaz Scores — owned standalone logic (Wave D Build 1).
   Sources: wave-d-fidelity slice-03 §3.1-3.2/3.9, slice-05 S5-029/S5-031/S5-135..137,
   slice-04 §35 (earned, not purchased), slice-08 #133 (never label safe/unsafe),
   slice-10 N2 (record-strength checklist). Sample data only. No network, no storage. */
(function (root) {
  'use strict';
  var clamp = function (n, lo, hi) { n = Number(n); if (!isFinite(n)) return lo; return Math.min(hi, Math.max(lo, n)); };
  var round = Math.round;

  /* ---------- Property Health Score 0-100: CONDITION of the home ---------- */
  var HEALTH_PARTS = [
    { key: 'roof',       label: 'Roof',                    plain: 'Roof over your head',        weight: 18 },
    { key: 'hvac',       label: 'Heating & cooling',       plain: 'Heat and air conditioning',  weight: 14 },
    { key: 'plumbing',   label: 'Plumbing & water heater', plain: 'Pipes and hot water',        weight: 12 },
    { key: 'electrical', label: 'Electrical',              plain: 'Wires and breaker box',      weight: 10 },
    { key: 'structure',  label: 'Foundation & moisture',   plain: 'Foundation and water getting in', weight: 14 },
    { key: 'safety',     label: 'Safety & code',           plain: 'Alarms, rails, clear exits',  weight: 10 },
    { key: 'upkeep',     label: 'Upkeep / deferred work',  plain: 'Jobs done vs. jobs put off', weight: 12 },
    { key: 'energy',     label: 'Energy, windows & outside', plain: 'Windows, insulation, siding', weight: 10 }
  ]; // weights sum to 100
  var HEALTH_MIN_COVERAGE = 40; // % of weight known before we show a number at all

  function healthBand(score) {
    if (score == null) return { band: 'Not enough info yet', tone: 'unknown' };
    if (score >= 80) return { band: 'Strong', tone: 'good' };            // S5-029 80-100
    if (score >= 60) return { band: 'Needs review', tone: 'warn' };      // S5-029 60-79
    return { band: 'Needs attention soon', tone: 'bad' };                 // S5-029 0-59 (not "unsafe")
  }

  /* parts: {roof: 0-100|null, ...} null/omitted = unknown, never guessed as 0 or 100. */
  function healthScore(parts) {
    parts = parts || {};
    var knownWeight = 0, weighted = 0, subscores = [];
    HEALTH_PARTS.forEach(function (p) {
      var v = parts[p.key];
      var known = v !== null && v !== undefined && isFinite(Number(v));
      var val = known ? clamp(v, 0, 100) : null;
      if (known) { knownWeight += p.weight; weighted += val * p.weight; }
      subscores.push({ key: p.key, label: p.label, plain: p.plain, weight: p.weight,
        value: val, known: known, band: healthBand(val).band,
        action: !known ? 'Add what you know about this part — a photo or invoice helps.'
          : val < 60 ? 'Plan a check or repair for this part first.'
          : val < 80 ? 'Keep an eye on this part at the next check-up.'
          : 'Keep up the regular care for this part.' });
    });
    var coverage = knownWeight; // weights total 100, so this is also %
    var score = coverage >= HEALTH_MIN_COVERAGE ? round(weighted / knownWeight) : null;
    var knownSubs = subscores.filter(function (s) { return s.known; })
      .slice().sort(function (a, b) { return a.value - b.value; });
    return { score: score, band: healthBand(score).band, tone: healthBand(score).tone,
      coverage: coverage, subscores: subscores,
      weakest: knownSubs.slice(0, 3), strongest: knownSubs.slice(-3).reverse(),
      unknown: subscores.filter(function (s) { return !s.known; }) };
  }

  /* ---------- Property Trust Score 0-1000: 10 record areas x 100 (S5-136) ---------- */
  var TRUST_PARTS = [
    { key: 'builder',    label: 'Builder verified',        plain: 'Who built the home, checked' },
    { key: 'contractors',label: 'Contractor records',      plain: 'Who did the work, on file' },
    { key: 'warranties', label: 'Warranties',              plain: 'Warranty papers saved' },
    { key: 'maintenance',label: 'Maintenance history',     plain: 'Upkeep jobs written down' },
    { key: 'permits',    label: 'Permits',                 plain: 'City permits on file' },
    { key: 'inspections',label: 'Inspections',             plain: 'Inspection reports saved' },
    { key: 'photos',     label: 'Photos',                  plain: 'Photos of the home over time' },
    { key: 'insurance',  label: 'Insurance & claims',      plain: 'Insurance and claim history' },
    { key: 'ownership',  label: 'Ownership chain complete',plain: 'Every owner, in order' },
    { key: 'emergency',  label: 'Emergency & estate complete', plain: 'Shutoffs, contacts, wishes' }
  ];
  function trustGrade(score) { // S5-136 grade bands, verbatim thresholds
    if (score >= 850) return 'Platinum';
    if (score >= 700) return 'Gold';
    if (score >= 500) return 'Silver';
    if (score >= 300) return 'Bronze';
    return 'Incomplete';
  }
  /* parts: {builder: 0-100 points earned in that area, ...} partial credit allowed. */
  function trustScore(parts) {
    parts = parts || {};
    var total = 0;
    var rows = TRUST_PARTS.map(function (p) {
      var pts = round(clamp(parts[p.key] == null ? 0 : parts[p.key], 0, 100));
      total += pts;
      return { key: p.key, label: p.label, plain: p.plain, points: pts, max: 100, missing: 100 - pts };
    });
    var missing = rows.filter(function (r) { return r.missing > 0; })
      .slice().sort(function (a, b) { return b.missing - a.missing; });
    return { score: total, max: 1000, grade: trustGrade(total), rows: rows,
      completed: rows.filter(function (r) { return r.points === 100; }),
      missing: missing,
      recommendations: missing.slice(0, 3).map(function (r) {
        return 'Add ' + r.label.toLowerCase() + ' records — up to +' + r.missing + ' points.';
      }) };
  }

  /* ---------- Confidence 0-100: how sure we are (S5-031 / slice-08 #133) ---------- */
  /* Input shares 0-100: coverage (how much of the home we know), verified (checked
     by builder/contractor/official record vs. typed in), recency (how fresh). */
  function confidenceScore(input) {
    input = input || {};
    var coverage = clamp(input.coverage || 0, 0, 100);
    var verified = clamp(input.verified || 0, 0, 100);
    var recency = clamp(input.recency || 0, 0, 100);
    var score = round(coverage * 0.4 + verified * 0.4 + recency * 0.2);
    var band = score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low';
    return { score: score, band: band,
      parts: { coverage: coverage, verified: verified, recency: recency },
      plain: band === 'High' ? 'We have checked, recent records for most of this home.'
        : band === 'Medium' ? 'We know a fair amount, but some records are missing or old.'
        : 'We know very little yet, so treat every score here as a rough start.' };
  }

  /* ---------- Completeness %: papers present. NOT condition. (slice-01/10 N2) ---------- */
  var RECORD_ITEMS = [
    { key: 'documents', label: 'Documents' }, { key: 'warranties', label: 'Warranties' },
    { key: 'photos', label: 'Photos' }, { key: 'contacts', label: 'Contacts' },
    { key: 'inventory', label: 'Home inventory' }, { key: 'permits', label: 'Permits' },
    { key: 'insurance', label: 'Insurance' }, { key: 'maintenance', label: 'Maintenance log' }
  ];
  function completeness(records) {
    records = records || {};
    var rows = RECORD_ITEMS.map(function (r) {
      return { key: r.key, label: r.label, present: !!records[r.key] };
    });
    var present = rows.filter(function (r) { return r.present; }).length;
    return { percent: round(present / rows.length * 100), present: present, total: rows.length,
      rows: rows, missing: rows.filter(function (r) { return !r.present; }) };
  }

  /* ---------- Certification Bronze-Platinum: earned, not purchased (S5-137, slice-04) ----------
     Trust threshold alone is not enough: health, confidence, safety and a current
     annual review gate the higher levels. */
  var CERT_LEVELS = [
    { level: 'Bronze',   trust: 300, health: 0,  confidence: 30, annualReview: false },
    { level: 'Silver',   trust: 500, health: 60, confidence: 50, annualReview: false },
    { level: 'Gold',     trust: 700, health: 70, confidence: 70, annualReview: true },
    { level: 'Platinum', trust: 850, health: 80, confidence: 85, annualReview: true }
  ];
  function certification(input) {
    input = input || {};
    var trust = clamp(input.trust || 0, 0, 1000);
    var health = (input.health == null ? null : clamp(input.health, 0, 100));
    var conf = clamp(input.confidence || 0, 0, 100);
    var safetyClear = !!input.noUnresolvedSafety;
    var review = !!input.annualReviewCurrent;

    function blockersFor(lvl) {
      var b = [];
      if (!safetyClear) b.push('Fix or clear every open safety item first — no level is given while one is open.');
      if (trust < lvl.trust) b.push('Trust Score ' + trust + ' of ' + lvl.trust + ' needed for ' + lvl.level + ' (' + (lvl.trust - trust) + ' more points).');
      if (lvl.health > 0 && health == null) b.push('Health Score is not known yet — add condition info for the main parts of the home.');
      else if (lvl.health > 0 && health < lvl.health) b.push('Health Score ' + health + ' of ' + lvl.health + ' needed for ' + lvl.level + '.');
      if (conf < lvl.confidence) b.push('Confidence ' + conf + ' of ' + lvl.confidence + ' needed — add checked, recent records.');
      if (lvl.annualReview && !review) b.push('A current annual review is needed for ' + lvl.level + '.');
      return b;
    }
    var earned = null;
    CERT_LEVELS.forEach(function (lvl) { if (blockersFor(lvl).length === 0) earned = lvl.level; });
    var next = null;
    for (var i = 0; i < CERT_LEVELS.length; i++) {
      if (blockersFor(CERT_LEVELS[i]).length > 0) { next = CERT_LEVELS[i]; break; }
    }
    return { level: earned, // null = not certified yet
      label: earned ? earned + ' Certified Property' : 'Not certified yet',
      nextLevel: next ? next.level : null,
      blockers: next ? blockersFor(next) : [],
      trustToNext: next ? Math.max(0, next.trust - trust) : 0,
      thresholds: CERT_LEVELS };
  }

  /* ---------- Whole-home summary + the completeness-vs-health lesson ---------- */
  function summarize(home) {
    var health = healthScore(home.health);
    var trust = trustScore(home.trust);
    var conf = confidenceScore(home.confidence);
    var comp = completeness(home.records);
    var cert = certification({ trust: trust.score, health: health.score, confidence: conf.score,
      noUnresolvedSafety: home.noUnresolvedSafety, annualReviewCurrent: home.annualReviewCurrent });
    var lesson = null;
    if (health.score != null && comp.percent >= 75 && health.score < 60)
      lesson = 'Full folder, worn home: the papers are nearly complete, but the home itself needs work. Completeness is about records — Health is about condition.';
    else if (health.score != null && health.score >= 80 && comp.percent <= 50)
      lesson = 'Sound home, thin folder: the home looks to be in good shape, but few records prove it. Health is about condition — Trust and Completeness are about proof.';
    else if (health.score == null)
      lesson = 'We do not know enough about this home\u2019s condition to give a Health Score yet. That is honest, not a zero.';
    return { health: health, trust: trust, confidence: conf, completeness: comp,
      certification: cert, lesson: lesson };
  }

  /* ---------- SAMPLE homes (fictional, labelled; no real addresses/people) ---------- */
  var SAMPLE_HOMES = [
    { id: 'maple', name: 'SAMPLE — Maple House', tag: 'Well kept, well documented',
      blurb: 'A made-up home with recent roof and systems, and a folder to prove it.',
      health: { roof: 92, hvac: 88, plumbing: 85, electrical: 90, structure: 94, safety: 96, upkeep: 90, energy: 84 },
      trust: { builder: 100, contractors: 90, warranties: 95, maintenance: 90, permits: 85, inspections: 90, photos: 80, insurance: 85, ownership: 100, emergency: 70 },
      confidence: { coverage: 95, verified: 90, recency: 85 },
      records: { documents: 1, warranties: 1, photos: 1, contacts: 1, inventory: 1, permits: 1, insurance: 1, maintenance: 1 },
      noUnresolvedSafety: true, annualReviewCurrent: true },
    { id: 'cedar', name: 'SAMPLE — Cedar House', tag: 'Full folder, worn home',
      blurb: 'A made-up older home. Every paper is saved — but the roof and furnace are near the end.',
      health: { roof: 35, hvac: 40, plumbing: 55, electrical: 60, structure: 70, safety: 65, upkeep: 38, energy: 45 },
      trust: { builder: 80, contractors: 85, warranties: 70, maintenance: 95, permits: 90, inspections: 75, photos: 90, insurance: 90, ownership: 100, emergency: 85 },
      confidence: { coverage: 90, verified: 80, recency: 70 },
      records: { documents: 1, warranties: 1, photos: 1, contacts: 1, inventory: 1, permits: 1, insurance: 1, maintenance: 1 },
      noUnresolvedSafety: true, annualReviewCurrent: false },
    { id: 'birch', name: 'SAMPLE — Birch House', tag: 'Sound home, thin folder',
      blurb: 'A made-up newer home in good shape — but almost nothing is written down or checked.',
      health: { roof: 95, hvac: 92, plumbing: 90, electrical: 94, structure: 96, safety: 88, upkeep: 85, energy: 90 },
      trust: { builder: 40, contractors: 20, warranties: 30, maintenance: 10, permits: 25, inspections: 0, photos: 35, insurance: 50, ownership: 60, emergency: 0 },
      confidence: { coverage: 45, verified: 20, recency: 60 },
      records: { documents: 1, warranties: 0, photos: 1, contacts: 0, inventory: 0, permits: 0, insurance: 1, maintenance: 0 },
      noUnresolvedSafety: true, annualReviewCurrent: false },
    { id: 'blank', name: 'SAMPLE — Blank Slate', tag: 'Almost nothing known',
      blurb: 'A made-up home with no records yet. Watch the scores refuse to guess.',
      health: { roof: null, hvac: null, plumbing: null, electrical: null, structure: null, safety: 70, upkeep: null, energy: null },
      trust: {}, confidence: { coverage: 5, verified: 0, recency: 0 },
      records: {}, noUnresolvedSafety: false, annualReviewCurrent: false }
  ];

  var api = { HEALTH_PARTS: HEALTH_PARTS, TRUST_PARTS: TRUST_PARTS, RECORD_ITEMS: RECORD_ITEMS,
    CERT_LEVELS: CERT_LEVELS, SAMPLE_HOMES: SAMPLE_HOMES,
    healthScore: healthScore, healthBand: healthBand, trustScore: trustScore, trustGrade: trustGrade,
    confidenceScore: confidenceScore, completeness: completeness, certification: certification,
    summarize: summarize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OrivazScores = api;
})(typeof window !== 'undefined' ? window : globalThis);
