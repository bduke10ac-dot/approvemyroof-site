/* Fictional sample data only — no real people, addresses, or IDs. */
window.ORIVAZ_SEED = {
  properties: [
    { id: "sample-creekside-1", address: "123 Sample Creek Lane", city: "Example Town", state: "TN", zip: "37000",
      builder: "Creekside-style Builder (sample)", plan: "The Willow (sample plan)", yearBuilt: 2023,
      beds: 4, baths: 3, sqft: 2480, closingDate: "2023-06-15", ownerName: "Sample Homeowner",
      systems: { roof: "2023-05-01", hvac: "2023-05-10", water_heater: "2023-05-12", appliances: "2023-06-01", exterior_paint: "2023-05-20", deck: "2023-06-05" } },
    { id: "sample-2", address: "456 Demo Oak Drive", city: "Example Town", state: "TN", zip: "37000",
      builder: "Sample Builder Co.", plan: "The Maple (sample plan)", yearBuilt: 2016, beds: 3, baths: 2, sqft: 1720,
      closingDate: "2016-09-01", ownerName: "Demo Owner",
      systems: { roof: "2016-08-01", hvac: "2019-04-01", water_heater: "2021-02-01", appliances: "2020-01-15", exterior_paint: "2022-05-01" } }
  ],
  records: [
    { id: "r1", propertyId: "sample-creekside-1", type: "document", date: "2023-06-15", title: "Closing handoff packet received", detail: "Builder Passport handoff: manuals, paint colors, shutoff locations.", cost: 0, by: "Builder", verification: "document" },
    { id: "r2", propertyId: "sample-creekside-1", type: "warranty", date: "2023-06-15", title: "1-year builder warranty starts", detail: "Workmanship warranty; equipment warranties run with manufacturers.", cost: 0, by: "Builder", verification: "document", expires: "2024-06-15" },
    { id: "r3", propertyId: "sample-creekside-1", type: "inspection", date: "2023-05-28", title: "Final inspection passed", detail: "Sample inspection summary on file.", cost: 0, by: "Builder" },
    { id: "r4", propertyId: "sample-creekside-1", type: "improvement", date: "2024-04-10", title: "Fence installed (sample)", detail: "Cedar privacy fence, permit on file.", cost: 6800, by: "Homeowner" },
    { id: "r5", propertyId: "sample-creekside-1", type: "repair", date: "2025-01-20", title: "Water heater element replaced (sample)", detail: "Covered under manufacturer warranty.", cost: 0, by: "Contractor" },
    { id: "r6", propertyId: "sample-creekside-1", type: "permit", date: "2023-01-15", title: "Building permit issued (sample)", detail: "Permit reference kept in document vault.", cost: 0, by: "Builder" },
    { id: "r9", propertyId: "sample-creekside-1", type: "warranty", date: "2023-06-15", title: "HVAC manufacturer warranty (sample)", detail: "Parts warranty; registration on file in vault.", cost: 0, by: "Builder", verification: "document", expires: "2033-05-10" },
    { id: "r7", propertyId: "sample-2", type: "repair", date: "2024-08-01", title: "HVAC capacitor replaced (sample)", detail: "Same-day repair, invoice on file.", cost: 285, by: "Contractor" },
    { id: "r8", propertyId: "sample-2", type: "improvement", date: "2022-05-01", title: "Exterior repaint (sample)", detail: "Color codes saved for touch-ups.", cost: 5400, by: "Homeowner" }
  ],
  completions: {},
  transfers: []
};
