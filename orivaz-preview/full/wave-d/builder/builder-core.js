/* Orivaz Wave D BUILD 3 — Builder depth (owned code, no Lovable, no backend).
 * Pure logic: templates/clones, communities/lots/neighboring plots,
 * A-G capture, statuses, publish gate, welcome-packet data, founding
 * builder application validation. Sample data only; nothing is sent,
 * published publicly, or charged. Works in browser + Node (tests). */
(function (root) {
  "use strict";

  var STATUSES = ["draft", "under-construction", "ready", "published", "sent", "closed", "archived"];
  var STATUS_LABELS = {
    "draft": "Draft", "under-construction": "Under Construction", "ready": "Ready",
    "published": "Published", "sent": "Sent to Buyer", "closed": "Closed", "archived": "Archived"
  };
  /* Forward-only workflow (slice-07 S7-067/073, slice-04 §1/§12).
     Archived is reachable from anywhere except closed; un-archive -> draft. */
  var TRANSITIONS = {
    "draft": ["under-construction", "ready", "archived"],
    "under-construction": ["ready", "archived"],
    "ready": ["published", "under-construction", "archived"],
    "published": ["sent", "ready", "archived"],
    "sent": ["closed", "archived"],
    "closed": ["archived"],
    "archived": ["draft"]
  };
  var NEIGHBOR_STATUSES = ["vacant", "under-construction", "occupied", "future-phase",
    "common-area", "green-space", "pond", "trail", "playground", "utility", "easement", "unknown"];
  var NEIGHBOR_SIDES = ["left", "right", "rear", "acrossStreet"];
  var TRADES = ["Excavation", "Foundation", "Framing", "Roofing", "Electrical", "Plumbing",
    "HVAC", "Insulation", "Drywall", "Painting", "Flooring", "Cabinets", "Countertops",
    "Appliances", "Garage Door", "Landscaping", "Final Cleaning"];
  var PRODUCT_CATEGORIES = ["HVAC", "Water Heater", "Range / Oven", "Dishwasher", "Refrigerator",
    "Microwave", "Washer", "Dryer", "Garage Door Opener", "Windows", "Front Door",
    "Thermostat", "Smoke / CO Detectors", "Other"];
  var DOC_CATEGORIES = ["Manual", "Warranty", "Closing", "Permit", "Inspection",
    "Certificate of Occupancy", "Survey / Plat", "HOA", "Selection Sheet",
    "Change Order", "Construction Photo", "Maintenance Guide", "Other"];

  /* A-G capture schema (slice-07 S7-070 Claude MVP spec; slice-04 §5/§6/§9;
     slice-08 item 63 finishes fields). type: text|number|date|list. */
  var SECTIONS = [
    { key: "A", title: "A · Home details", fields: [
      ["plan", "Floor plan", "text", 1], ["elevation", "Elevation", "text", 1],
      ["sqft", "Square feet", "number", 1], ["beds", "Bedrooms", "number", 1],
      ["baths", "Bathrooms", "number", 1], ["garage", "Garage (cars)", "number", 0],
      ["stories", "Stories", "number", 0], ["foundation", "Foundation", "text", 0],
      ["closingDate", "Closing date", "date", 0], ["buyerLabel", "Buyer label (sample only)", "text", 0]] },
    { key: "B", title: "B · Exterior selections", fields: [
      ["siding", "Siding (material / color)", "text", 1], ["brickStone", "Brick / stone", "text", 0],
      ["roofShingle", "Roof shingle (brand / line)", "text", 1], ["roofColor", "Roof color", "text", 1],
      ["exteriorPaint", "Exterior paint (brand / color / code)", "text", 1],
      ["trimPaint", "Exterior trim paint", "text", 0], ["garageDoor", "Garage door", "text", 0],
      ["frontDoor", "Front door", "text", 0], ["windows", "Windows (brand / color)", "text", 0]] },
    { key: "C", title: "C · Interior selections & finishes", fields: [
      ["wallPaint", "Wall paint (brand / color / code)", "text", 1],
      ["ceilingPaint", "Ceiling paint", "text", 0], ["trimPaint", "Trim paint", "text", 0],
      ["flooring", "Main flooring", "text", 1], ["carpet", "Carpet (rooms / color)", "text", 0],
      ["tile", "Tile (bath / backsplash)", "text", 0], ["cabinets", "Cabinets", "text", 1],
      ["countertops", "Countertops", "text", 1], ["hardware", "Hardware finish", "text", 0],
      ["lighting", "Lighting fixtures", "text", 0], ["plumbingFixtures", "Plumbing fixtures", "text", 0],
      ["fireplace", "Fireplace", "text", 0]] },
    { key: "D", title: "D · Products, systems & serials", list: "products" },
    { key: "E", title: "E · Trades & warranty contacts", list: "trades" },
    { key: "F", title: "F · Utilities & HOA", fields: [
      ["electric", "Electric provider", "text", 1], ["gas", "Gas provider", "text", 0],
      ["water", "Water provider", "text", 1], ["sewer", "Sewer / septic", "text", 0],
      ["internet", "Internet options", "text", 0], ["trash", "Trash / recycling day", "text", 0],
      ["hoaName", "HOA name", "text", 0], ["hoaContact", "HOA contact", "text", 0],
      ["hoaDues", "HOA dues note", "text", 0], ["mailbox", "Mailbox location", "text", 0],
      ["waterShutoff", "Main water shutoff location", "text", 1],
      ["gasShutoff", "Gas shutoff location", "text", 0],
      ["panelLocation", "Electrical panel location", "text", 1]] },
    { key: "G", title: "G · Documents & manuals", list: "documents" }
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(prefix, n) { return prefix + "-" + (n || Math.floor(Math.random() * 1e9).toString(36)); }
  function blankSections() {
    var s = {};
    SECTIONS.forEach(function (sec) {
      if (sec.list) s[sec.key] = [];
      else { s[sec.key] = {}; sec.fields.forEach(function (f) { s[sec.key][f[0]] = ""; }); }
    });
    return s;
  }

  /* ---- Sample seed (ALL fictional, labeled SAMPLE everywhere) ---- */
  function seedState() {
    var willow = {
      id: "tpl-willow", sample: true, name: "Willow", version: 3,
      series: "Sample Series", elevation: "Elevation B",
      defaults: blankSections()
    };
    Object.assign(willow.defaults.A, { plan: "Willow", elevation: "Elevation B", sqft: 2140, beds: 4, baths: 2.5, garage: 2, stories: 2, foundation: "Slab (sample)" });
    Object.assign(willow.defaults.B, { siding: "Fiber-cement, Sample Sage", brickStone: "Sample brick skirt", roofShingle: "Sample Architectural Shingle", roofColor: "Weathered Sample Gray", exteriorPaint: "Sample Paint SW-0000 Sage", trimPaint: "Sample White", garageDoor: "Sample insulated steel, white", frontDoor: "Sample fiberglass, black", windows: "Sample vinyl, white" });
    Object.assign(willow.defaults.C, { wallPaint: "Sample Paint SW-0001 Warm White", ceilingPaint: "Sample Flat White", trimPaint: "Sample Semi-Gloss White", flooring: "Sample LVP, Natural Oak look", carpet: "Bedrooms, Sample Fog", tile: "Sample ceramic, Matte White", cabinets: "Sample shaker, White", countertops: "Sample quartz, Calacatta look", hardware: "Matte black (sample)", lighting: "Sample LED package", plumbingFixtures: "Sample chrome package", fireplace: "Sample gas fireplace" });
    willow.defaults.D = [
      { category: "HVAC", brand: "SampleAir", model: "SA-3TON-16", serial: "", installDate: "", warrantyYears: 10, manualRef: "Manual: SampleAir SA-3TON (sample)" },
      { category: "Water Heater", brand: "SampleHeat", model: "SH-50G", serial: "", installDate: "", warrantyYears: 6, manualRef: "Manual: SampleHeat SH-50G (sample)" },
      { category: "Dishwasher", brand: "SampleHome", model: "SH-DW100", serial: "", installDate: "", warrantyYears: 1, manualRef: "Manual: SampleHome DW100 (sample)" },
      { category: "Range / Oven", brand: "SampleHome", model: "SH-RG200", serial: "", installDate: "", warrantyYears: 1, manualRef: "Manual: SampleHome RG200 (sample)" },
      { category: "Garage Door Opener", brand: "SampleLift", model: "SL-750", serial: "", installDate: "", warrantyYears: 5, manualRef: "Manual: SampleLift SL-750 (sample)" }
    ];
    willow.defaults.E = [
      { trade: "Roofing", company: "Sample Roofing Co.", contact: "Sample Contact", phone: "555-0100", email: "roofing@example.invalid", licenseNote: "License on file (sample)", warrantyNote: "Workmanship warranty (sample terms)" },
      { trade: "HVAC", company: "Sample HVAC Co.", contact: "Sample Contact", phone: "555-0101", email: "hvac@example.invalid", licenseNote: "License on file (sample)", warrantyNote: "Parts warranty (sample terms)" },
      { trade: "Plumbing", company: "Sample Plumbing Co.", contact: "Sample Contact", phone: "555-0102", email: "plumbing@example.invalid", licenseNote: "License on file (sample)", warrantyNote: "Workmanship warranty (sample terms)" },
      { trade: "Electrical", company: "Sample Electric Co.", contact: "Sample Contact", phone: "555-0103", email: "electric@example.invalid", licenseNote: "License on file (sample)", warrantyNote: "Workmanship warranty (sample terms)" }
    ];
    Object.assign(willow.defaults.F, { electric: "Sample Electric Cooperative", gas: "Sample Gas Utility", water: "Sample Water District", sewer: "Public sewer (sample)", internet: "Sample Fiber / Sample Cable", trash: "Tuesday (sample)", hoaName: "Sample Community HOA", hoaContact: "hoa@example.invalid · 555-0104", hoaDues: "See HOA docs (sample)", mailbox: "Cluster box at community entrance (sample)", waterShutoff: "Front yard meter box + garage valve (sample)", gasShutoff: "At meter, side of home (sample)", panelLocation: "Garage wall (sample)" });
    willow.defaults.G = [
      { category: "Manual", name: "HVAC owner manual (sample)", ref: "sample://manuals/hvac", date: "" },
      { category: "Manual", name: "Water heater manual (sample)", ref: "sample://manuals/water-heater", date: "" },
      { category: "Warranty", name: "Builder warranty summary (sample)", ref: "sample://warranty/builder", date: "" },
      { category: "HOA", name: "HOA covenants summary (sample)", ref: "sample://hoa/covenants", date: "" },
      { category: "Maintenance Guide", name: "First-year maintenance guide (sample)", ref: "sample://guides/first-year", date: "" }
    ];

    var oak = clone(willow);
    oak.id = "tpl-oak"; oak.name = "Oak"; oak.version = 2; oak.elevation = "Elevation A";
    Object.assign(oak.defaults.A, { plan: "Oak", elevation: "Elevation A", sqft: 2685, beds: 4, baths: 3.5, garage: 3, stories: 2 });
    Object.assign(oak.defaults.B, { siding: "Fiber-cement, Sample Clay", roofColor: "Sample Charcoal", exteriorPaint: "Sample Paint SW-0002 Clay" });
    Object.assign(oak.defaults.C, { flooring: "Sample engineered wood, Hickory look", cabinets: "Sample shaker, Navy island + White perimeter", countertops: "Sample quartz, Carrara look" });
    oak.defaults.D = oak.defaults.D.map(function (p) {
      var c = clone(p); if (c.category === "HVAC") { c.model = "SA-4TON-16"; c.manualRef = "Manual: SampleAir SA-4TON (sample)"; } return c;
    });

    var community = {
      id: "com-sample-creek", sample: true, name: "Sample Creek Community",
      city: "Sampletown, TN", phase: "Phase 1 (sample)",
      hoaName: "Sample Community HOA", hoaContact: "hoa@example.invalid · 555-0104",
      amenities: "Pool, trails, playground (all sample)", schoolsNote: "Verify current school zoning (sample note)",
      trashDay: "Tuesday (sample)", mailbox: "Cluster boxes (sample)",
      notes: "Fictional sample community. No real community, HOA, or school data."
    };
    var lots = [
      { id: "lot-14", sample: true, communityId: community.id, lotNumber: "14", parcelRef: "SAMPLE-PARCEL-014",
        addressLabel: "100 Sample Creek Lane (SAMPLE)", dimensions: "70 × 130 ft (sample)", sqft: 9100, acreage: 0.21,
        setbacks: "Front 25 / Side 7.5 / Rear 20 ft (sample)", easements: "10 ft utility easement at rear (sample)",
        drainage: "Grades to rear swale (sample)", floodZone: "Zone X (sample — verify)", zoning: "R-1 (sample)",
        buildable: "Approx. 55 × 90 ft envelope (sample)",
        neighbors: {
          left: { lotRef: "Lot 13 (sample)", status: "occupied", notes: "Shared fence line (sample)" },
          right: { lotRef: "Lot 15 (sample)", status: "under-construction", notes: "Future-phase neighbor building now (sample)" },
          rear: { lotRef: "Common area (sample)", status: "green-space", notes: "Trail behind rear fence (sample)" },
          acrossStreet: { lotRef: "Lot 28 (sample)", status: "vacant", notes: "No build date known (sample)" } } },
      { id: "lot-15", sample: true, communityId: community.id, lotNumber: "15", parcelRef: "SAMPLE-PARCEL-015",
        addressLabel: "102 Sample Creek Lane (SAMPLE)", dimensions: "72 × 130 ft (sample)", sqft: 9360, acreage: 0.21,
        setbacks: "Front 25 / Side 7.5 / Rear 20 ft (sample)", easements: "10 ft utility easement at rear (sample)",
        drainage: "Grades to rear swale (sample)", floodZone: "Zone X (sample — verify)", zoning: "R-1 (sample)",
        buildable: "Approx. 57 × 90 ft envelope (sample)",
        neighbors: {
          left: { lotRef: "Lot 14 (sample)", status: "occupied", notes: "" },
          right: { lotRef: "Lot 16 (sample)", status: "vacant", notes: "" },
          rear: { lotRef: "Retention pond (sample)", status: "pond", notes: "HOA-maintained (sample)" },
          acrossStreet: { lotRef: "Lot 27 (sample)", status: "future-phase", notes: "" } } }
    ];

    var state = {
      version: 1, sample: true,
      builder: { name: "Sample Builder Co. (SAMPLE)", contact: "builder@example.invalid · 555-0105",
        foundingLabel: "Founding Builder application is a local sample — nothing is sent." },
      templates: [willow, oak], communities: [community], lots: lots,
      homes: [], applications: [], seq: 100
    };
    var h1 = cloneTemplate(state, "tpl-willow", { lotId: "lot-14", closingDate: "2026-12-20" });
    h1.status = "ready";
    h1.sections.D.forEach(function (p, i) { p.serial = "SAMPLE-SERIAL-" + (1000 + i); p.installDate = "2026-11-15"; });
    h1.sections.A.buyerLabel = "Sample Buyer (fictional)";
    state.homes.push(h1);
    var h2 = cloneTemplate(state, "tpl-oak", { lotId: "lot-15", closingDate: "" });
    h2.status = "under-construction";
    state.homes.push(h2);
    return state;
  }

  /* ---- Templates & clones (slice-06 S6-053/062/143, slice-02 item 142) ---- */
  function findTemplate(state, id) { return state.templates.filter(function (t) { return t.id === id; })[0] || null; }
  function findCommunity(state, id) { return state.communities.filter(function (c) { return c.id === id; })[0] || null; }
  function findLot(state, id) { return state.lots.filter(function (l) { return l.id === id; })[0] || null; }
  function findHome(state, id) { return state.homes.filter(function (h) { return h.id === id; })[0] || null; }

  /* Clone: copy every default, clear home-unique data (serials, install
     dates, closing, buyer). Deltas: only non-empty values override, so an
     empty delta never erases a template default. Provenance is tracked. */
  function cloneTemplate(state, templateId, deltas) {
    var tpl = findTemplate(state, templateId);
    if (!tpl) throw new Error("Template not found: " + templateId);
    deltas = deltas || {};
    var sections = clone(tpl.defaults);
    sections.D.forEach(function (p) { p.serial = ""; p.installDate = ""; });
    sections.A.closingDate = ""; sections.A.buyerLabel = "";
    var provenance = {};
    SECTIONS.forEach(function (s) { provenance[s.key] = "template:" + tpl.name + " v" + tpl.version; });
    if (deltas.sections) {
      Object.keys(deltas.sections).forEach(function (k) {
        var d = deltas.sections[k];
        if (Array.isArray(d)) { if (d.length) { sections[k] = clone(d); provenance[k] = "edited"; } }
        else Object.keys(d).forEach(function (f) {
          if (d[f] !== "" && d[f] != null) { sections[k][f] = d[f]; provenance[k] = "edited"; }
        });
      });
    }
    if (deltas.closingDate) sections.A.closingDate = deltas.closingDate;
    var lot = deltas.lotId ? findLot(state, deltas.lotId) : null;
    state.seq = (state.seq || 100) + 1;
    return {
      id: "home-" + state.seq, sample: true, templateId: tpl.id, templateName: tpl.name,
      templateVersion: tpl.version, communityId: lot ? lot.communityId : (deltas.communityId || ""),
      lotId: deltas.lotId || "", addressLabel: lot ? lot.addressLabel : (deltas.addressLabel || "Address TBD (sample)"),
      status: "draft", sections: sections, provenance: provenance,
      publishedAt: "", qrPayload: "", history: [{ at: "created", note: "Cloned from " + tpl.name + " template v" + tpl.version + " (sample)" }]
    };
  }

  function duplicateTemplate(state, templateId, newName) {
    var tpl = findTemplate(state, templateId);
    if (!tpl) throw new Error("Template not found: " + templateId);
    var copy = clone(tpl);
    state.seq = (state.seq || 100) + 1;
    copy.id = "tpl-" + state.seq; copy.name = newName || (tpl.name + " Copy"); copy.version = 1;
    copy.defaults.D.forEach(function (p) { p.serial = ""; });
    state.templates.push(copy);
    return copy;
  }

  function addCommunity(state, input) {
    if (!input || !String(input.name || "").trim()) throw new Error("Community name is required");
    state.seq = (state.seq || 100) + 1;
    var c = { id: "com-" + state.seq, sample: true, name: String(input.name).trim(),
      city: input.city || "", phase: input.phase || "", hoaName: input.hoaName || "",
      hoaContact: input.hoaContact || "", amenities: input.amenities || "",
      schoolsNote: input.schoolsNote || "", trashDay: input.trashDay || "",
      mailbox: input.mailbox || "", notes: input.notes || "" };
    state.communities.push(c); return c;
  }

  function addLot(state, input) {
    if (!input || !findCommunity(state, input.communityId)) throw new Error("Choose a community for the lot");
    if (!String(input.lotNumber || "").trim()) throw new Error("Lot number is required");
    state.seq = (state.seq || 100) + 1;
    var neighbors = {};
    NEIGHBOR_SIDES.forEach(function (side) {
      var n = (input.neighbors || {})[side] || {};
      neighbors[side] = { lotRef: n.lotRef || "", status: NEIGHBOR_STATUSES.indexOf(n.status) >= 0 ? n.status : "unknown", notes: n.notes || "" };
    });
    var lot = { id: "lot-" + state.seq, sample: true, communityId: input.communityId,
      lotNumber: String(input.lotNumber).trim(), parcelRef: input.parcelRef || "",
      addressLabel: input.addressLabel || ("Lot " + input.lotNumber + " (SAMPLE)"),
      dimensions: input.dimensions || "", sqft: input.sqft || "", acreage: input.acreage || "",
      setbacks: input.setbacks || "", easements: input.easements || "", drainage: input.drainage || "",
      floodZone: input.floodZone || "", zoning: input.zoning || "", buildable: input.buildable || "",
      neighbors: neighbors };
    state.lots.push(lot); return lot;
  }

  /* ---- Completeness + publish gate (never invent missing data) ---- */
  function completeness(home) {
    var required = [], filled = 0, missing = [];
    SECTIONS.forEach(function (sec) {
      if (sec.fields) sec.fields.forEach(function (f) {
        if (!f[3]) return;
        required.push(sec.key + "." + f[0]);
        var v = home.sections[sec.key][f[0]];
        if (v !== "" && v != null) filled++; else missing.push(sec.key + " " + f[1]);
      });
    });
    /* List requirements: >=3 products each with serial, >=3 trades with phone,
       >=3 documents incl. at least one Manual and one Warranty. */
    var products = home.sections.D, withSerial = products.filter(function (p) { return p.serial; }).length;
    required.push("D.products", "D.serials");
    if (products.length >= 3) filled++; else missing.push("D At least 3 products/systems");
    if (products.length && withSerial === products.length) filled++;
    else missing.push("D Serial number for every product (" + withSerial + "/" + products.length + " entered)");
    var trades = home.sections.E.filter(function (t) { return t.company && t.phone; }).length;
    required.push("E.trades");
    if (trades >= 3) filled++; else missing.push("E At least 3 trade contacts with phone");
    var docs = home.sections.G;
    required.push("G.documents", "G.manual", "G.warranty");
    if (docs.length >= 3) filled++; else missing.push("G At least 3 documents/manuals");
    if (docs.some(function (d) { return d.category === "Manual"; })) filled++; else missing.push("G At least one Manual");
    if (docs.some(function (d) { return d.category === "Warranty"; })) filled++; else missing.push("G At least one Warranty document");
    return { percent: Math.round(100 * filled / required.length), filled: filled,
      total: required.length, missing: missing };
  }

  function canTransition(home, to) {
    return (TRANSITIONS[home.status] || []).indexOf(to) >= 0;
  }
  function transition(home, to, note) {
    if (STATUSES.indexOf(to) < 0) throw new Error("Unknown status: " + to);
    if (!canTransition(home, to)) throw new Error("Cannot move " + STATUS_LABELS[home.status] + " → " + STATUS_LABELS[to]);
    if (to === "published") return publish(home, note);
    home.status = to;
    home.history.push({ at: new Date().toISOString().slice(0, 10), note: "Status → " + STATUS_LABELS[to] + (note ? " — " + note : "") });
    return home;
  }

  /* Publish (slice-08 items 155-157 BuilderOS): gate on completeness,
     then mint a SAMPLE QR payload. example.invalid never resolves;
     no email is sent and nothing goes public. */
  function publish(home, note) {
    var c = completeness(home);
    if (c.missing.length) {
      var err = new Error("Not ready to publish — missing: " + c.missing.join("; "));
      err.missing = c.missing; throw err;
    }
    home.status = "published";
    home.publishedAt = new Date().toISOString().slice(0, 10);
    home.qrPayload = "https://example.invalid/orivaz-sample/home/" + home.id + "?v=1";
    home.history.push({ at: home.publishedAt, note: "Published (sample, local only)" + (note ? " — " + note : "") });
    return home;
  }

  /* Document guard: blueprint ban (slice-07 S7-070) — structural blueprints
     are a security risk in a homeowner packet; selection sheets/manuals ok. */
  function validateDocument(doc) {
    var errors = [];
    if (!doc || !String(doc.name || "").trim()) errors.push("Document name is required");
    if (doc && DOC_CATEGORIES.indexOf(doc.category) < 0) errors.push("Choose a document category");
    if (doc && /blueprint/i.test(doc.name || "")) errors.push("Blueprints are not stored in Orivaz (security) — add the selection sheet or manual instead");
    return errors;
  }
  function validateProduct(p) {
    var errors = [];
    if (!p || PRODUCT_CATEGORIES.indexOf(p.category) < 0) errors.push("Choose a product category");
    if (!p || !String(p.brand || "").trim()) errors.push("Brand is required");
    if (!p || !String(p.model || "").trim()) errors.push("Model is required");
    return errors; /* serial required at publish gate, not at draft entry */
  }
  function validateTrade(t) {
    var errors = [];
    if (!t || TRADES.indexOf(t.trade) < 0) errors.push("Choose a trade");
    if (!t || !String(t.company || "").trim()) errors.push("Company is required");
    return errors;
  }

  /* ---- Welcome packet (printable; slice-04 §11, slice-07 S7-076) ---- */
  function welcomePacket(state, home) {
    var lot = findLot(state, home.lotId), community = findCommunity(state, home.communityId);
    return {
      sample: true, builder: state.builder, home: home, lot: lot, community: community,
      qrPayload: home.qrPayload || "",
      headline: "Welcome to your new home",
      scanLine: "Scan here to access your complete digital home file",
      sections: SECTIONS.map(function (sec) {
        return { key: sec.key, title: sec.title,
          rows: sec.fields ? sec.fields.map(function (f) {
            return { label: f[1], value: String(home.sections[sec.key][f[0]] == null ? "" : home.sections[sec.key][f[0]]) };
          }).filter(function (r) { return r.value !== ""; }) : null,
          items: sec.list ? clone(home.sections[sec.key]) : null };
      }),
      neighbors: lot ? NEIGHBOR_SIDES.map(function (side) {
        return { side: side, lotRef: lot.neighbors[side].lotRef,
          status: lot.neighbors[side].status, notes: lot.neighbors[side].notes };
      }) : [],
      completeness: completeness(home),
      disclaimer: "SAMPLE packet with fictional data. QR points to example.invalid and will not open a real home file. Verify warranties, HOA terms, and utility details against your closing documents."
    };
  }

  /* ---- Founding Builder application (slice-07 S7-094..101) ----
     Offer-copy conflict across source files (10 free closings vs 25
     complimentary activations vs first 20 builders) is surfaced, not
     silently resolved. Application is stored locally only — NOT sent. */
  var FOUNDING = {
    headline: "Build Better. Deliver Smarter. Free.",
    sub: "Help Build the Future of Homeownership",
    offerNote: "Sample offer copy — confirm before any real use: latest founding file says 25 complimentary home activations; earlier files say first 10 closings free / first 20 builders. Do not quote until Brian confirms.",
    trustLine: "Prove our value first — no setup fee, no contract during complimentary activations (sample copy)."
  };
  function validateApplication(app) {
    var errors = {};
    app = app || {};
    if (!String(app.company || "").trim()) errors.company = "Company is required";
    if (!String(app.contact || "").trim()) errors.contact = "Contact name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(app.email || ""))) errors.email = "Enter a valid email";
    if (String(app.phone || "").replace(/\D/g, "").length < 7) errors.phone = "Enter a phone number";
    if (!String(app.cityState || "").trim()) errors.cityState = "City / state is required";
    var hpy = Number(app.homesPerYear);
    if (!app.homesPerYear || isNaN(hpy) || hpy < 1 || hpy > 100000) errors.homesPerYear = "Homes per year must be 1 or more";
    if (!app.agreeFeedback) errors.agreeFeedback = "Founding builders agree to give feedback";
    return errors;
  }
  function submitApplication(state, app) {
    var errors = validateApplication(app);
    if (Object.keys(errors).length) { var e = new Error("Application incomplete"); e.fields = errors; throw e; }
    state.seq = (state.seq || 100) + 1;
    var record = { id: "founding-" + state.seq, sample: true, status: "saved-locally-not-sent",
      company: String(app.company).trim(), contact: String(app.contact).trim(),
      email: String(app.email).trim(), phone: String(app.phone).trim(),
      cityState: String(app.cityState).trim(), homesPerYear: Number(app.homesPerYear),
      message: String(app.message || "").trim(), agreeFeedback: true,
      agreeCaseStudy: !!app.agreeCaseStudy,
      reference: "SAMPLE-FB-" + state.seq };
    state.applications.push(record);
    return record;
  }

  function dashboardStats(state) {
    var byStatus = {};
    STATUSES.forEach(function (s) { byStatus[s] = 0; });
    state.homes.forEach(function (h) { byStatus[h.status] = (byStatus[h.status] || 0) + 1; });
    return { templates: state.templates.length, communities: state.communities.length,
      lots: state.lots.length, homes: state.homes.length, byStatus: byStatus,
      published: state.homes.filter(function (h) { return h.qrPayload; }).length,
      applications: state.applications.length };
  }

  var api = { STATUSES: STATUSES, STATUS_LABELS: STATUS_LABELS, TRANSITIONS: TRANSITIONS,
    NEIGHBOR_STATUSES: NEIGHBOR_STATUSES, NEIGHBOR_SIDES: NEIGHBOR_SIDES, TRADES: TRADES,
    PRODUCT_CATEGORIES: PRODUCT_CATEGORIES, DOC_CATEGORIES: DOC_CATEGORIES, SECTIONS: SECTIONS,
    FOUNDING: FOUNDING, seedState: seedState, blankSections: blankSections, clone: clone,
    findTemplate: findTemplate, findCommunity: findCommunity, findLot: findLot, findHome: findHome,
    cloneTemplate: cloneTemplate, duplicateTemplate: duplicateTemplate,
    addCommunity: addCommunity, addLot: addLot, completeness: completeness,
    canTransition: canTransition, transition: transition, publish: publish,
    validateDocument: validateDocument, validateProduct: validateProduct, validateTrade: validateTrade,
    welcomePacket: welcomePacket, validateApplication: validateApplication,
    submitApplication: submitApplication, dashboardStats: dashboardStats };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OrivazBuilder = api;
})(typeof window !== "undefined" ? window : globalThis);
