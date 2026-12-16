/* Fictional sample corpus only — no real people, addresses, serials, or IDs.
   Mirrors web/seed.js home "123 Sample Creek Lane" so slices line up. */
(function (root) {
  var SAMPLE = [
    { id: "s-paint", title: "Paint colors — whole house (sample)", type: "finish schedule", category: "manual",
      date: "2023-06-15", by: "Builder", source: "closing handoff packet", tags: ["paint", "color"],
      body: "Kitchen and living room paint color: Sample Sage SW-0000, eggshell finish. Primary bedroom: Sample Linen. Trim and doors: Sample White semi-gloss. Exterior siding: Sample Slate. Touch-up cans left in garage." },
    { id: "s-hvac-warranty", title: "HVAC manufacturer warranty (sample)", type: "warranty", category: "warranty",
      date: "2023-06-15", by: "Builder", source: "warranty registration", tags: ["hvac", "furnace"],
      expires: "2033-05-10",
      body: "HVAC parts warranty registered with manufacturer; furnace and air conditioner installed 2023-05-10. Registration confirmation kept in the document vault. Labor covered by builder for year one only." },
    { id: "s-builder-warranty", title: "1-year builder warranty (sample)", type: "warranty", category: "warranty",
      date: "2023-06-15", by: "Builder", source: "closing handoff packet", tags: ["workmanship"],
      expires: "2024-06-15",
      body: "One-year workmanship warranty from closing date. Equipment warranties run with their manufacturers, not the builder." },
    { id: "s-shutoffs", title: "Shutoff locations (sample)", type: "emergency card", category: "maintenance",
      date: "2023-06-15", by: "Builder", source: "closing walkthrough", tags: ["shutoff", "valve", "water", "breaker"],
      body: "Main water shutoff valve: front-left corner of crawlspace, red handle. Water heater shutoff above the tank. Electrical breaker panel: garage wall by the side door. Gas meter shutoff outside at the meter." },
    { id: "s-water-heater", title: "Water heater element replaced (sample)", type: "repair", category: "maintenance",
      date: "2025-01-20", by: "Contractor", source: "service invoice", tags: ["water", "heater", "plumbing"],
      body: "Water heater heating element replaced under manufacturer warranty; tank flushed at the same visit. No charge to homeowner." },
    { id: "s-roof", title: "Roof install record (sample)", type: "system record", category: "closing",
      date: "2023-05-01", by: "Builder", source: "builder records", tags: ["roof", "shingles"],
      body: "Architectural shingles installed 2023-05-01 over synthetic underlayment. Shingle color: Sample Weathered Wood. Roof deck photos taken before covering are in the photo vault." },
    { id: "s-filter", title: "HVAC filter size (sample)", type: "maintenance note", category: "maintenance",
      date: "2023-06-15", by: "Builder", source: "closing walkthrough", tags: ["hvac", "filter"],
      body: "HVAC return filter size 20x25x1, located in the hallway ceiling return. Builder suggested changing filters every 90 days." },
    { id: "s-permit", title: "Building permit issued (sample)", type: "permit", category: "permit-inspection",
      date: "2023-01-15", by: "Builder", source: "permit record", tags: ["permit", "inspection"],
      body: "Building permit issued before construction; final inspection passed 2023-05-28. Permit reference copy kept in the document vault." },
    { id: "s-fence", title: "Fence installed (sample)", type: "improvement", category: "receipt-invoice",
      date: "2024-04-10", by: "Homeowner", source: "contractor invoice", tags: ["fence", "yard"],
      body: "Cedar privacy fence installed around rear yard, permit on file. Invoice total recorded in the expense ledger." },
    { id: "s-flooring", title: "Flooring schedule (sample)", type: "finish schedule", category: "manual",
      date: "2023-06-15", by: "Builder", source: "selection sheet", tags: ["flooring", "floor"],
      body: "Main level flooring: sample white-oak-look luxury vinyl plank. Bathrooms: sample porcelain tile. Bedrooms: sample carpet. Spare plank box left in attic." }
  ];
  if (typeof module === "object" && module.exports) module.exports = SAMPLE;
  else root.ORIVAZ_ASK_SAMPLE = SAMPLE;
})(typeof self !== "undefined" ? self : this);
