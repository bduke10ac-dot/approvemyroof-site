/* Orivaz Living360 — Wave D Build 9 (neighborhood / civic / 360)
   Source spec: wave-d-fidelity/slice-01.md §G + HomeFacts 360 row (F9).
   OWNED code, no dependencies, works offline. ALL data below is SAMPLE /
   ILLUSTRATIVE structure only — no real officials, providers, distances,
   rates, or scores for any real address. Live values must come from
   official / verified sources at integration time (see `sourceToConnect`). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Living360 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SAMPLE = true; // every record in this file is sample structure
  var SAMPLE_LABEL = 'SAMPLE — illustrative structure only, not live data for any real address';

  /* ---------- Living Experience Score (F9 exact weights) ---------- */
  var SCORE_WEIGHTS = [
    { key: 'condition', label: 'Home Condition', weight: 20 },
    { key: 'safety', label: 'Safety', weight: 10 },
    { key: 'schools', label: 'Schools', weight: 10 },
    { key: 'market', label: 'Market Strength', weight: 15 },
    { key: 'growth', label: 'Growth Outlook', weight: 10 },
    { key: 'lifestyle', label: 'Lifestyle & Amenities', weight: 10 },
    { key: 'environment', label: 'Environment', weight: 10 },
    { key: 'commute', label: 'Commute & Transport', weight: 5 },
    { key: 'healthcare', label: 'Healthcare Access', weight: 5 },
    { key: 'shoppingDining', label: 'Shopping & Dining', weight: 5 }
  ];
  function clamp100(n) { n = Number(n); if (!isFinite(n)) return 0; return Math.max(0, Math.min(100, n)); }
  function livingExperienceScore(scores) {
    scores = scores || {};
    var totalWeight = 0, weighted = 0, parts = SCORE_WEIGHTS.map(function (w) {
      var s = clamp100(scores[w.key]); totalWeight += w.weight; weighted += s * w.weight;
      return { key: w.key, label: w.label, weight: w.weight, score: s, points: +(s * w.weight / 100).toFixed(2) };
    });
    var total = totalWeight ? Math.round(weighted / totalWeight) : 0;
    return { total: total, grade: gradeFor(total), parts: parts, sample: SAMPLE };
  }
  function gradeFor(total) {
    if (total >= 90) return 'Exceptional'; if (total >= 80) return 'Strong';
    if (total >= 70) return 'Good'; if (total >= 60) return 'Fair';
    if (total >= 50) return 'Mixed'; return 'Challenging';
  }
  var SAMPLE_SCORES = { condition: 88, safety: 84, schools: 90, market: 86, growth: 82,
    lifestyle: 91, environment: 78, commute: 74, healthcare: 89, shoppingDining: 93 };

  /* ---------- Tax Intelligence (calculators; inputs are user/sample) ---------- */
  // assessedValue, millageRate (per $1,000), exemptions [{label, amount}] (assessed-value reduction)
  function propertyTax(input) {
    input = input || {};
    var assessed = Math.max(0, Number(input.assessedValue) || 0);
    var market = Math.max(0, Number(input.marketValue) || 0);
    var millage = Math.max(0, Number(input.millageRate) || 0);
    var exempt = (input.exemptions || []).reduce(function (a, e) { return a + Math.max(0, Number(e.amount) || 0); }, 0);
    var taxable = Math.max(0, assessed - exempt);
    var annual = taxable * millage / 1000;
    return { assessedValue: assessed, marketValue: market, exemptionTotal: exempt, taxableValue: taxable,
      millageRate: millage, annualTax: +annual.toFixed(2), monthlyTax: +(annual / 12).toFixed(2),
      assessmentRatio: market ? +(assessed / market * 100).toFixed(1) : null,
      effectiveRatePct: market ? +(annual / market * 100).toFixed(3) : null, sample: SAMPLE };
  }
  // 5/10-yr forecast: annual growth in assessed value + millage drift
  function taxForecast(input, years) {
    var base = propertyTax(input), g = Number(input.assessmentGrowthPct) || 0, m = Number(input.millageDriftPct) || 0;
    years = Math.max(1, Math.min(30, years || 10));
    var rows = [], cum = 0;
    for (var y = 1; y <= years; y++) {
      var assessed = base.assessedValue * Math.pow(1 + g / 100, y);
      var millage = base.millageRate * Math.pow(1 + m / 100, y);
      var t = propertyTax({ assessedValue: assessed, millageRate: millage, exemptions: input.exemptions });
      cum += t.annualTax;
      rows.push({ year: y, assessedValue: Math.round(assessed), millageRate: +millage.toFixed(3),
        annualTax: t.annualTax, cumulative: +cum.toFixed(2) });
    }
    return { rows: rows, totalOverPeriod: +cum.toFixed(2), sample: SAMPLE };
  }
  // comparison vs benchmarks: [{label, annualTax}] -> % above/below + insight sentence
  function taxComparison(myAnnualTax, benchmarks) {
    return (benchmarks || []).map(function (b) {
      var pct = b.annualTax ? +(((myAnnualTax - b.annualTax) / b.annualTax) * 100).toFixed(1) : null;
      return { label: b.label, benchmarkTax: b.annualTax, diffPct: pct,
        insight: pct === null ? 'No benchmark yet'
          : Math.abs(pct) < 0.5 ? 'About even with the ' + b.label + ' average'
          : Math.abs(pct) + '% ' + (pct < 0 ? 'below' : 'above') + ' the ' + b.label + ' average' };
    });
  }
  var TAX_ENVIRONMENT = [ // structure only — rates intentionally blank/sample
    { group: 'Sales tax', fields: ['State rate', 'County rate', 'City rate', 'Special district', 'Combined rate', 'Tax-free holidays'] },
    { group: 'Income tax', fields: ['State brackets', 'Local rate', 'Retirement / pension treatment', 'Social Security treatment'] },
    { group: 'Vehicle', fields: ['Registration', 'Wheel tax', 'Personal-property tax', 'Emissions fee'] },
    { group: 'Business', fields: ['Business license', 'Business taxes', 'Commercial rate', 'Occupational tax'] },
    { group: 'Utility taxes & fees', fields: ['Electric', 'Gas', 'Water', 'Sewer', 'Stormwater', 'Solid waste', 'Franchise / surcharges'] }
  ];
  var EXEMPTION_TYPES = ['Homestead', 'Senior', 'Veteran', 'Disability', 'Agricultural / greenbelt'];

  /* ---------- Cost of Living Dashboard ---------- */
  var COST_CATEGORIES = [
    { key: 'propertyTax', label: 'Property tax' }, { key: 'salesTax', label: 'Sales tax (est.)' },
    { key: 'utilities', label: 'Utilities' }, { key: 'insurance', label: 'Home insurance' },
    { key: 'hoa', label: 'HOA' }, { key: 'floodInsurance', label: 'Flood insurance' },
    { key: 'maintenance', label: 'Maintenance reserve' }, { key: 'lawn', label: 'Lawn / exterior' },
    { key: 'fuel', label: 'Fuel / commute' }, { key: 'childcare', label: 'Childcare' },
    { key: 'healthcare', label: 'Healthcare' }, { key: 'groceries', label: 'Groceries (index-based)' }
  ];
  function costOfLiving(monthly) {
    monthly = monthly || {};
    var rows = COST_CATEGORIES.map(function (c) {
      return { key: c.key, label: c.label, monthly: Math.max(0, Number(monthly[c.key]) || 0) };
    });
    var total = rows.reduce(function (a, r) { return a + r.monthly; }, 0);
    rows.forEach(function (r) { r.sharePct = total ? +(r.monthly / total * 100).toFixed(1) : 0; });
    return { rows: rows, monthlyTotal: +total.toFixed(2), annualTotal: +(total * 12).toFixed(2), sample: SAMPLE };
  }
  var SAMPLE_COSTS = { propertyTax: 285, salesTax: 140, utilities: 230, insurance: 165, hoa: 75,
    floodInsurance: 0, maintenance: 200, lawn: 90, fuel: 180, childcare: 0, healthcare: 220, groceries: 720 };

  /* ---------- Utilities: estimate + setup ---------- */
  // Transparent assumption-based estimate (NOT a quote): base + per-sqft + per-occupant factors
  var UTILITY_ASSUMPTIONS = 'Sample model: monthly = base + (sqft × rate) + (occupants × rate). ' +
    'Climate, insulation, HVAC efficiency, and actual provider rates change real bills — verify with the provider.';
  function utilityEstimate(input) {
    input = input || {};
    var sqft = Math.max(0, Number(input.sqft) || 0), occ = Math.max(0, Number(input.occupants) || 0);
    var model = { electric: [45, 0.055, 9], gas: [18, 0.02, 4], water: [22, 0.004, 11],
      sewer: [20, 0.003, 9], trash: [24, 0, 0], internet: [65, 0, 0] };
    var rows = Object.keys(model).map(function (k) {
      var m = model[k];
      return { type: k, monthly: +(m[0] + sqft * m[1] + occ * m[2]).toFixed(2) };
    });
    return { rows: rows, monthlyTotal: +rows.reduce(function (a, r) { return a + r.monthly; }, 0).toFixed(2),
      assumptions: UTILITY_ASSUMPTIONS, sample: SAMPLE };
  }
  var UTILITY_TYPES = [
    { key: 'electric', label: 'Electric', detail: ['Provider & territory', 'Generation mix', 'Outage / reliability', 'Smart meter', 'Time-of-use plans', 'Solar interconnection', 'Start / stop / transfer', 'Outage reporting'] },
    { key: 'gas', label: 'Natural gas', detail: ['Provider', 'Leak / emergency line', 'Budget billing', 'Start / stop / transfer', 'Rates'] },
    { key: 'water', label: 'Water', detail: ['Provider', 'Water quality / Consumer Confidence Report', 'Restrictions', 'Rates & budget billing', 'Leak reporting'] },
    { key: 'sewer', label: 'Sewer & stormwater', detail: ['Connection type', 'Sewer rates', 'Stormwater fee', 'Flood resources', 'Backup reporting'] },
    { key: 'trash', label: 'Trash & recycling', detail: ['Pickup day', 'Recycling', 'Bulk / yard waste', 'Holiday schedule', 'Hazardous waste'] },
    { key: 'internet', label: 'Internet / broadband', detail: ['Fiber / cable / DSL / fixed-wireless / satellite', 'Speeds & pricing', 'Install', 'Ratings', 'Data caps & equipment', 'Residential vs business'] },
    { key: 'mobile', label: 'Mobile coverage', detail: ['Carriers', '5G / LTE', 'Indoor / outdoor signal', 'Congestion'] },
    { key: 'tv', label: 'TV', detail: ['Cable / fiber / satellite', 'Streaming readiness by speed'] }
  ];
  var SETUP_CHECKLIST = [
    { key: 'electric', label: 'Start electric service', when: '1–2 weeks before move-in' },
    { key: 'water', label: 'Start water / sewer', when: '1–2 weeks before move-in' },
    { key: 'gas', label: 'Start gas (if applicable) + safety check', when: 'Schedule technician visit' },
    { key: 'internet', label: 'Compare & order internet / phone', when: 'Book install for move-in week' },
    { key: 'trash', label: 'Enroll trash / recycling, confirm pickup day', when: 'Before first week' },
    { key: 'mail', label: 'USPS change of address', when: '2 weeks before' },
    { key: 'voter', label: 'Update voter registration address', when: 'Before registration deadline' },
    { key: 'dmv', label: 'Update driver license / vehicle registration', when: 'Within state deadline after move' },
    { key: 'insurance', label: 'Bind / transfer homeowners insurance', when: 'Before closing' },
    { key: 'emergency', label: 'Save emergency contacts (outage, gas leak, 811)', when: 'Day one' }
  ];
  function checklistProgress(doneKeys) {
    var done = SETUP_CHECKLIST.filter(function (i) { return (doneKeys || []).indexOf(i.key) >= 0; }).length;
    return { done: done, total: SETUP_CHECKLIST.length,
      pct: SETUP_CHECKLIST.length ? Math.round(done / SETUP_CHECKLIST.length * 100) : 0 };
  }

  /* ---------- Officials / civic (structure; names intentionally placeholders) ---------- */
  var OFFICIAL_LEVELS = [
    { level: 'Municipal', roles: ['Mayor', 'Vice-Mayor', 'Alderman / Council member', 'Planning Commission', 'Zoning Board', 'Historic Commission', 'Municipal Court', 'City Manager', 'Public Works', 'Building & Codes'] },
    { level: 'County', roles: ['County Mayor / Executive', 'County Commissioner', 'Trustee (tax collector)', 'Assessor of Property', 'Register of Deeds', 'County Clerk', 'Sheriff', 'Emergency Management', 'Highway Department', 'Health Department', 'Election Commission'] },
    { level: 'School District', roles: ['School Board member', 'Superintendent', 'District administration'] },
    { level: 'State', roles: ['State House Representative', 'State Senator', 'Governor', 'Lt. Governor', 'Attorney General', 'Transportation / Environment / Revenue / Commerce departments'] },
    { level: 'Federal', roles: ['U.S. House Representative', 'U.S. Senator', 'U.S. Senator', 'District offices'] }
  ];
  var OFFICIAL_CARD_FIELDS = ['Name', 'Title', 'District', 'Photo', 'Official email', 'Phone', 'Office address',
    'Website', 'Office hours', 'Next election', 'Term', 'Party', 'Committees'];
  function sampleOfficials() {
    var out = [];
    OFFICIAL_LEVELS.forEach(function (l) { l.roles.forEach(function (r) {
      out.push({ level: l.level, role: r, name: 'Sample — awaiting official source', district: 'Sample district',
        contact: 'Verify via official directory', sourceToConnect: 'Official government directory (refreshed, never static)', sample: SAMPLE });
    }); });
    return out;
  }
  var CIVIC_DASHBOARD = ['City Hall', 'Polling place', 'Voter registration office', 'DMV / driver services',
    'County clerk', 'Assessor', 'Register of deeds', 'Trustee / tax collector', 'Police / sheriff', 'Fire / EMS',
    'Library', 'Post office'].map(function (n) {
      return { name: n, fields: ['Distance', 'Drive time', 'Walk time', 'Phone', 'Website', 'Hours', 'Services', 'Appointments'],
        sample: SAMPLE };
    });
  var VOTER = { nonpartisan: true,
    actions: ['Check registration status', 'Register to vote', 'Update / change address', 'Registration deadlines',
      'Absentee voting', 'Early voting', 'Election calendar', 'Sample ballot', 'Polling place (address, parking, ADA, directions)'],
    districts: ['Precinct', 'Ward', 'Council', 'County commission', 'School board', 'State House', 'State Senate', 'Congressional', 'Judicial'],
    officialDirectory: 'https://vote.gov', sample: SAMPLE };
  var DMV = { services: ['Driver license renewal', 'REAL ID', 'Vehicle registration / title', 'Emissions', 'Road / knowledge testing', 'Address change'],
    fields: ['Nearest office', 'Distance / drive time', 'Hours', 'Appointments', 'Services offered'], sample: SAMPLE };
  var GOV_SERVICES = [
    { group: 'Safety', items: ['Police', 'Sheriff', 'Fire', 'EMS', 'Emergency management'] },
    { group: 'Permits & land', items: ['Permits', 'Codes', 'Planning / zoning', 'GIS / parcel maps', 'Public works', 'Streets'] },
    { group: 'Utilities (public)', items: ['Water', 'Sewer', 'Electric', 'Gas', 'Trash', 'Stormwater'] },
    { group: 'Community', items: ['Library', 'Parks & recreation', 'Animal services', 'Senior services', 'Community centers', 'Social services', 'Public health'] }
  ];
  var GOV_ACTIVITY = ['Zoning / rezoning cases', 'Road projects', 'Utility projects', 'School boundary changes',
    'Commercial development', 'Public hearings', 'Neighborhood meetings', 'Capital projects', 'Parks & greenways'];
  var GOV_HUB_LINKS = ['Assessor / appraiser', 'Register of deeds', 'County clerk', 'Trustee', 'GIS', 'Planning & zoning',
    'Building & codes', 'Permits', 'School district', 'Election commission', 'Utility districts'];
  var EMERGENCY_CONTACTS = ['911 (emergency)', 'Police non-emergency', 'Fire non-emergency', 'Power outage',
    'Gas leak', 'Water main break', 'Sewer backup', 'Poison control', '811 — call before you dig'];

  /* ---------- Amenities / lifestyle (sample rows, labeled) ---------- */
  var AMENITY_CATEGORIES = ['Grocery', 'Pharmacy', 'Hospital / ER', 'Urgent care', 'Dentist', 'Vet', 'Gas',
    'Bank', 'USPS', 'Dry cleaner', 'Auto', 'Hardware', 'Home improvement', 'Pet', 'Childcare', 'Fitness', 'Parks'];
  var SAMPLE_AMENITIES = [
    ['Grocery', 'Sample Market A', 0.8, 4, 16, 4.6], ['Pharmacy', 'Sample Pharmacy', 1.1, 5, 22, 4.4],
    ['Hospital / ER', 'Sample Medical Center', 4.2, 11, null, 4.3], ['Urgent care', 'Sample Urgent Care', 1.6, 6, 32, 4.5],
    ['Dentist', 'Sample Dental', 1.3, 5, 26, 4.8], ['Vet', 'Sample Animal Clinic', 2.0, 7, 40, 4.7],
    ['Gas', 'Sample Fuel Stop', 0.6, 3, 12, 4.2], ['Bank', 'Sample Bank Branch', 1.0, 4, 20, 4.1],
    ['USPS', 'Sample Post Office', 1.4, 5, 28, 3.9], ['Hardware', 'Sample Hardware', 1.8, 6, 36, 4.6],
    ['Home improvement', 'Sample Home Center', 3.1, 9, null, 4.4], ['Childcare', 'Sample Childcare', 0.9, 4, 18, 4.7],
    ['Fitness', 'Sample Fitness Club', 1.2, 5, 24, 4.5], ['Parks', 'Sample Community Park', 0.5, 2, 10, 4.8]
  ].map(function (r) { return { category: r[0], name: r[1], distanceMi: r[2], driveMin: r[3], walkMin: r[4],
    rating: r[5], hours: 'Sample hours — verify', sample: SAMPLE }; });
  function filterAmenities(list, query, maxDistanceMi) {
    var q = String(query || '').toLowerCase();
    return (list || []).filter(function (a) {
      return (!q || (a.category + ' ' + a.name).toLowerCase().indexOf(q) >= 0) &&
        (maxDistanceMi == null || a.distanceMi <= maxDistanceMi);
    }).sort(function (a, b) { return a.distanceMi - b.distanceMi; });
  }
  var LIFESTYLE_PANELS = [
    { title: 'Shopping & retail', items: ['Grocery / warehouse', 'Home improvement', 'Electronics', 'Sporting goods', 'Department / office / furniture', 'Local favorites: farmers markets, boutiques, breweries, food trucks, seasonal events'] },
    { title: 'Dining by cuisine', items: ['Fast / casual / fine / family', 'Breakfast', 'Pizza', 'Mexican', 'Italian', 'Asian', 'BBQ', 'Seafood', 'Steak', 'Dessert', 'Ratings & popularity'] },
    { title: 'Entertainment', items: ['Theaters', 'Bowling', 'Golf / pickleball / tennis', 'Community centers', 'Museums / music / concerts', 'Lakes / trails / fishing / boat ramps / campgrounds'] },
    { title: 'Transportation', items: ['Interstate access', 'Traffic & commute times', 'Public transit / park-and-ride', 'Airports / trains', 'EV charging', 'Bike routes', 'Rideshare pickup'] },
    { title: 'Family resources', items: ['Schools & daycare', 'Libraries', 'Youth sports', 'Churches', 'Community centers', 'Camps & after-school'] },
    { title: 'Health & wellness', items: ['Hospitals / ER', 'Urgent care', 'Specialists', 'Pharmacies', 'Fitness', 'Mental health', 'Senior care'] },
    { title: 'Schools', items: ['Assigned elementary / middle / high', 'District', 'Ratings & performance', 'Student–teacher ratio', 'Graduation rate', 'Boundary map', 'Private / charter', 'Distance', 'Rezoning alerts'] },
    { title: 'Crime & safety', items: ['Crime map & incidents by radius', 'Violent / property trends', 'Registry links (official)', 'Fire proximity', 'EMS / police response area', 'Safety score', 'Monthly / annual comparison'] },
    { title: 'Market & economic health', items: ['Comps, active listings, $/sqft, days on market', 'Trend: rising / flat / declining', 'Rental estimate & appreciation', 'Demand score', 'Median income & employment growth', 'Major employers', 'Population growth & outlook', 'New construction / foreclosure / inventory'] },
    { title: 'Environment', items: ['Flood', 'Tornado / wind / hail', 'Earthquake', 'Wildfire', 'Air & water quality', 'Noise', 'Tree canopy / heat island'] },
    { title: 'Future development & growth', items: ['Planned subdivisions', 'Roads', 'Commercial', 'Schools', 'Parks', 'Utilities & broadband', 'Zoning changes'] },
    { title: 'Smart-home readiness', items: ['Fiber availability', 'Smart meters', 'EV charging', 'Solar / battery / generator', 'Automation compatibility', 'Cellular coverage', 'Outage history', 'Renewables & rebates'] }
  ];

  /* ---------- HomeFacts 360™ — 22-section report structure (F9 order) ---------- */
  var REPORT_360 = [
    ['Property Overview', 'Address, type, beds/baths/sqft, lot, year built', 'Assessor / MLS / owner record'],
    ['Ownership History', 'Owners, sale dates/prices, transfers', 'Register of deeds'],
    ['Construction & Permits', 'Permits, inspections, additions, roof/HVAC age', 'Building & codes'],
    ['Insurance & Claims', 'Policy, claims history, coverage readiness', 'Owner / insurer (consented)'],
    ['Contractor History', 'Jobs, contractors, warranties, verification', 'Orivaz record vault'],
    ['Maintenance & Condition', 'Systems, service history, condition score, forecast', 'Orivaz record vault'],
    ['Tax Intelligence', 'Assessment, annual/monthly tax, exemptions, appeals, forecast', 'Assessor / trustee'],
    ['Parcel & GIS', 'Parcel ID, boundaries, lot lines, easements, maps', 'County GIS'],
    ['Zoning & Land Use', 'Zoning, setbacks, allowed uses, pending changes', 'Planning & zoning'],
    ['Schools', 'Assigned schools, ratings, boundaries, rezoning alerts', 'School district'],
    ['Crime & Safety', 'Incidents by radius, trends, safety score, response areas', 'Public safety data'],
    ['Healthcare Access', 'Hospitals, ER, urgent care, specialists, pharmacies', 'Verified places data'],
    ['Shopping & Dining', 'Retail, grocery, dining by cuisine, local favorites', 'Verified places data'],
    ['Parks & Recreation', 'Parks, trails, lakes, sports, entertainment', 'Verified places data / parks dept'],
    ['Transportation', 'Commute, interstate, transit, airports, EV, bike', 'DOT / transit agency'],
    ['Utilities & Internet', 'Providers, start/stop, speeds, coverage, cost estimates', 'Provider territory data'],
    ['Environment & Hazards', 'Flood, storm, wildfire, air/water, noise, canopy', 'FEMA / NOAA / EPA-class sources'],
    ['Cost of Living', 'Tax, utilities, insurance, HOA, childcare, grocery index', 'Computed + index sources'],
    ['Demographics & Community', 'Income, population, employers, growth, civic districts', 'Census-class sources'],
    ['Market Intelligence', 'Value, comps, $/sqft, DOM, rental, appreciation, demand', 'MLS / market data (licensed)'],
    ['Future Development', 'Planned subdivisions, roads, schools, commercial, zoning', 'Planning / capital projects'],
    ['AI Insights & Living Experience Score', 'Weighted score, strengths, watch-outs, next actions', 'Orivaz computed (inputs cited)']
  ].map(function (s, i) {
    return { n: i + 1, title: s[0], fields: s[1], sourceToConnect: s[2],
      status: 'Sample structure — awaiting verified source', sample: SAMPLE };
  });
  function reportCompleteness(sections, populatedTitles) {
    var done = (sections || []).filter(function (s) { return (populatedTitles || []).indexOf(s.title) >= 0; }).length;
    return { populated: done, total: (sections || []).length,
      pct: sections && sections.length ? Math.round(done / sections.length * 100) : 0 };
  }

  return { SAMPLE: SAMPLE, SAMPLE_LABEL: SAMPLE_LABEL, SCORE_WEIGHTS: SCORE_WEIGHTS, SAMPLE_SCORES: SAMPLE_SCORES,
    livingExperienceScore: livingExperienceScore, gradeFor: gradeFor,
    propertyTax: propertyTax, taxForecast: taxForecast, taxComparison: taxComparison,
    TAX_ENVIRONMENT: TAX_ENVIRONMENT, EXEMPTION_TYPES: EXEMPTION_TYPES,
    COST_CATEGORIES: COST_CATEGORIES, SAMPLE_COSTS: SAMPLE_COSTS, costOfLiving: costOfLiving,
    utilityEstimate: utilityEstimate, UTILITY_TYPES: UTILITY_TYPES, SETUP_CHECKLIST: SETUP_CHECKLIST,
    checklistProgress: checklistProgress, OFFICIAL_LEVELS: OFFICIAL_LEVELS, OFFICIAL_CARD_FIELDS: OFFICIAL_CARD_FIELDS,
    sampleOfficials: sampleOfficials, CIVIC_DASHBOARD: CIVIC_DASHBOARD, VOTER: VOTER, DMV: DMV,
    GOV_SERVICES: GOV_SERVICES, GOV_ACTIVITY: GOV_ACTIVITY, GOV_HUB_LINKS: GOV_HUB_LINKS,
    EMERGENCY_CONTACTS: EMERGENCY_CONTACTS, AMENITY_CATEGORIES: AMENITY_CATEGORIES,
    SAMPLE_AMENITIES: SAMPLE_AMENITIES, filterAmenities: filterAmenities, LIFESTYLE_PANELS: LIFESTYLE_PANELS,
    REPORT_360: REPORT_360, reportCompleteness: reportCompleteness };
});
