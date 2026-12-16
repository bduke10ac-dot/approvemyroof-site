/* Orivaz Wave D BUILD 8 — Revenue Intelligence / consent / founding.
   Owned code. SAMPLE data only. No checkout, no data sale, no network.
   Sources: wave-d-fidelity slice-06 S6-001..S6-026, S6-070..S6-074;
   slice-01 pricing v1/v2; slice-07 founding builder; spec/CONFLICTS-AND-OPEN.md;
   extra/pricing/PRICING.md. Pricing conflicts are FLAGGED, never decided here. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OrivazRevenue = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(+n) ? +n : lo));
  const round = n => Math.round(n);

  /* ---------- Sample homes: fictional, anonymized (ZIP area only, no names/addresses) ---------- */
  const SAMPLE_HOMES = [
    { id:'SAMPLE-01', zip:'370xx', verified:true,  roofAge:14, hvacAge:16, waterHeaterAge:9,  hardWater:true,  stormScore:88, warrantyDays:45,  monthsSinceTermite:30, solarScore:72, ownershipYears:11, maintenanceGapMonths:14, insuranceReviewMonths:26 },
    { id:'SAMPLE-02', zip:'370xx', verified:true,  roofAge:11, hvacAge:9,  waterHeaterAge:6,  hardWater:false, stormScore:76, warrantyDays:200, monthsSinceTermite:12, solarScore:55, ownershipYears:6,  maintenanceGapMonths:4,  insuranceReviewMonths:10 },
    { id:'SAMPLE-03', zip:'371xx', verified:true,  roofAge:6,  hvacAge:5,  waterHeaterAge:4,  hardWater:true,  stormScore:40, warrantyDays:720, monthsSinceTermite:8,  solarScore:81, ownershipYears:3,  maintenanceGapMonths:2,  insuranceReviewMonths:6 },
    { id:'SAMPLE-04', zip:'371xx', verified:false, roofAge:18, hvacAge:19, waterHeaterAge:12, hardWater:true,  stormScore:92, warrantyDays:-30, monthsSinceTermite:48, solarScore:30, ownershipYears:19, maintenanceGapMonths:30, insuranceReviewMonths:40 },
    { id:'SAMPLE-05', zip:'372xx', verified:true,  roofAge:10, hvacAge:13, waterHeaterAge:8,  hardWater:true,  stormScore:82, warrantyDays:80,  monthsSinceTermite:26, solarScore:64, ownershipYears:9,  maintenanceGapMonths:11, insuranceReviewMonths:20 },
    { id:'SAMPLE-06', zip:'372xx', verified:true,  roofAge:3,  hvacAge:2,  waterHeaterAge:2,  hardWater:false, stormScore:35, warrantyDays:900, monthsSinceTermite:5,  solarScore:88, ownershipYears:1,  maintenanceGapMonths:0,  insuranceReviewMonths:3 },
    { id:'SAMPLE-07', zip:'370xx', verified:true,  roofAge:12, hvacAge:15, waterHeaterAge:7,  hardWater:false, stormScore:68, warrantyDays:60,  monthsSinceTermite:20, solarScore:48, ownershipYears:13, maintenanceGapMonths:9,  insuranceReviewMonths:18 },
    { id:'SAMPLE-08', zip:'371xx', verified:true,  roofAge:8,  hvacAge:11, waterHeaterAge:10, hardWater:true,  stormScore:55, warrantyDays:150, monthsSinceTermite:28, solarScore:59, ownershipYears:8,  maintenanceGapMonths:16, insuranceReviewMonths:24 },
    { id:'SAMPLE-09', zip:'372xx', verified:false, roofAge:15, hvacAge:12, waterHeaterAge:5,  hardWater:false, stormScore:79, warrantyDays:30,  monthsSinceTermite:36, solarScore:41, ownershipYears:15, maintenanceGapMonths:20, insuranceReviewMonths:32 },
    { id:'SAMPLE-10', zip:'370xx', verified:true,  roofAge:5,  hvacAge:7,  waterHeaterAge:3,  hardWater:false, stormScore:45, warrantyDays:500, monthsSinceTermite:10, solarScore:77, ownershipYears:4,  maintenanceGapMonths:3,  insuranceReviewMonths:8 },
    { id:'SAMPLE-11', zip:'371xx', verified:true,  roofAge:13, hvacAge:17, waterHeaterAge:11, hardWater:true,  stormScore:85, warrantyDays:15,  monthsSinceTermite:40, solarScore:36, ownershipYears:17, maintenanceGapMonths:24, insuranceReviewMonths:36 },
    { id:'SAMPLE-12', zip:'372xx', verified:true,  roofAge:9,  hvacAge:10, waterHeaterAge:8,  hardWater:true,  stormScore:61, warrantyDays:88,  monthsSinceTermite:24, solarScore:69, ownershipYears:7,  maintenanceGapMonths:12, insuranceReviewMonths:22 }
  ];

  /* ---------- Opportunity scoring: 11 categories (S6-016), 0-100 + reason + action + urgency ---------- */
  function urgency(score){ return score>=75?'Critical':score>=55?'High':score>=30?'Medium':'Low'; }
  function opp(category,label,score,reason,action){
    const s=round(clamp(score,0,100));
    return { category, label, score:s, urgency:urgency(s), reason, action };
  }
  function scoreHome(h){
    const roof=h.roofAge, hvac=h.hvacAge, wh=h.waterHeaterAge, storm=clamp(h.stormScore,0,100);
    return [
      // Slice example: roof >=10 yrs + high storm density ≈ 85.
      opp('roof-replace','Roof replacement', roof*4 + storm*0.35 + (roof>=12?12:0),
        `Roof ${roof} yrs, storm score ${storm}/100`, 'Offer roof inspection / replacement estimate (homeowner chooses)'),
      opp('roof-inspect','Roof inspection', roof*3.5 + storm*0.3,
        `Roof ${roof} yrs in storm area ${storm}/100`, 'Schedule a roof inspection reminder'),
      opp('hvac-replace','HVAC replacement', hvac*4.5 + (hvac>=15?15:0),
        `HVAC ${hvac} yrs (15+ = replacement window)`, 'Offer HVAC replacement quote before peak season'),
      opp('hvac-service','HVAC service', hvac*3 + h.maintenanceGapMonths*1.2,
        `HVAC ${hvac} yrs, ${h.maintenanceGapMonths} mo maintenance gap`, 'Send seasonal service reminder'),
      opp('water-heater','Water heater', wh*6 + (h.hardWater?18:0) + (wh>=8?10:0),
        `Water heater ${wh} yrs${h.hardWater?', hard-water area':''}`, 'Offer water-heater check / replacement quote'),
      opp('plumbing-water','Plumbing / water treatment', (h.hardWater?45:10) + wh*3,
        h.hardWater?'Hard-water area — scale/treatment relevant':'No hard-water signal', 'Offer water-quality test information'),
      opp('termite','Termite inspection', h.monthsSinceTermite*1.8,
        `${h.monthsSinceTermite} mo since last termite inspection (24+ = overdue)`, 'Remind homeowner to book termite inspection'),
      opp('warranty','Warranty / extended warranty', h.warrantyDays<0?90:h.warrantyDays<=90?85-h.warrantyDays*0.3:h.warrantyDays<=180?45:15,
        h.warrantyDays<0?`Warranty expired ${-h.warrantyDays} days ago`:`Warranty expires in ${h.warrantyDays} days`,
        'Notify homeowner before expiry; extended-warranty info only if consented'),
      opp('insurance-review','Insurance review', roof*2.5 + h.insuranceReviewMonths*1.1 + storm*0.15,
        `Roof ${roof} yrs, ${h.insuranceReviewMonths} mo since insurance review`, 'Suggest an insurance review (no data sent without consent)'),
      opp('solar','Solar suitability', clamp(h.solarScore,0,100) - (roof>=12?25:0),
        `Solar suitability ${h.solarScore}/100${roof>=12?', but roof is aging — roof first':''}`, 'Share solar education if homeowner opted in'),
      opp('realtor-seller','Realtor seller readiness', h.ownershipYears*4 + (h.ownershipYears>=7?15:0),
        `Owned ${h.ownershipYears} yrs (7+ = possible seller window)`, 'Offer a documented-history resale packet — never a cold solicitation')
    ].sort((a,b)=>b.score-a.score);
  }

  /* ---------- Dashboard aggregates (S6-015) ---------- */
  function dashboard(homes){
    const hs=homes||SAMPLE_HOMES, n=hs.length||1;
    const avg=k=>round(hs.reduce((s,h)=>s+h[k],0)/n*10)/10;
    const scored=hs.map(h=>({home:h,opps:scoreHome(h)}));
    return {
      totalHomes:hs.length,
      verifiedHomes:hs.filter(h=>h.verified).length,
      avgRoofAge:avg('roofAge'), avgHvacAge:avg('hvacAge'), avgWaterHeaterAge:avg('waterHeaterAge'),
      warrantiesExpiring90:hs.filter(h=>h.warrantyDays>=0&&h.warrantyDays<=90).length,
      warrantiesExpired:hs.filter(h=>h.warrantyDays<0).length,
      stormHomes:hs.filter(h=>h.stormScore>=70).length,
      hardWaterHomes:hs.filter(h=>h.hardWater).length,
      missingMaintenance:hs.filter(h=>h.maintenanceGapMonths>=12).length,
      upcomingReplacements:scored.reduce((s,x)=>s+x.opps.filter(o=>o.score>=55&&/replace|water-heater/.test(o.category)).length,0),
      criticalOpportunities:scored.reduce((s,x)=>s+x.opps.filter(o=>o.urgency==='Critical').length,0),
      byCategory:Object.fromEntries([...new Set(scored.flatMap(x=>x.opps.map(o=>o.category)))]
        .map(c=>[c, scored.filter(x=>x.opps.find(o=>o.category===c&&o.score>=55)).length]))
    };
  }

  /* ---------- Consent: 6 toggles (S6-019), ALL default OFF. Changeable anytime. ---------- */
  const CONSENT_TOGGLES=[
    { id:'shareNothing',        label:'Share nothing',              desc:'Master off-switch. Overrides every other choice below.' },
    { id:'anonymizedOnly',      label:'Anonymized counts only',     desc:'Your home may count in ZIP-area totals (groups of 5+). No name, no address, ever.' },
    { id:'inAppOffers',         label:'In-app offers',              desc:'See vendor offers inside Orivaz. You choose whether to respond.' },
    { id:'directContact',       label:'Direct contact',             desc:'A vendor you pick may contact you directly. Off unless you turn it on.' },
    { id:'warrantyInsurance',   label:'Warranty / insurance only',  desc:'Sharing limited to warranty and insurance-review purposes.' },
    { id:'contractorReminders', label:'Contractor reminders',       desc:'Maintenance reminders from contractors who worked on your home.' }
  ];
  function defaultConsent(){ return Object.fromEntries(CONSENT_TOGGLES.map(t=>[t.id,false])); }
  function effectiveConsent(c){
    const base={...defaultConsent(),...(c||{})};
    if(base.shareNothing) return {...defaultConsent(), shareNothing:true}; // override wins
    return base;
  }
  // What a given consent state actually permits. Nothing here sells data.
  function permissions(c){
    const e=effectiveConsent(c);
    return {
      anonymizedCounts: !!e.anonymizedOnly,
      inAppOffers: !!e.inAppOffers,
      directContact: !!e.directContact,
      warrantyInsurance: !!e.warrantyInsurance,
      contractorReminders: !!e.contractorReminders,
      dataSale: false,          // never — consent enables offers/counts, not sale of personal info
      personalInfoShared: false // anonymized-unless-homeowner-connects (S6-024)
    };
  }

  /* ---------- Anonymized marketplace preview (S6-018): counts only, k>=5 suppression ---------- */
  const MIN_GROUP=5;
  function marketplaceGroups(homes, consent){
    if(!permissions(consent).anonymizedCounts)
      return { visible:false, reason:'Anonymized-counts consent is OFF — no groups shown to partners.', groups:[] };
    const hs=homes||SAMPLE_HOMES;
    const defs=[
      ['Roofs 10+ yrs in storm areas', h=>h.roofAge>=10&&h.stormScore>=70],
      ['Water heaters 8+ yrs, hard-water', h=>h.waterHeaterAge>=8&&h.hardWater],
      ['HVAC 12+ yrs', h=>h.hvacAge>=12],
      ['Warranties expiring <90 days', h=>h.warrantyDays>=0&&h.warrantyDays<90],
      ['No termite inspection 24+ mo', h=>h.monthsSinceTermite>=24]
    ];
    const groups=defs.map(([label,fn])=>{
      const count=hs.filter(fn).length;
      // Suppress small groups so a count can never point at an identifiable home.
      return count>=MIN_GROUP
        ? { label, count, suppressed:false, fields:['zip-area','type','urgency','window','confidence'] }
        : { label, count:null, suppressed:true, note:`Hidden — fewer than ${MIN_GROUP} homes (privacy floor)` };
    });
    return { visible:true, reason:'Counts only. No names, addresses, or contact details — by design.', groups };
  }

  /* ---------- Partner tiers (S6-021): DISPLAY ONLY, no checkout ---------- */
  const PARTNER_TIERS=[
    { name:'Starter',   price:'$99/mo',    note:'Anonymized opportunity counts, basic alerts', status:'display-only' },
    { name:'Growth',    price:'$299/mo',   note:'More categories/ZIPs, offer tools (homeowner-consented)', status:'display-only' },
    { name:'Territory', price:'$999+/mo',  note:'Exclusive ZIP/category, alerts, CRM export — exclusivity terms UNDECIDED', status:'display-only' },
    { name:'Enterprise',price:'Custom',    note:'API, bulk, custom reporting — API/data terms need legal review', status:'display-only' }
  ];

  /* ---------- Founding programs (S6-070..074, slice-07): display + local checklist only ---------- */
  const FOUNDING_PROGRAMS=[
    { name:'Founding Builder Program', tagline:'Build Better. Deliver Smarter. Free. / Help Build the Future of Homeownership',
      benefits:['Founding badge','Lifetime preferred/founding pricing (amount UNDECIDED)','Priority feature requests & support','Early access','Website recognition','Direct product input'],
      qualification:['Minimum homes/year (threshold UNDECIDED)','Use Orivaz for every home','Complete documents per home','Feedback sessions','Anonymized metrics / testimonial permission'],
      variants:'CONFLICT: first 20 builders lifetime-free vs 25 complimentary activations vs first-25 vs first-100 homes vs current first-10-closings-free. Not decided here.' },
    { name:'Founding Partners (all roles)', tagline:'Builders · Realtors · Contractors · Inspectors · Insurance agencies · Vendors · Homeowners',
      benefits:['Founding badge','Lifetime discount — not free (per S6-073 adjustment; % UNDECIDED)','Early access','Priority support','Product input','Featured marketplace placement (pay-to-rank guardrail needed)'],
      qualification:['Time-limited enrollment window (dates UNDECIDED)','Role verification'],
      variants:'CONFLICT: Founding Partner $29/mo forever (slice-01 v2) vs lifetime-discount model (S6-073). Not decided here.' },
    { name:'Referral unlocks', tagline:'Network loop: builder → homeowner → contractor → supplier → builder',
      benefits:['Onboard 50 homeowners → perk (UNDECIDED)','Refer 10 contractors → perk (UNDECIDED)','25 verified records → perk (UNDECIDED)'],
      qualification:['Verified, consented records only — no bought or scraped data'],
      variants:'Perk values were never specified in source files. Flagged, not invented.' }
  ];

  /* ---------- Pricing conflicts: flagged, NOT decided (Brian decision) ---------- */
  const PRICING_CONFLICTS=[
    { topic:'Builder per-home price', options:['$50–200/home enterprise (S6-011)','$99 volume / $149 Pro / $249 Portfolio, first 10 free (current web)'], status:'UNDECIDED — Brian pick' },
    { topic:'Who pays the $149', options:['Builder pays, homeowner owns record (Dec 14 ladder)','Buyer-paid selection-sheet option / closing gift (Oct 20)'], status:'UNDECIDED — keep/kill buyer-paid' },
    { topic:'Founding builder offer', options:['First 20 builders, lifetime portal free (S6-070)','25 complimentary activations (slice-07)','First-25 / first-100 homes (inventory)','First 10 closings free (current)'], status:'UNDECIDED — Brian pick' },
    { topic:'Homeowner paid tier', options:['$5/mo or $50/yr Premium (v1)','Orivaz Protect $5–15/mo (S6-010)','Homeowner Pro $9/mo (v2)','$19/mo / $190/yr (old app)','$99/yr (research)','$59/yr Homeowner Plus (pricing model)'], status:'UNDECIDED — core record stays free either way' },
    { topic:'Realtor pricing', options:['Realtor Pro $49/mo (v1/v2)','Realtor = distribution channel, not a subscription payer (master spec)'], status:'UNDECIDED — Brian pick' },
    { topic:'Contractor / partner pricing', options:['Contractor Pro $29/mo (v2)','Partner tiers $99 / $299 / $999+ / Enterprise (S6-021)','Founding Partner $29/mo forever (v2)','$29–79/mo or per-verified-job (pricing model)'], status:'UNDECIDED — Brian pick' },
    { topic:'One-time reports / transfer', options:['$25 homeowner report (v2)','Claims report $49–99, transfer $99–100 (drafts, unvalidated)','Basic transfer free — record must travel'], status:'UNDECIDED — none validated with a payer' }
  ];

  const TRUST_COPY='Orivaz never sells your personal property information without your permission';

  return { SAMPLE_HOMES, scoreHome, urgency, dashboard, CONSENT_TOGGLES, defaultConsent,
           effectiveConsent, permissions, marketplaceGroups, MIN_GROUP,
           PARTNER_TIERS, FOUNDING_PROGRAMS, PRICING_CONFLICTS, TRUST_COPY };
});
