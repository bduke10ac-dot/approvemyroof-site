/* Orivaz Deal Analyzer + True Cost of Ownership — owned standalone logic.
   Wave D BUILD 5. Source: wave-d-fidelity/slice-08.md items 99,101-137
   (Deal Analyzer 114-125, Roofing module 123 + RoofDeal math 101-113,
    True Cost 126-137). Pure functions, no network/storage/DOM.
   ALL sample numbers are fictional ESTIMATES for illustration — not advice,
   not an appraisal, not a claim/approval prediction, never verified fact. */
(function (root) {
  'use strict';
  var num = function (v, d) { v = Number(v); return isFinite(v) ? v : (d || 0); };
  var clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, num(n, lo))); };
  var r2 = function (n) { return Math.round(num(n) * 100) / 100; };
  var pct = function (a, b) { return b ? r2(a / b * 100) : null; }; // null = n/a, never fake 0%

  var STRATEGIES = ['Buy and hold','BRRRR','Fix and flip','Rental','Wholesale',
    'Owner-occupied renovation','Current-property equity','Custom'];
  var SOURCES = ['Orivaz record','User entered','Public record','Contractor estimate',
    'Uploaded document','Calculated estimate','Verified install','Permit','Inspection',
    'Homeowner record','Warranty','Manufacturer guidance','Orivaz estimate',
    'User assumption','Unknown'];
  var RENOVATION_CATEGORIES = ['Roofing','Gutters','Siding','Windows','Doors','Foundation',
    'Structural','HVAC','Plumbing','Electrical','Water heater','Kitchen','Bathrooms',
    'Flooring','Drywall','Painting','Landscaping','Permits','GC overhead','Contingency','Other'];

  /* ---------------- finance primitives ---------------- */
  function monthlyPayment(principal, annualRatePct, termYears, interestOnlyMonths) {
    principal = Math.max(0, num(principal)); var r = num(annualRatePct) / 100 / 12;
    var n = Math.max(1, Math.round(num(termYears, 30) * 12));
    if (!principal) return 0;
    if (interestOnlyMonths > 0) return r2(principal * r); // IO period payment
    if (!r) return r2(principal / n);
    return r2(principal * r / (1 - Math.pow(1 + r, -n)));
  }
  function amortize(principal, annualRatePct, termYears, months) {
    var r = num(annualRatePct) / 100 / 12, bal = Math.max(0, num(principal));
    var pmt = monthlyPayment(bal, annualRatePct, termYears);
    for (var i = 0; i < Math.max(0, months | 0) && bal > 0; i++) bal = Math.max(0, bal * (1 + r) - pmt);
    return r2(bal);
  }

  /* ---------------- Deal Analyzer (items 116-122) ----------------
     input: {strategy, purchasePrice, earnest, closingCosts, inspection, appraisal,
       financingFees, immediateRepairs, otherAcquisition, currentValue, arv,
       renovationItems:[{category,amount,included,source,estimatedVsActual}],
       renovationContingencyPct, downPct|downPayment, ratePct, termYears, pointsPct,
       lenderFees, pmiMonthly, interestOnlyMonths, refiLtvPct, refiRatePct, refiTermYears,
       rent, otherIncome, vacancyPct, managementPct, taxesMonthly, insuranceMonthly,
       floodMonthly, hoaMonthly, utilitiesMonthly, maintenanceMonthly, capexMonthly,
       lawnMonthly, pestMonthly, otherMonthly,
       resalePrice, agentCommissionPct, sellerClosing, holdingMonths, staging,
       photography, buyerConcessions, otherSelling, wholesaleFee}              */
  function analyzeDeal(inp) {
    inp = inp || {}; var warnings = [];
    var price = Math.max(0, num(inp.purchasePrice)), arv = Math.max(0, num(inp.arv));
    var cur = Math.max(0, num(inp.currentValue, arv));
    if (price < 0 || arv < 0) warnings.push('Negative values were treated as 0.');
    var renoItems = (inp.renovationItems || []).filter(function (i) { return i && i.included !== false; });
    var renoBase = renoItems.reduce(function (s, i) { return s + Math.max(0, num(i.amount)); }, 0);
    var contingency = renoBase * clamp(inp.renovationContingencyPct, 0, 100) / 100;
    var renovation = renoBase + contingency;
    var acquisitionFees = ['earnest','closingCosts','inspection','appraisal','financingFees',
      'immediateRepairs','otherAcquisition'].reduce(function (s, k) { return s + Math.max(0, num(inp[k])); }, 0);
    // earnest is normally credited at closing; counted in cash-to-close, flagged, not double-added to basis
    var totalAcquisition = price + acquisitionFees - Math.max(0, num(inp.earnest));
    var totalInvestment = totalAcquisition + renovation;

    var down = inp.downPayment != null ? Math.max(0, num(inp.downPayment))
      : price * clamp(inp.downPct == null ? 20 : inp.downPct, 0, 100) / 100;
    down = Math.min(down, price);
    var loan = Math.max(0, price - down);
    var points = loan * clamp(inp.pointsPct, 0, 20) / 100;
    var cashRequired = down + acquisitionFees + renovation + points + Math.max(0, num(inp.lenderFees));
    var pmt = monthlyPayment(loan, inp.ratePct, inp.termYears, inp.interestOnlyMonths);
    var pmi = Math.max(0, num(inp.pmiMonthly));
    var debtService = pmt + pmi;

    var grossRent = Math.max(0, num(inp.rent)) + Math.max(0, num(inp.otherIncome));
    var vacancyLoss = grossRent * clamp(inp.vacancyPct, 0, 100) / 100;
    var effectiveIncome = grossRent - vacancyLoss;
    var mgmt = effectiveIncome * clamp(inp.managementPct, 0, 100) / 100;
    var opexParts = { management: r2(mgmt), vacancyLoss: r2(vacancyLoss),
      taxes: num(inp.taxesMonthly), insurance: num(inp.insuranceMonthly), flood: num(inp.floodMonthly),
      hoa: num(inp.hoaMonthly), utilities: num(inp.utilitiesMonthly),
      maintenanceReserve: num(inp.maintenanceMonthly), capexReserve: num(inp.capexMonthly),
      lawn: num(inp.lawnMonthly), pest: num(inp.pestMonthly), other: num(inp.otherMonthly) };
    // NOI convention: effective income minus operating expenses EXCLUDING debt service;
    // vacancy already in effective income, so opex excludes vacancyLoss line.
    var opex = Object.keys(opexParts).reduce(function (s, k) {
      return k === 'vacancyLoss' ? s : s + Math.max(0, opexParts[k]); }, 0);
    var noiMonthly = effectiveIncome - opex, noiAnnual = noiMonthly * 12;
    var cashFlowMonthly = noiMonthly - debtService;

    var refiAmount = arv * clamp(inp.refiLtvPct == null ? 75 : inp.refiLtvPct, 0, 100) / 100;
    var refiPmt = monthlyPayment(refiAmount, inp.refiRatePct == null ? inp.ratePct : inp.refiRatePct,
      inp.refiTermYears || inp.termYears);
    var cashLeftInDeal = cashRequired - Math.max(0, refiAmount - loan); // BRRRR: refi pays off first loan
    var postRefiCashFlow = noiMonthly - refiPmt - pmi;

    var holdingMonths = Math.max(0, num(inp.holdingMonths, 6));
    var monthlyHolding = pmt + num(inp.taxesMonthly) + num(inp.insuranceMonthly) +
      num(inp.utilitiesMonthly) + num(inp.lawnMonthly) + num(inp.hoaMonthly);
    var holdingCosts = monthlyHolding * holdingMonths;
    var resale = Math.max(0, num(inp.resalePrice, arv));
    var sellingCosts = resale * clamp(inp.agentCommissionPct, 0, 30) / 100 +
      Math.max(0, num(inp.sellerClosing)) + Math.max(0, num(inp.staging)) +
      Math.max(0, num(inp.photography)) + Math.max(0, num(inp.buyerConcessions)) +
      Math.max(0, num(inp.otherSelling));
    var flipProfit = resale - totalInvestment - holdingCosts - sellingCosts;
    var breakEvenResale = totalInvestment + holdingCosts + sellingCosts;
    // rent needed for $0 cash flow, solving vacancy+management drag on gross rent
    var drag = 1 - clamp(inp.vacancyPct, 0, 95) / 100;
    drag *= 1 - clamp(inp.managementPct, 0, 95) / 100;
    var fixedOpex = opex - mgmt;
    var breakEvenRent = drag > 0 ? r2((fixedOpex + debtService) / drag - Math.max(0, num(inp.otherIncome))) : null;

    if (!arv) warnings.push('ARV missing/unverified — equity, refi and flip figures are not meaningful yet.');
    if (!grossRent) warnings.push('Rent missing — cash flow, cap rate and DSCR are not meaningful yet.');
    if (!renoItems.length) warnings.push('No renovation items included — verify scope before trusting totals.');
    if (arv && renovation / arv > 0.35) warnings.push('Renovation exceeds 35% of ARV (assumption check).');

    return {
      strategy: inp.strategy || 'Custom', warnings: warnings,
      totalAcquisition: r2(totalAcquisition), renovationBase: r2(renoBase),
      renovationContingency: r2(contingency), renovation: r2(renovation),
      totalInvestment: r2(totalInvestment), downPayment: r2(down), loanAmount: r2(loan),
      points: r2(points), cashRequired: r2(cashRequired),
      monthlyPayment: pmt, debtServiceMonthly: r2(debtService),
      grossRent: r2(grossRent), effectiveIncome: r2(effectiveIncome),
      operatingExpensesMonthly: r2(opex), opexParts: opexParts,
      noiMonthly: r2(noiMonthly), noiAnnual: r2(noiAnnual),
      cashFlowMonthly: r2(cashFlowMonthly), cashFlowAnnual: r2(cashFlowMonthly * 12),
      capRatePct: pct(noiAnnual, totalInvestment),           // on all-in basis
      capRateOnArvPct: pct(noiAnnual, arv),
      cashOnCashPct: cashRequired > 0 ? pct(cashFlowMonthly * 12, cashRequired) : null,
      dscr: debtService > 0 ? r2(noiMonthly / debtService) : null,
      ltvPct: pct(loan, cur || price), ltvOnArvPct: pct(loan, arv),
      currentEquity: r2(cur - loan), afterRepairEquity: r2(arv - loan),
      refinanceAmount: r2(refiAmount), refinancePayment: refiPmt,
      cashLeftInDeal: r2(cashLeftInDeal), postRefiCashFlowMonthly: r2(postRefiCashFlow),
      postRefiDscr: refiPmt + pmi > 0 ? r2(noiMonthly / (refiPmt + pmi)) : null,
      holdingCosts: r2(holdingCosts), sellingCosts: r2(sellingCosts),
      flipProfit: r2(flipProfit),
      flipRoiPct: cashRequired > 0 ? pct(flipProfit, cashRequired) : null,
      flipMarginPct: pct(flipProfit, resale),
      breakEvenResale: r2(breakEvenResale), breakEvenRent: breakEvenRent,
      maxAllowableOffer70: arv ? r2(arv * 0.70 - renovation) : null, // 70% rule, labeled heuristic
      wholesaleSpread: r2(Math.max(0, num(inp.wholesaleFee))),
      renovationPctOfArv: pct(renovation, arv),
      onePercentRulePct: pct(grossRent, totalInvestment) // rent as % of all-in, heuristic only
    };
  }

  /* Transparent rating vs USER-set targets only (item 121) — never "good/bad" objectively. */
  var DEFAULT_TARGETS = { minCashFlow: 200, minCapRatePct: 6, minCashOnCashPct: 8, minDscr: 1.25,
    minFlipProfit: 20000, minFlipRoiPct: 15, maxRenovationPctArv: 35, maxCashLeft: 25000 };
  function rateDeal(result, targets, strategy) {
    var t = Object.assign({}, DEFAULT_TARGETS, targets || {}), reasons = [], score = 0, checks = 0;
    function check(ok, good, bad) { if (ok === null) { reasons.push({ ok: null, text: bad + ' (no data)' }); return; }
      checks++; if (ok) score++; reasons.push({ ok: !!ok, text: ok ? good : bad }); }
    var flip = /flip|wholesale/i.test(strategy || result.strategy || '');
    if (flip) {
      check(result.flipProfit >= t.minFlipProfit, 'Flip profit meets your $' + t.minFlipProfit + ' target',
        'Flip profit below your $' + t.minFlipProfit + ' target');
      check(result.flipRoiPct == null ? null : result.flipRoiPct >= t.minFlipRoiPct,
        'Flip ROI meets your ' + t.minFlipRoiPct + '% target', 'Flip ROI below your ' + t.minFlipRoiPct + '% target');
    } else {
      check(result.cashFlowMonthly >= t.minCashFlow, 'Cash flow meets your $' + t.minCashFlow + '/mo target',
        'Cash flow below your $' + t.minCashFlow + '/mo target');
      check(result.dscr == null ? null : result.dscr >= t.minDscr,
        'DSCR meets your ' + t.minDscr + ' target', 'DSCR below your ' + t.minDscr + ' target');
      check(result.cashOnCashPct == null ? null : result.cashOnCashPct >= t.minCashOnCashPct,
        'Cash-on-cash meets your ' + t.minCashOnCashPct + '% target', 'Cash-on-cash below your ' + t.minCashOnCashPct + '% target');
      check(result.capRatePct == null ? null : result.capRatePct >= t.minCapRatePct,
        'Cap rate meets your ' + t.minCapRatePct + '% target', 'Cap rate below your ' + t.minCapRatePct + '% target');
      if (/brrrr/i.test(strategy || result.strategy || ''))
        check(result.cashLeftInDeal <= t.maxCashLeft, 'Cash left after refi within your $' + t.maxCashLeft + ' limit',
          'Cash left after refi above your $' + t.maxCashLeft + ' limit');
    }
    check(result.renovationPctOfArv == null ? null : result.renovationPctOfArv <= t.maxRenovationPctArv,
      'Renovation within ' + t.maxRenovationPctArv + '% of ARV', 'Renovation above ' + t.maxRenovationPctArv + '% of ARV');
    var ratio = checks ? score / checks : 0;
    var rating = !checks ? 'Not enough data' : ratio >= 0.85 ? 'Strong (vs your targets)'
      : ratio >= 0.6 ? 'Promising (vs your targets)' : ratio >= 0.35 ? 'Marginal (vs your targets)'
      : 'High Risk (vs your targets)';
    return { rating: rating, score: score, checks: checks, reasons: reasons, targets: t,
      note: 'Rating compares math to targets YOU set. It is not a recommendation to buy or pass.' };
  }

  /* Scenarios + what-if (item 122) */
  function makeScenarios(base) {
    function scale(items, f) { return (items || []).map(function (i) {
      return Object.assign({}, i, { amount: Math.round(num(i.amount) * f) }); }); }
    return [
      { name: 'Conservative', input: Object.assign({}, base, { arv: num(base.arv) * 0.92,
          rent: num(base.rent) * 0.92, vacancyPct: num(base.vacancyPct, 5) + 4,
          ratePct: num(base.ratePct) + 0.75, renovationItems: scale(base.renovationItems, 1.15),
          holdingMonths: num(base.holdingMonths, 6) + 3 }) },
      { name: 'Expected', input: Object.assign({}, base) },
      { name: 'Optimistic', input: Object.assign({}, base, { arv: num(base.arv) * 1.05,
          rent: num(base.rent) * 1.05, vacancyPct: Math.max(0, num(base.vacancyPct, 5) - 2),
          ratePct: Math.max(0, num(base.ratePct) - 0.5), renovationItems: scale(base.renovationItems, 0.92),
          holdingMonths: Math.max(1, num(base.holdingMonths, 6) - 2) }) }
    ];
  }
  function compareScenarios(list, targets) {
    return (list || []).map(function (s) { var r = analyzeDeal(s.input);
      return { name: s.name, result: r, rating: rateDeal(r, targets, s.input.strategy).rating }; });
  }
  function whatIf(base, field, values) {
    return (values || []).map(function (v) { var inp = Object.assign({}, base); inp[field] = v;
      var r = analyzeDeal(inp);
      return { value: v, cashFlowMonthly: r.cashFlowMonthly, capRatePct: r.capRatePct,
        dscr: r.dscr, cashOnCashPct: r.cashOnCashPct, flipProfit: r.flipProfit,
        cashLeftInDeal: r.cashLeftInDeal }; });
  }

  /* ---------------- Roofing module (items 101-113,123) ---------------- */
  var SUPPLEMENT_ITEMS = ['Starter shingles','Ridge cap','Drip edge','Ice-and-water shield',
    'Valley lining','Step flashing','Headwall flashing','Chimney flashing','Pipe boots',
    'Ridge vent','Box vents','Detach/reset dish','Steep charge','High charge',
    'Multi-layer tear-off','Synthetic underlayment','Decking','Permit','Dumpster','Delivery',
    'Code upgrades','O&P','Sales tax','Gutters','Downspouts','Siding','Screens','Interior',
    'Landscaping protection','Other'];
  function roofingEstimate(inp) {
    inp = inp || {};
    var squares = Math.max(0, num(inp.squares)), waste = clamp(inp.wastePct, 0, 60);
    var adj = squares * (1 + waste / 100);
    var materialSq = Math.ceil(adj * 3) / 3; // round up to bundle (1/3 sq)
    var parts = {
      material: materialSq * Math.max(0, num(inp.materialPerSquare)),
      labor: adj * Math.max(0, num(inp.laborPerSquare)),
      tearOff: squares * Math.max(0, num(inp.tearOffPerSquare)) * Math.max(1, num(inp.layers, 1)),
      steepHigh: squares * Math.max(0, num(inp.steepHighPerSquare)),
      disposal: Math.max(0, num(inp.disposal)), permit: Math.max(0, num(inp.permit)),
      accessories: Math.max(0, num(inp.accessories)), decking: Math.max(0, num(inp.decking)),
      gutters: Math.max(0, num(inp.gutters)), other: Math.max(0, num(inp.other)) };
    var direct = Object.keys(parts).reduce(function (s, k) { return s + parts[k]; }, 0);
    var contingency = direct * clamp(inp.contingencyPct, 0, 50) / 100;
    var overhead = direct * clamp(inp.overheadPct, 0, 60) / 100;
    var total = direct + contingency + overhead;
    var contract = Math.max(0, num(inp.contractPrice));
    var commission = inp.commissionType === 'flat' ? Math.max(0, num(inp.commissionFlat))
      : inp.commissionType === 'profit' ? Math.max(0, contract - total) * clamp(inp.commissionPct, 0, 60) / 100
      : contract * clamp(inp.commissionPct, 0, 60) / 100;
    var grossProfit = contract ? contract - total - commission : null;
    var supp = (inp.supplements || []).filter(function (s) { return s && s.included; })
      .reduce(function (sum, s) { return sum + Math.max(0, num(s.quantity, 1)) * Math.max(0, num(s.unitPrice)); }, 0);
    var rcv = Math.max(0, num(inp.rcv)), acv = Math.max(0, num(inp.acv));
    var deductible = Math.max(0, num(inp.deductible)), prior = Math.max(0, num(inp.priorPayments));
    var recDep = Math.max(0, num(inp.recoverableDepreciation));
    var warnings = [];
    if (acv > rcv && rcv) warnings.push('ACV exceeds RCV — reconcile the estimate.');
    if (recDep > rcv && rcv) warnings.push('Recoverable depreciation exceeds RCV — reconcile.');
    if (contract && total > contract) warnings.push('Estimated costs exceed contract price.');
    var margin = contract && grossProfit != null ? pct(grossProfit, contract) : null;
    return { adjustedSquares: r2(adj), materialSquares: r2(materialSq),
      parts: Object.keys(parts).reduce(function (o, k) { o[k] = r2(parts[k]); return o; }, {}),
      directCost: r2(direct), contingency: r2(contingency), overhead: r2(overhead),
      totalCost: r2(total), costPerSquare: squares ? r2(total / squares) : null,
      contractPrice: contract, commission: r2(commission),
      grossProfit: grossProfit == null ? null : r2(grossProfit), marginPct: margin,
      profitPerSquare: squares && grossProfit != null ? r2(grossProfit / squares) : null,
      breakEvenPrice: r2(total + commission),
      rating: margin == null ? 'No contract price' : margin >= 30 ? 'Strong margin (≥30%)'
        : margin >= 20 ? 'Good margin (20–29.99%)' : margin >= 10 ? 'Low margin (10–19.99%)'
        : 'High-risk margin (<10%)',
      potentialSupplementTotal: r2(supp),
      supplementNote: 'Potential Supplement Opportunity only — inclusion never means an insurer will approve or pay it.',
      insurance: rcv || acv ? {
        initialPayment: r2(Math.max(0, acv - deductible - prior)),
        finalPayment: r2(recDep + supp),
        homeownerResponsibility: r2(deductible + Math.max(0, num(inp.upgrades)) +
          Math.max(0, num(inp.nonCovered)) + Math.max(0, num(inp.nonRecoverableDepreciation))),
        remainingProceeds: r2(Math.max(0, rcv + supp - prior)) } : null,
      saveAs: ['Proposed repair','Contractor estimate','Completed repair'],
      warnings: warnings };
  }

  /* ---------------- True Cost of Ownership (items 126-137) ----------------
     Catalog defaults are SAMPLE planning ranges, editable per component.
     life = [low,high] years, cost = sample replacement $, maint = sample $/yr. */
  var COMPONENT_CATALOG = [
    ['Roof',[18,30],16500,250],['Gutters',[15,25],2400,150],['Siding',[25,50],14000,300],
    ['Exterior paint',[7,12],6500,100],['Windows',[20,35],12000,150],['Exterior doors',[20,40],3500,75],
    ['Garage door',[15,30],2200,100],['Foundation',[50,100],15000,200],['Crawlspace',[20,40],6000,200],
    ['Basement waterproofing',[15,30],9000,150],['Drainage',[20,40],5000,150],['Driveway',[20,35],8000,100],
    ['Deck',[15,30],9000,250],['Porch',[20,40],6000,150],['Fence',[15,25],5500,150],
    ['Landscaping',[10,25],6000,800],['HVAC (system)',[12,20],11000,300],['Furnace',[15,25],5500,150],
    ['AC',[12,18],6500,150],['Heat pump',[12,18],9000,200],['Ductwork',[25,50],6000,100],
    ['Water heater',[8,14],1900,75],['Plumbing supply',[40,70],9000,150],['Drain lines',[30,60],7000,200],
    ['Sewer/septic',[25,50],11000,300],['Well',[20,40],7000,250],['Electrical panel',[25,45],2800,75],
    ['Wiring',[40,70],10000,100],['Kitchen appliances (set)',[10,18],6500,200],['Refrigerator',[10,16],2200,50],
    ['Range',[12,20],1600,50],['Dishwasher',[8,13],950,50],['Washer',[8,14],1100,50],
    ['Dryer',[10,16],1000,50],['Flooring',[12,30],11000,200],['Interior paint',[5,10],5500,0],
    ['Drywall',[30,60],7000,50],['Bathrooms (refresh)',[15,30],14000,250],['Kitchen (refresh)',[15,30],28000,250],
    ['Attic insulation',[20,40],3200,0],['Chimney',[25,50],6500,250],['Fireplace',[20,40],5500,200],
    ['Pool',[15,30],22000,1200],['Pool equipment',[8,15],4500,400],['Solar',[20,30],18000,200],
    ['Generator',[15,30],11000,300],['Other custom',[10,25],5000,100]
  ].map(function (c) { return { name: c[0], lifeLow: c[1][0], lifeHigh: c[1][1],
    sampleReplacementCost: c[2], sampleAnnualMaintenance: c[3] }; });

  var CONDITION_FACTOR = { New: 1.1, Excellent: 1.05, Good: 1, Fair: 0.8, Poor: 0.55, Failed: 0, Unknown: 0.9 };
  var CONFIDENCE_BY_SOURCE = { 'Verified install':'High', Permit:'High', Inspection:'High',
    Warranty:'High', 'Contractor estimate':'Medium', 'Homeowner record':'Medium',
    'Public record':'Medium', 'Manufacturer guidance':'Low', 'Orivaz estimate':'Low',
    'User assumption':'Low', Unknown:'Low' };

  /* c: {name, included, ageYears|installYear, lifeLow, lifeHigh, condition,
         replacementCost, repairCost, annualMaintenance, source, warrantyExpiryYear} */
  function componentAnalysis(c, opts) {
    opts = opts || {}; var nowYear = num(opts.nowYear, new Date().getFullYear());
    var cat = COMPONENT_CATALOG.filter(function (x) { return x.name === c.name; })[0] || {};
    var lifeLow = Math.max(1, num(c.lifeLow, cat.lifeLow || 10));
    var lifeHigh = Math.max(lifeLow, num(c.lifeHigh, cat.lifeHigh || 20));
    var age = c.ageYears != null ? Math.max(0, num(c.ageYears))
      : c.installYear ? Math.max(0, nowYear - num(c.installYear)) : null;
    var factor = CONDITION_FACTOR[c.condition] != null ? CONDITION_FACTOR[c.condition] : 0.9;
    var cost = Math.max(0, num(c.replacementCost, cat.sampleReplacementCost || 0));
    var maint = Math.max(0, num(c.annualMaintenance, cat.sampleAnnualMaintenance || 0));
    var source = c.source || 'Unknown';
    var confidence = age == null ? 'Low' : (CONFIDENCE_BY_SOURCE[source] || 'Low');
    var remLow, remHigh, remMid;
    if (c.condition === 'Failed') { remLow = remHigh = remMid = 0; }
    else if (age == null) { // unknown age: assume mid-life, wide range, low confidence — labeled
      remMid = (lifeLow + lifeHigh) / 4; remLow = 0; remHigh = (lifeLow + lifeHigh) / 2; }
    else {
      remLow = Math.max(0, (lifeLow - age) * factor);
      remHigh = Math.max(remLow, (lifeHigh - age) * factor);
      remMid = (remLow + remHigh) / 2;
    }
    // Probability of needing replacement within horizon: smooth ramp around remaining life.
    function probWithin(years) {
      if (remMid <= 0) return 1;
      var x = years / remMid; // 1.0 when horizon = expected remaining life
      return r2(clamp(1 / (1 + Math.exp(-3.2 * (x - 0.85))), 0.01, 0.99) * 100) / 100;
    }
    var bucket = remMid <= 1 ? 'Immediate 0–12 mo' : remMid <= 3 ? 'Near 1–3 yr'
      : remMid <= 7 ? 'Mid 4–7 yr' : remMid <= 15 ? 'Long 8–15 yr' : 'Extended 16–25 yr';
    var reserveMonthly = remMid <= 0 ? cost / 12 : cost / Math.max(12, remMid * 12);
    return { name: c.name, included: c.included !== false, ageYears: age,
      lifeRange: [lifeLow, lifeHigh], condition: c.condition || 'Unknown', source: source,
      confidence: confidence, remainingLifeYears: { low: r2(remLow), mid: r2(remMid), high: r2(remHigh) },
      bucket: bucket, replacementCost: cost, repairCost: Math.max(0, num(c.repairCost)),
      annualMaintenance: maint,
      probability1yr: probWithin(1), probability5yr: probWithin(5), probability10yr: probWithin(10),
      exposure5yr: r2(cost * probWithin(5)), exposure10yr: r2(cost * probWithin(10)),
      reserveMonthly: r2(reserveMonthly),
      underWarranty: c.warrantyExpiryYear ? num(c.warrantyExpiryYear) >= nowYear : null,
      costIsSample: c.replacementCost == null };
  }

  /* input: {components:[], sqft, mortgageMonthly, taxesMonthly, insuranceMonthly,
     hoaMonthly, utilitiesMonthly, downPayment, closingCosts, purchasePrice,
     constructionInflationPct, maintenanceInflationPct, scenario:'Conservative'|'Expected'|'High Exposure'} */
  function trueCost(inp) {
    inp = inp || {};
    var mult = inp.scenario === 'Conservative' ? 0.85 : inp.scenario === 'High Exposure' ? 1.3 : 1;
    var comps = (inp.components || []).filter(function (c) { return c && c.included !== false; })
      .map(function (c) { return componentAnalysis(c, inp); });
    var immediate = comps.filter(function (c) { return c.remainingLifeYears.mid <= 1; })
      .reduce(function (s, c) { return s + (c.repairCost || c.replacementCost); }, 0) * mult;
    var annualMaint = comps.reduce(function (s, c) { return s + c.annualMaintenance; }, 0) * mult;
    var capexReserveMonthly = comps.reduce(function (s, c) { return s + c.reserveMonthly; }, 0) * mult;
    var routineReserveMonthly = annualMaint / 12;
    var bills = { mortgagePI: num(inp.mortgageMonthly), taxes: num(inp.taxesMonthly),
      insurance: num(inp.insuranceMonthly), hoa: num(inp.hoaMonthly), utilities: num(inp.utilitiesMonthly) };
    var billsMonthly = Object.keys(bills).reduce(function (s, k) { return s + Math.max(0, bills[k]); }, 0);
    var reservesMonthly = routineReserveMonthly + capexReserveMonthly;
    var trueMonthly = billsMonthly + reservesMonthly;
    var exposure = function (k) { return r2(comps.reduce(function (s, c) { return s + c[k]; }, 0) * mult); };

    function horizon(years) {
      var ci = num(inp.constructionInflationPct, 3) / 100, mi = num(inp.maintenanceInflationPct, 2.5) / 100;
      var total = Math.max(0, num(inp.downPayment)) + Math.max(0, num(inp.closingCosts));
      for (var y = 1; y <= years; y++) {
        total += billsMonthly * 12; // mortgage/tax/ins held flat unless user models increases in inputs
        total += annualMaint * Math.pow(1 + mi, y - 1);
        comps.forEach(function (c) { // expected replacement lands at remaining-life year, inflated
          if (Math.ceil(Math.max(0.1, c.remainingLifeYears.mid)) === y)
            total += c.replacementCost * mult * Math.pow(1 + ci, y - 1);
          if (c.remainingLifeYears.mid > 0 && y > c.remainingLifeYears.mid &&
              Math.ceil(y - c.remainingLifeYears.mid) % Math.max(1, Math.round((c.lifeRange[0] + c.lifeRange[1]) / 2)) === 0 &&
              Math.abs((y - c.remainingLifeYears.mid) % Math.max(1, Math.round((c.lifeRange[0] + c.lifeRange[1]) / 2))) < 1)
            total += 0; // second-cycle replacements beyond first are excluded; reserves cover planning
        });
      }
      return r2(total);
    }
    var warnings = [];
    var byName = {}; comps.forEach(function (c) { byName[c.name] = c; });
    ['Roof','HVAC (system)','Water heater'].forEach(function (n) {
      if (byName[n] && byName[n].remainingLifeYears.mid <= 2)
        warnings.push(n + ' is near end of estimated life (' + byName[n].remainingLifeYears.mid + ' yr mid estimate).'); });
    var majorsSoon = comps.filter(function (c) { return c.replacementCost >= 5000 && c.remainingLifeYears.mid <= 5; });
    if (majorsSoon.length >= 3) warnings.push(majorsSoon.length + ' major systems ($5k+) cluster within ~5 years: ' +
      majorsSoon.map(function (c) { return c.name; }).join(', ') + '.');
    if (byName['Foundation'] && /Poor|Failed/.test(byName['Foundation'].condition))
      warnings.push('Foundation condition marked ' + byName['Foundation'].condition + ' — get a specialist estimate.');
    var unknownAge = comps.filter(function (c) { return c.ageYears == null; }).length;
    if (unknownAge) warnings.push(unknownAge + ' component(s) have unknown age — forecasts assume mid-life and confidence is Low.');
    if (billsMonthly && trueMonthly > billsMonthly * 1.35)
      warnings.push('True monthly cost is >35% above the advertised/billed payment — reserves are the difference.');
    if (immediate > 10000) warnings.push('Immediate (0–12 mo) repairs estimated over $10,000.');

    // Transparent health score: condition + remaining life + data confidence. Not safety/insurability.
    var condScore = { New: 100, Excellent: 95, Good: 85, Fair: 65, Poor: 35, Failed: 5, Unknown: 60 };
    var health = null, healthFactors = [];
    if (comps.length) {
      var wSum = 0, acc = 0;
      comps.forEach(function (c) { var w = Math.max(1, Math.sqrt(c.replacementCost) / 10);
        var lifeFrac = clamp(c.remainingLifeYears.mid / Math.max(1, (c.lifeRange[0] + c.lifeRange[1]) / 2), 0, 1);
        acc += w * (0.55 * condScore[c.condition] + 45 * lifeFrac); wSum += w; });
      health = Math.round(acc / wSum);
      healthFactors = comps.slice().sort(function (a, b) { return a.remainingLifeYears.mid - b.remainingLifeYears.mid; })
        .slice(0, 5).map(function (c) { return c.name + ': ' + c.condition + ', ~' +
          c.remainingLifeYears.mid + ' yr left (' + c.confidence + ' confidence)'; });
    }
    var buckets = {};
    comps.forEach(function (c) { (buckets[c.bucket] = buckets[c.bucket] || []).push(c.name); });
    return { scenario: inp.scenario || 'Expected', components: comps, buckets: buckets,
      immediateRepairs: r2(immediate), annualMaintenance: r2(annualMaint),
      routineReserveMonthly: r2(routineReserveMonthly),
      capitalReserveMonthly: r2(capexReserveMonthly), reservesMonthly: r2(reservesMonthly),
      bills: bills, billsMonthly: r2(billsMonthly), trueMonthly: r2(trueMonthly),
      trueAnnual: r2(trueMonthly * 12),
      trueMonthlyPerSqft: inp.sqft ? r2(trueMonthly / num(inp.sqft)) : null,
      exposure1yr: r2(comps.reduce(function (s, c) { return s + c.replacementCost * c.probability1yr; }, 0) * mult),
      exposure5yr: exposure('exposure5yr'), exposure10yr: exposure('exposure10yr'),
      cost1yr: horizon(1), cost5yr: horizon(5), cost10yr: horizon(10), cost20yr: horizon(20),
      healthScore: health, healthFactors: healthFactors,
      healthNote: 'Health Score summarizes condition/remaining-life inputs only. It never means safe/unsafe, insurable, defective, or guaranteed.',
      warnings: warnings,
      note: 'Estimates from ages, condition and sample/user costs. Ranges, not quotes. Verify with inspections and contractor estimates.' };
  }
  function trueCostScenarios(inp) {
    return ['Conservative','Expected','High Exposure'].map(function (s) {
      return { name: s, result: trueCost(Object.assign({}, inp, { scenario: s })) }; });
  }

  /* Home comparison (item 134) */
  function compareHomes(a, b) {
    var ta = trueCost(a.trueCost), tb = trueCost(b.trueCost);
    var rows = [
      ['Purchase price', a.purchasePrice, b.purchasePrice], ['Billed monthly (P&I/tax/ins/HOA/util)', ta.billsMonthly, tb.billsMonthly],
      ['True monthly (incl. reserves)', ta.trueMonthly, tb.trueMonthly],
      ['Immediate repairs (est.)', ta.immediateRepairs, tb.immediateRepairs],
      ['5-yr cost (est.)', ta.cost5yr, tb.cost5yr], ['10-yr cost (est.)', ta.cost10yr, tb.cost10yr],
      ['20-yr cost (est.)', ta.cost20yr, tb.cost20yr],
      ['Capital reserve /mo', ta.capitalReserveMonthly, tb.capitalReserveMonthly],
      ['Health Score', ta.healthScore, tb.healthScore],
      ['True $/sqft/mo', ta.trueMonthlyPerSqft, tb.trueMonthlyPerSqft]
    ].map(function (r) { return { label: r[0], a: r[1], b: r[2],
      diff: (r[1] == null || r[2] == null) ? null : r2(r[2] - r[1]) }; });
    var drivers = [];
    var cheap = ta.trueMonthly <= tb.trueMonthly ? a.name : b.name;
    drivers.push(cheap + ' has the lower estimated true monthly cost; check which components drive it below.');
    [ [a, ta], [b, tb] ].forEach(function (pair) {
      var top = pair[1].components.slice().sort(function (x, y) { return y.reserveMonthly - x.reserveMonthly; }).slice(0, 3);
      drivers.push(pair[0].name + ' top reserve drivers: ' + top.map(function (c) {
        return c.name + ' $' + c.reserveMonthly + '/mo (~' + c.remainingLifeYears.mid + ' yr left)'; }).join('; ') + '.');
    });
    return { a: { name: a.name, trueCost: ta }, b: { name: b.name, trueCost: tb }, rows: rows, drivers: drivers };
  }

  /* ---------------- labeled fictional samples ---------------- */
  var SAMPLE_DEAL = { strategy: 'BRRRR', purchasePrice: 142500, closingCosts: 4200, inspection: 450,
    appraisal: 500, financingFees: 1800, currentValue: 175000, arv: 295000, resalePrice: 295000,
    renovationItems: [
      { category: 'Roofing', amount: 12500, included: true, source: 'Contractor estimate', estimatedVsActual: 'estimated' },
      { category: 'Kitchen', amount: 9000, included: true, source: 'User entered', estimatedVsActual: 'estimated' },
      { category: 'Bathrooms', amount: 5500, included: true, source: 'User entered', estimatedVsActual: 'estimated' },
      { category: 'Painting', amount: 3500, included: true, source: 'User entered', estimatedVsActual: 'estimated' },
      { category: 'Flooring', amount: 2000, included: true, source: 'User entered', estimatedVsActual: 'estimated' }],
    renovationContingencyPct: 0, downPct: 20, ratePct: 7.5, termYears: 30, pointsPct: 1,
    refiLtvPct: 75, refiRatePct: 7.25, refiTermYears: 30,
    rent: 2700, vacancyPct: 5, managementPct: 8, taxesMonthly: 260, insuranceMonthly: 150,
    hoaMonthly: 0, utilitiesMonthly: 0, maintenanceMonthly: 135, capexMonthly: 135,
    lawnMonthly: 60, pestMonthly: 40, agentCommissionPct: 5.5, sellerClosing: 3500,
    holdingMonths: 6, staging: 1200 };
  function sampleComponents() {
    var ages = { Roof: 14, Gutters: 14, Siding: 15, 'Exterior paint': 6, Windows: 15,
      'Exterior doors': 15, Foundation: 22, Drainage: 15, Landscaping: 10,
      'HVAC (system)': 11, Ductwork: 22, 'Water heater': 9, 'Plumbing supply': 22,
      'Drain lines': 22, 'Sewer/septic': 22, 'Electrical panel': 22, Washer: 6, Dryer: 6,
      'Bathrooms (refresh)': 6, 'Kitchen (refresh)': 6, 'Attic insulation': 10, Chimney: 22,
      'Kitchen appliances (set)': 7, Flooring: 8,
      'Interior paint': 4, Driveway: 15, Deck: 12, Fence: 9, 'Garage door': 14 };
    // Sample home includes a realistic subset (avoids double-counting HVAC+Furnace+AC etc.);
    // full ~45 catalog stays available to toggle on.
    var present = ['Roof','Gutters','Siding','Exterior paint','Windows','Exterior doors',
      'Garage door','Foundation','Drainage','Driveway','Deck','Fence','Landscaping',
      'HVAC (system)','Ductwork','Water heater','Plumbing supply','Drain lines','Sewer/septic',
      'Electrical panel','Kitchen appliances (set)','Washer','Dryer','Flooring','Interior paint',
      'Bathrooms (refresh)','Kitchen (refresh)','Attic insulation','Chimney'];
    return COMPONENT_CATALOG.map(function (c) {
      var known = ages[c.name] != null;
      return { name: c.name, included: present.indexOf(c.name) >= 0,
        ageYears: known ? ages[c.name] : null,
        condition: known && ages[c.name] > c.lifeLow * 0.8 ? 'Fair' : known ? 'Good' : 'Unknown',
        source: known ? 'Inspection' : 'Unknown' }; });
  }
  var SAMPLE_TRUECOST = { sqft: 1850, purchasePrice: 350000, downPayment: 70000, closingCosts: 9000,
    mortgageMonthly: 1774, taxesMonthly: 310, insuranceMonthly: 165, hoaMonthly: 45,
    utilitiesMonthly: 210, constructionInflationPct: 3, maintenanceInflationPct: 2.5,
    components: null }; // filled below to avoid forward ref issues in some engines
  SAMPLE_TRUECOST.components = sampleComponents();

  var api = { STRATEGIES: STRATEGIES, SOURCES: SOURCES, RENOVATION_CATEGORIES: RENOVATION_CATEGORIES,
    SUPPLEMENT_ITEMS: SUPPLEMENT_ITEMS, COMPONENT_CATALOG: COMPONENT_CATALOG,
    DEFAULT_TARGETS: DEFAULT_TARGETS, monthlyPayment: monthlyPayment, amortize: amortize,
    analyzeDeal: analyzeDeal, rateDeal: rateDeal, makeScenarios: makeScenarios,
    compareScenarios: compareScenarios, whatIf: whatIf, roofingEstimate: roofingEstimate,
    componentAnalysis: componentAnalysis, trueCost: trueCost, trueCostScenarios: trueCostScenarios,
    compareHomes: compareHomes, SAMPLE_DEAL: SAMPLE_DEAL, SAMPLE_TRUECOST: SAMPLE_TRUECOST,
    sampleComponents: sampleComponents,
    DISCLAIMER: 'Orivaz Deal Analyzer + True Cost: planning estimates only, based on inputs you enter and labeled sample defaults. Not financial, investment, legal, tax, insurance or appraisal advice. Verify values, rents, costs, ages and condition with inspections, contractor estimates and qualified professionals before deciding.' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OrivazDeal = api;
})(typeof window !== 'undefined' ? window : globalThis);
