/* Orivaz Wave D BUILD 6 — Property Intelligence: weather risk / Roof Stress
   Index, regional + seasonal maintenance, boundary & land checklist,
   mine/subsidence honesty screen, solar owned/leased/PPA.
   Pure logic: no DOM, no network, no sends, no storage.
   Browser: window.OrivazIntel. Node: module.exports.

   HONESTY RULES (from wave-d-fidelity slice-02 #122, slice-10 #20):
   - Every number is labeled sample / user-entered / public-source /
     derived-estimate. Nothing here is live data; no source is called.
   - Unknown inputs are excluded and named, never silently invented.
   - Mine screen NEVER infers underground coverage from a point marker,
     and "no records found" never means "no mines exist".
   - Boundary/GIS output is informational only, never a licensed survey.
   - Scores do not replace inspection, engineering, or insurance advice. */
(function (root) {
  "use strict";

  var SAMPLE_BANNER = "SAMPLE DATA — fictional home, invented events. Not live data, not a real property.";
  var SCORE_DISCLAIMER = "Estimate from the inputs shown. Not an inspection, engineering assessment, or insurance advice.";
  var BOUNDARY_DISCLAIMER = "County GIS parcel lines are approximate and drawn for tax purposes. This checklist is informational only — it is not a licensed survey and does not establish legal boundaries, easement locations, or flood status. Confirm with a licensed surveyor, the recorded plat/deed, and FEMA's official flood maps before building, fencing, buying, or insuring.";
  var MINE_DISCLAIMER = "Mine records are incomplete, especially for historic workings. A point marker shows a recorded location, not the extent of underground workings — coverage under a home is never inferred from a point. \"No mine records found in the searched datasets\" does not mean no mines exist. This is not a geological or engineering assessment; state mine-map offices and a licensed geologist/engineer are the authority.";

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function isNum(n) { return typeof n === "number" && isFinite(n); }
  function round1(n) { return Math.round(n * 10) / 10; }

  /* ---------- provenance ---------- */
  var PROVENANCE = {
    "sample": "Sample data (fictional)",
    "user-entered": "Entered by you — not verified",
    "public-source": "Public source — check the cited record",
    "derived-estimate": "Orivaz estimate from the inputs shown"
  };
  function provenanceLabel(kind) {
    return PROVENANCE[kind] || "Source unknown — treat as unverified";
  }

  /* ---------- weather risk (slice-02 #102-122) ---------- */
  var PERILS = ["hail", "wind", "tornado", "flood", "winter", "heat", "lightning", "wildfire"];
  // severity is a 0-5 user/source scale (e.g. hail size class, EF class mapped).
  function validateEvent(e) {
    if (!e || typeof e !== "object") return "not an object";
    if (PERILS.indexOf(e.type) < 0) return "unknown peril: " + e.type;
    if (!isNum(e.year) || e.year < 1900 || e.year > 2100) return "bad year";
    if (!isNum(e.severity) || e.severity < 0 || e.severity > 5) return "severity must be 0-5";
    if (e.distanceMi != null && (!isNum(e.distanceMi) || e.distanceMi < 0)) return "bad distanceMi";
    return null;
  }
  function radiusBucket(mi) {
    if (!isNum(mi)) return "distance unknown";
    if (mi <= 1) return "within 1 mi";
    if (mi <= 3) return "1-3 mi";
    if (mi <= 5) return "3-5 mi";
    if (mi <= 10) return "5-10 mi";
    if (mi <= 25) return "10-25 mi";
    return "over 25 mi";
  }
  // Closer + more severe counts more. Derived estimate, formula shown to user.
  function eventWeight(e) {
    var d = isNum(e.distanceMi) ? e.distanceMi : 10; // unknown distance: mid weight, flagged
    var prox = d <= 1 ? 1 : d <= 3 ? 0.8 : d <= 5 ? 0.6 : d <= 10 ? 0.4 : d <= 25 ? 0.2 : 0.05;
    return (e.severity / 5) * prox;
  }
  function weatherRisk(events, opts) {
    opts = opts || {};
    var valid = [], rejected = [];
    (events || []).forEach(function (e) {
      var err = validateEvent(e);
      if (err) rejected.push({ event: e, reason: err }); else valid.push(e);
    });
    var perPeril = {};
    PERILS.forEach(function (p) {
      var list = valid.filter(function (e) { return e.type === p; });
      var w = list.reduce(function (s, e) { return s + eventWeight(e); }, 0);
      perPeril[p] = {
        count: list.length,
        // 0-100 exposure: saturating curve so one event != max, many severe near events -> high
        score: Math.round(100 * (1 - Math.exp(-w / 1.6))),
        maxSeverity: list.length ? Math.max.apply(null, list.map(function (e) { return e.severity; })) : null,
        nearestMi: list.some(function (e) { return isNum(e.distanceMi); })
          ? Math.min.apply(null, list.filter(function (e) { return isNum(e.distanceMi); }).map(function (e) { return e.distanceMi; }))
          : null,
        unknownDistance: list.filter(function (e) { return !isNum(e.distanceMi); }).length
      };
    });
    var timeline = valid.slice().sort(function (a, b) { return a.year - b.year; })
      .map(function (e) {
        return { year: e.year, type: e.type, severity: e.severity,
                 distanceMi: isNum(e.distanceMi) ? e.distanceMi : null,
                 bucket: radiusBucket(e.distanceMi),
                 note: e.note || "", source: e.source || null,
                 provenance: e.provenance || "user-entered" };
      });
    var years = valid.map(function (e) { return e.year; });
    var span = years.length ? Math.max.apply(null, years) - Math.min.apply(null, years) + 1 : 0;
    return {
      provenance: opts.provenance || "user-entered",
      disclaimer: SCORE_DISCLAIMER,
      formula: "Per-peril score = 100 x (1 - e^-(weighted events / 1.6)); weight = severity/5 x proximity (<=1mi 1.0, 3mi 0.8, 5mi 0.6, 10mi 0.4, 25mi 0.2). Unknown distance weighted as 10 mi and flagged.",
      eventCount: valid.length,
      rejected: rejected,
      yearsCovered: span,
      eventsPerYear: span ? round1(valid.length / span) : null,
      perPeril: perPeril,
      timeline: timeline,
      uncitedEvents: valid.filter(function (e) { return !e.source; }).length,
      honesty: valid.length === 0
        ? "No events supplied. That means no data here — not that this home has no weather history. Wire NOAA Storm Events / NWS / FEMA records before showing this to a homeowner."
        : null
    };
  }

  /* ---------- Roof Stress Index (slice-02 #106) ---------- */
  // 0 = low stress, 100 = most stressed. Unknown factor -> excluded + named.
  var ROOF_LIFE = { "asphalt-3tab": 20, "asphalt-architectural": 28, "metal": 45,
                    "tile": 50, "slate": 75, "wood-shake": 25, "flat-membrane": 22 };
  function roofStressIndex(input) {
    input = input || {};
    var factors = [], missing = [];
    function add(id, label, value, maxPts, detail) {
      if (value == null) { missing.push(id); return; }
      factors.push({ id: id, label: label, points: round1(clamp(value, 0, maxPts)), maxPoints: maxPts, detail: detail });
    }
    var life = ROOF_LIFE[input.roofType] || null;
    if (isNum(input.roofAgeYears) && life) {
      add("age", "Roof age vs typical life", 30 * clamp(input.roofAgeYears / life, 0, 1.15), 30,
          input.roofAgeYears + " yrs on " + input.roofType + " (typical ~" + life + " yrs, estimate)");
    } else add("age", "Roof age vs typical life", null, 30);
    add("hail", "Hail exposure", isNum(input.hailScore) ? 18 * input.hailScore / 100 : null, 18,
        isNum(input.hailScore) ? "hail score " + input.hailScore + "/100" : "");
    add("wind", "Wind exposure", isNum(input.windScore) ? 14 * input.windScore / 100 : null, 14,
        isNum(input.windScore) ? "wind score " + input.windScore + "/100" : "");
    add("uv-heat", "UV / heat load", isNum(input.uvIndex) ? 10 * clamp(input.uvIndex / 11, 0, 1) : null, 10,
        isNum(input.uvIndex) ? "typical peak UV " + input.uvIndex : "");
    add("freeze-thaw", "Freeze-thaw + ice", isNum(input.freezeThawDaysPerYear)
        ? 8 * clamp(input.freezeThawDaysPerYear / 60, 0, 1) : null, 8,
        isNum(input.freezeThawDaysPerYear) ? input.freezeThawDaysPerYear + " freeze-thaw days/yr" : "");
    add("trees", "Tree cover / debris / shade", isNum(input.treeCoverPct) ? 8 * clamp(input.treeCoverPct / 100, 0, 1) : null, 8,
        isNum(input.treeCoverPct) ? input.treeCoverPct + "% canopy over roof" : "");
    add("slope", "Low slope (slow drainage)", isNum(input.slopeRisePer12)
        ? (input.slopeRisePer12 < 3 ? 6 : input.slopeRisePer12 < 5 ? 3 : 0) : null, 6,
        isNum(input.slopeRisePer12) ? input.slopeRisePer12 + "/12 pitch" : "");
    add("history", "Past repairs / claims", (isNum(input.repairs) || isNum(input.claims))
        ? clamp((input.repairs || 0) * 2 + (input.claims || 0) * 3, 0, 6) : null, 6,
        (input.repairs || 0) + " repairs, " + (input.claims || 0) + " claims (as entered)");
    var maxPossible = factors.reduce(function (s, f) { return s + f.maxPoints; }, 0);
    var pts = factors.reduce(function (s, f) { return s + f.points; }, 0);
    var index = maxPossible ? Math.round(100 * pts / maxPossible) : null;
    var band = index == null ? "unknown" : index < 25 ? "low" : index < 50 ? "moderate" : index < 75 ? "high" : "severe";
    var remaining = null;
    if (life && isNum(input.roofAgeYears) && index != null) {
      var base = Math.max(0, life - input.roofAgeYears);
      var adj = base * (1 - 0.35 * index / 100); // stress shortens, never extends past typical
      remaining = { lowYears: Math.max(0, Math.floor(adj * 0.7)), highYears: Math.ceil(adj * 1.15),
                    note: "Rough planning range only — a roofer's hands-on inspection decides. Stress can shorten typical life; nothing here extends it." };
    }
    var recs = [];
    if (index != null && index >= 50) recs.push("Book a hands-on roof inspection; photograph every slope, flashing, and the attic underside.");
    if (isNum(input.hailScore) && input.hailScore >= 50) recs.push("After any hailstorm, document from the ground first; ask your insurer about impact-resistant shingle discounts before replacing.");
    if (isNum(input.treeCoverPct) && input.treeCoverPct >= 40) recs.push("Trim limbs over the roof and clear debris valleys — shade + debris hold moisture against shingles.");
    if (isNum(input.slopeRisePer12) && input.slopeRisePer12 < 3) recs.push("Low slope: confirm the roofing material is rated for it and check for ponding after rain.");
    if (missing.length) recs.push("Fill in the missing inputs (" + missing.join(", ") + ") to raise confidence — they were excluded, not guessed.");
    return {
      provenance: "derived-estimate", disclaimer: SCORE_DISCLAIMER,
      index: index, band: band,
      stars: index == null ? null : clamp(Math.round((100 - index) / 20), 1, 5), // 5 = least stressed
      confidence: maxPossible >= 85 ? "higher" : maxPossible >= 55 ? "medium" : "low",
      factors: factors, missingInputs: missing, remainingLife: remaining, recommendations: recs
    };
  }

  /* ---------- regional + seasonal maintenance (slice-03 §7, slice-02 #123-140) ---------- */
  var SEASONAL = {
    spring: ["Inspect roof + gutters after winter; clear downspouts", "Service HVAC before cooling season; change filter",
             "Check grading/drainage away from foundation", "Test sump pump (if any)", "Open irrigation; check for freeze cracks"],
    summer: ["Trim trees off roof and siding", "Check attic ventilation + bath fan exhaust", "Pest/termite visual check (mud tubes, frass)",
             "Seal deck/paint touch-ups in dry weather", "Clean dryer vent run"],
    fall:   ["Clean gutters after leaf drop", "Service furnace/boiler; new filter", "Winterize irrigation + hose bibs",
             "Caulk windows/doors; check weatherstripping", "Chimney sweep/inspection if wood-burning"],
    winter: ["Know main water shutoff; insulate exposed pipes", "Test smoke + CO detectors; check extinguisher dates",
             "Watch attic for frost/condensation and ice-dam leaks", "Keep emergency kit + documents reachable"]
  };
  var REGIONS = {
    "southern":        { label: "Southern (humid)", tasks: ["HVAC service pre-summer; clear condensate drain", "Termite inspection annually", "Crawlspace humidity check; vapor barrier intact", "Attic ventilation — heat cooks shingles from below", "Mold check in baths/attic after humid spells"] },
    "northern":        { label: "Northern (cold/snow)", tasks: ["Furnace/boiler service before heating season", "Ice-dam prevention: attic insulation + air sealing", "Snow-load watch on low-slope roofs", "Freeze protection for pipes in exterior walls", "Chimney + flue inspection"] },
    "western-wildfire":{ label: "Western / wildfire", tasks: ["Defensible space: clear brush near home per local code", "Ember-resistant vents; clear roof/gutter litter", "Irrigation efficiency + drought watering rules", "Solar panel cleaning (dust/soot) per manufacturer", "Evacuation kit + documents ready in fire season"] },
    "coastal":         { label: "Coastal", tasks: ["Salt-corrosion check: fasteners, flashing, HVAC coils", "Storm shutters / impact openings serviced", "Flood insurance review even outside mandatory zones", "Wind-mitigation features documented (straps, clips, roof shape)", "Sealant + paint upkeep against driven rain"] },
    "tornado-hail":    { label: "Tornado / hail belt", tasks: ["Roof/siding/window seals inspected yearly", "Safe room or shelter plan + kit", "Storm documents photographed and backed up", "Impact-resistant roofing considered at replacement", "After-storm ground-level photo routine"] },
    "desert":          { label: "Desert / Southwest", tasks: ["UV roof check: sealant, coatings, cracked tiles", "HVAC efficiency in extreme heat; shade condensers", "Stucco crack + caulk maintenance", "Water conservation: irrigation leaks, xeriscape upkeep", "Solar production vs bill check; panel soiling"] },
    "southeast":       { label: "Southeast (hurricane/termite)", tasks: ["Hurricane straps/roof-to-wall connections documented", "Termite + carpenter-ant inspection", "Crawlspace encapsulation/vapor barrier check", "Humidity/mold control; dehumidifier drain", "Flood + wind deductible review with agent"] },
    "midwest":         { label: "Midwest", tasks: ["Basement water: sump + battery backup test", "Expansive-soil foundation crack monitoring", "Hail-rated roofing at replacement", "Storm-drainage + grading after heavy rain", "Tornado shelter plan"] },
    "west-coast":      { label: "West Coast (seismic/fire)", tasks: ["Earthquake retrofit: foundation anchoring, cripple-wall bracing", "Wildfire defensible space + ember vents", "Retaining-wall + slope drainage check", "Seismic insurance education (not advice)", "Water-heater strapping"] }
  };
  function regionalMaintenance(regionId, season) {
    var region = REGIONS[regionId] || null;
    var seasons = season && SEASONAL[season] ? [season] : Object.keys(SEASONAL);
    var seen = {}, plan = [];
    seasons.forEach(function (s) {
      SEASONAL[s].forEach(function (t) {
        if (!seen[t]) { seen[t] = 1; plan.push({ task: t, when: s, source: "seasonal calendar" }); }
      });
    });
    if (region) region.tasks.forEach(function (t) {
      if (!seen[t]) { seen[t] = 1; plan.push({ task: t, when: "regional — yearly or as noted", source: region.label }); }
    });
    return {
      region: region ? region.label : null,
      regionKnown: !!region,
      honesty: region ? null : "Region not recognized — showing the generic seasonal calendar only. Pick a region; do not guess a home's climate from a sample.",
      plan: plan,
      disclaimer: "General maintenance education, not a substitute for manufacturer instructions, local code, or a licensed pro."
    };
  }

  /* ---------- boundary & land checklist (slice-03 §6) ---------- */
  var BOUNDARY_ITEMS = [
    { id: "parcel-gis", title: "County GIS parcel record", source: "County GIS / tax assessor portal",
      get: "Parcel ID, lot dimensions, acreage, zoning, tax classification. Workflow: address -> GIS -> parcel # -> boundary view -> save a dated copy.",
      caution: "GIS lines are approximate (tax mapping), not survey-grade." },
    { id: "assessor", title: "Assessor record", source: "County assessor",
      get: "Legal description, subdivision/lot, land + improvement values, assessment history.",
      caution: "Assessor data can lag sales and permits." },
    { id: "deed", title: "Recorded deed + restrictions", source: "Register of Deeds",
      get: "Warranty/quitclaim deed, covenants, HOA docs, restrictions linked to the parcel.",
      caution: "Only the recorded documents control — summaries do not." },
    { id: "plat", title: "Recorded plat map", source: "Register of Deeds / planning office",
      get: "Lot corners/dimensions, utility + drainage easements, setbacks, common areas, street dedications. Keep the original plat file.",
      caution: "Plat shows the subdivision as recorded; later easements may be separate documents." },
    { id: "survey", title: "Licensed survey", source: "Licensed surveyor (boundary / ALTA / mortgage / elevation certificate)",
      get: "Survey PDF/image, date, survey company, surveyor license. Version history if resurveyed.",
      caution: "The only item on this list that establishes legal boundaries on the ground." },
    { id: "easements", title: "Easement inventory", source: "Deed + plat + utility records",
      get: "Each easement: type (sewer/water/drainage/electric/gas/fiber/access/conservation), width, recorded reference, restrictions.",
      caution: "Never build or plant over an easement without the holder's written OK; locations from GIS are approximate." },
    { id: "fema", title: "FEMA flood layers", source: "FEMA Flood Map Service Center (official)",
      get: "Flood zone, floodway, base flood elevation, map panel + effective date; elevation certificate if one exists.",
      caution: "Zones change with new studies; lenders/insurers use the official map, not screenshots. Outside a mandatory zone is not 'no flood risk'." },
    { id: "zoning", title: "Zoning + setbacks + permits", source: "Planning & zoning / building department",
      get: "Current zoning, overlays (historic/floodplain), variances, setback rules, permit + inspection history on the parcel.",
      caution: "Rules at time of work vs today can differ; the AHJ (local authority) decides." },
    { id: "topography", title: "Topography + drainage", source: "County GIS contours / USGS / survey",
      get: "Elevation, slope, drainage direction, high/low points, retaining walls.",
      caution: "Contour data resolution varies; grading decisions need a survey." },
    { id: "encroachment", title: "Encroachment walk", source: "Owner walk + survey comparison",
      get: "Fences, sheds, pools, driveways, neighbor improvements vs the recorded parcel. Photo each corner marker if found.",
      caution: "Aerial/GIS overlays can be off by feet. 'Fence looks outside the line' = recommend a survey, never a conclusion." }
  ];
  function boundaryChecklist(haveIds) {
    var have = {};
    (haveIds || []).forEach(function (id) { have[id] = true; });
    var items = BOUNDARY_ITEMS.map(function (it) {
      return { id: it.id, title: it.title, source: it.source, get: it.get, caution: it.caution,
               status: have[it.id] ? "on file (as marked — not verified by Orivaz)" : "not on file" };
    });
    var done = items.filter(function (i) { return have[i.id]; }).length;
    return {
      items: items, onFile: done, total: items.length,
      completenessPct: Math.round(100 * done / items.length),
      nextSteps: items.filter(function (i) { return !have[i.id]; })
        .map(function (i) { return "Get: " + i.title + " — from " + i.source + "."; }),
      disclaimer: BOUNDARY_DISCLAIMER,
      verdict: done === items.length
        ? "All checklist items marked on file. That is document completeness, not proof the boundary is correct — only a licensed survey establishes that."
        : "Document checklist only. Missing items are listed; nothing here confirms where the legal lines are."
    };
  }

  /* ---------- mine / subsidence honesty screen (slice-10 #17-23) ---------- */
  var MINE_CLASSES = {
    "confirmed-workings": "Confirmed underground workings (mapped extent on record)",
    "uncertain-historic": "Historic mine — boundary/location uncertain",
    "documented-subsidence": "Documented subsidence event",
    "point-only": "Point record only — extent unknown"
  };
  function mineScreen(records, opts) {
    opts = opts || {};
    var list = (records || []).map(function (r) {
      var cls = MINE_CLASSES[r && r.classification] ? r.classification : "point-only";
      return {
        name: (r && r.name) || "Unnamed record",
        classification: cls, classificationLabel: MINE_CLASSES[cls],
        distanceMi: r && isNum(r.distanceMi) ? r.distanceMi : null,
        bucket: r && isNum(r.distanceMi) ? (r.distanceMi <= 1 ? "within 1 mi" : r.distanceMi <= 5 ? "1-5 mi" : r.distanceMi <= 10 ? "5-10 mi" : "over 10 mi") : "distance unknown",
        commodity: (r && r.commodity) || null, mapYear: (r && r.mapYear) || null,
        source: (r && r.source) || null,
        cited: !!(r && r.source),
        // HARD RULE: never inferred, for every record, every time.
        coverageUnderHome: "not inferred — a record/point does not show whether workings run under this home"
      };
    });
    var searched = opts.datasetsSearched || [];
    var verdict;
    if (!searched.length) {
      verdict = "No datasets were searched yet, so there is no result to report. Search the OSMRE National Mine Map Repository and the state mine-map office first.";
    } else if (!list.length) {
      verdict = "No mine records found in the searched datasets (" + searched.join(", ") + "). That does not mean no mines exist — historic workings are often unmapped or held only in state archives.";
    } else {
      verdict = list.length + " record(s) found in the searched datasets. Proximity is screening information only; it does not show whether any workings run under this home.";
    }
    return {
      records: list, datasetsSearched: searched,
      lastChecked: opts.lastChecked || null,
      verdict: verdict, disclaimer: MINE_DISCLAIMER,
      neverSay: ["\"No mines under this home\"", "\"Safe from subsidence\"", "\"Clear\""],
      nextSteps: [
        "Check the state mine-map / geological survey office for workings maps (true under-home extent, if mapped at all).",
        "Ask whether mine-subsidence insurance is offered/required in this state — availability varies; Orivaz does not sell or rate it.",
        "For cracks, settlement, or a purchase decision: licensed geologist/engineer, not this screen.",
        "Before any commercial use of government mine data, confirm the dataset's licensing terms."
      ]
    };
  }

  /* ---------- solar owned / financed / leased / PPA (slice-02 #124,130-132) ---------- */
  var SOLAR_TYPES = ["owned", "financed", "leased", "ppa", "unknown"];
  function solarProfile(input) {
    input = input || {};
    var type = SOLAR_TYPES.indexOf(input.ownership) >= 0 ? input.ownership : "unknown";
    var checklists = {
      owned: ["Bill of sale / proof of ownership + permit + final inspection on file",
              "Panel + inverter make/model/serials; warranty terms and who honors them",
              "Net-metering / buyback terms confirmed with the utility (rates change — verify current)",
              "Roof warranty impact: penetrations, removal/reinstall cost at reroof",
              "Monitoring account transferred to the homeowner"],
      financed: ["Loan balance, rate, remaining term, and payoff quote from the lender",
                 "UCC-1 fixture filing search — financed systems often have one; get release terms",
                 "Transfer/assumption rules at sale; buyer lender requirements",
                 "Permit, inspection, warranties, monitoring transfer (as owned)"],
      leased: ["Full lease: monthly payment, escalator %, remaining term, buyout schedule",
               "Transfer requirements + fees at sale; buyer credit approval by lessor",
               "Who maintains/insures the system; roof removal terms at reroof",
               "End-of-term options: buyout, renewal, removal — in writing",
               "Compare lease payment vs actual utility savings from bills, not brochures"],
      ppa: ["PPA rate ($/kWh), escalator %, remaining term, production guarantees",
            "Transfer requirements + fees at sale; buyer approval by provider",
            "Buyout schedule; end-of-term options in writing",
            "Compare PPA rate vs current utility rate from an actual bill",
            "Who maintains/insures; roof removal terms"],
      unknown: ["Identify ownership FIRST: ask seller/builder, check permit records, look for a UCC-1 filing, call the name on the inverter/monitoring app",
                "Do not assume owned — leased/PPA systems transfer very differently at sale",
                "Photograph panel/inverter labels and the utility meter setup"]
    };
    var monthly = null, missing = [];
    if (type === "leased" || type === "ppa") {
      if (isNum(input.monthlyPayment) && isNum(input.monthlySavings)) {
        monthly = { payment: input.monthlyPayment, savings: input.monthlySavings,
                    net: round1(input.monthlySavings - input.monthlyPayment),
                    note: "Simple subtraction of the two numbers entered. Savings vary by season, rate changes, and escalators — verify against 12 months of bills." };
      } else missing.push("monthlyPayment and monthlySavings (from actual bills) for a net comparison");
    }
    return {
      ownership: type,
      ownershipKnown: type !== "unknown",
      checklist: checklists[type],
      monthlyComparison: monthly, missingInputs: missing,
      flags: [
        type === "leased" || type === "ppa" ? "Third-party-owned system: sale/transfer usually needs provider approval and can delay closing — start early." : null,
        type === "financed" ? "Check for a UCC-1 fixture filing before listing; it can cloud title until released or assumed." : null,
        type === "unknown" ? "Ownership unknown — every downstream number (value, savings, transfer) is blocked until this is identified." : null,
        "Tax credits/incentives: eligibility is fact-specific — confirm with a tax professional; Orivaz does not estimate credits."
      ].filter(Boolean),
      disclaimer: "Educational checklist, not financial, tax, or legal advice. Contract terms control."
    };
  }

  /* ---------- fictional sample home (clearly labeled, no real data) ---------- */
  var SAMPLE_HOME = {
    provenance: "sample", banner: SAMPLE_BANNER,
    label: "123 Sample Lane, Example Town (fictional)",
    region: "tornado-hail",
    roof: { roofAgeYears: 14, roofType: "asphalt-architectural", slopeRisePer12: 6,
            uvIndex: 8, freezeThawDaysPerYear: 35, treeCoverPct: 45, repairs: 2, claims: 1 },
    events: [
      { type: "hail", year: 2019, severity: 3, distanceMi: 2.4, note: "Sample: golf-ball hail reported nearby", source: null, provenance: "sample" },
      { type: "hail", year: 2023, severity: 4, distanceMi: 0.8, note: "Sample: severe hail swath", source: null, provenance: "sample" },
      { type: "wind", year: 2021, severity: 3, distanceMi: 4.0, note: "Sample: straight-line wind", source: null, provenance: "sample" },
      { type: "tornado", year: 2020, severity: 2, distanceMi: 6.5, note: "Sample: EF1 track", source: null, provenance: "sample" },
      { type: "flood", year: 2018, severity: 2, distanceMi: 1.2, note: "Sample: creek flash flood", source: null, provenance: "sample" },
      { type: "winter", year: 2022, severity: 3, distanceMi: null, note: "Sample: ice storm, distance unknown", source: null, provenance: "sample" }
    ],
    boundaryOnFile: ["parcel-gis", "assessor", "plat"],
    mineRecords: [
      { name: "Sample Historic Mine A (fictional)", classification: "uncertain-historic", distanceMi: 3.2, commodity: "coal (sample)", mapYear: 1911, source: null },
      { name: "Sample Point Record B (fictional)", classification: "point-only", distanceMi: 0.7, commodity: null, mapYear: null, source: null }
    ],
    mineDatasetsSearched: ["SAMPLE dataset (fictional — nothing was actually searched)"],
    solar: { ownership: "leased", monthlyPayment: 142, monthlySavings: 118 }
  };

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var api = {
    SAMPLE_BANNER: SAMPLE_BANNER, SCORE_DISCLAIMER: SCORE_DISCLAIMER,
    BOUNDARY_DISCLAIMER: BOUNDARY_DISCLAIMER, MINE_DISCLAIMER: MINE_DISCLAIMER,
    PROVENANCE: PROVENANCE, provenanceLabel: provenanceLabel,
    PERILS: PERILS, weatherRisk: weatherRisk, radiusBucket: radiusBucket,
    ROOF_LIFE: ROOF_LIFE, roofStressIndex: roofStressIndex,
    SEASONAL: SEASONAL, REGIONS: REGIONS, regionalMaintenance: regionalMaintenance,
    BOUNDARY_ITEMS: BOUNDARY_ITEMS, boundaryChecklist: boundaryChecklist,
    MINE_CLASSES: MINE_CLASSES, mineScreen: mineScreen,
    SOLAR_TYPES: SOLAR_TYPES, solarProfile: solarProfile,
    SAMPLE_HOME: SAMPLE_HOME, escapeHtml: escapeHtml
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OrivazIntel = api;
})(typeof window !== "undefined" ? window : globalThis);
