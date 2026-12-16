/* SAMPLE data only — made-up home, made-up warranties, made-up recall.
   Fixed SAMPLE_TODAY so the demo and tests are deterministic. No real data. */
(function (root) {
  'use strict';
  var SAMPLE_TODAY = '2026-12-16';
  var SAMPLE_WARRANTIES = [
    { id:'s-roof', category:'roof', itemName:'SAMPLE — Roof, architectural shingles', brand:'SampleShingle Co', model:'SS-30', serial:'',
      provider:'SampleShingle Co', coverageType:'manufacturer', startDate:'2024-06-01', endDate:'2049-06-01', termYears:25,
      registered:true, registrationDate:'2024-06-20', registrationRef:'SAMPLE-REG-001', transferable:'yes', transferFee:150, transferDeadlineDays:60,
      claimPhone:'1-800-555-0101', claimUrl:'', serviceFee:0, proofOfPurchase:true, docsAttached:3,
      installer:'Sample Roofing LLC', room:'Whole roof', exclusions:'Storm damage is insurance, not warranty.', recallCheckedDate:'2026-01-10', notes:'SAMPLE record.' },
    { id:'s-hvac', category:'hvac', itemName:'SAMPLE — Heat pump', brand:'SampleAir', model:'SA-HP-36', serial:'SA123456',
      provider:'SampleAir', coverageType:'manufacturer', startDate:'2026-11-20', termYears:10,
      registered:false, registrationWindowDays:90, transferable:'unknown',
      claimPhone:'1-800-555-0102', proofOfPurchase:true, docsAttached:2, installer:'Sample HVAC Inc', room:'Side yard + attic',
      exclusions:'Filters and upkeep are owner maintenance.', notes:'SAMPLE — registration window open.' },
    { id:'s-wh', category:'water-heater', itemName:'SAMPLE — Water heater 50 gal', brand:'SampleTank', model:'ST-50', serial:'ST98765',
      provider:'SampleTank', coverageType:'manufacturer', startDate:'2021-01-15', endDate:'2027-01-15', termYears:6,
      registered:true, registrationDate:'2021-01-20', registrationRef:'SAMPLE-REG-002', transferable:'no',
      claimPhone:'1-800-555-0103', proofOfPurchase:false, docsAttached:1, room:'Garage', notes:'SAMPLE — ending within 30 days of SAMPLE_TODAY.' },
    { id:'s-fridge', category:'kitchen-appliances', itemName:'SAMPLE — Refrigerator', brand:'SampleCold', model:'SC-FR-22', serial:'SC55501',
      provider:'SampleCold', coverageType:'manufacturer', startDate:'2023-03-01', endDate:'2028-03-01', termYears:5,
      registered:true, registrationDate:'2023-03-05', registrationRef:'SAMPLE-REG-003', transferable:'yes', transferFee:0, transferDeadlineDays:90,
      claimPhone:'1-800-555-0104', proofOfPurchase:true, docsAttached:2, room:'Kitchen', notes:'SAMPLE — matches the SAMPLE recall below.' },
    { id:'s-builder', category:'builder', itemName:'SAMPLE — Builder 1/2/10 warranty', brand:'', model:'', serial:'',
      provider:'Sample Builders', coverageType:'builder', startDate:'2024-06-01', endDate:'2034-06-01', termYears:10,
      registered:true, transferable:'yes', transferFee:0, transferDeadlineDays:30,
      claimPhone:'1-800-555-0105', proofOfPurchase:true, docsAttached:5, room:'Whole home',
      exclusions:'Year 1 workmanship, year 2 systems, year 10 structure (sample tiers).', notes:'SAMPLE record.' },
    { id:'s-plan', category:'home-warranty-plan', itemName:'SAMPLE — Home warranty plan', brand:'', model:'', serial:'',
      provider:'Sample Home Plan Co', coverageType:'plan', startDate:'2026-01-01', endDate:'2026-12-31', termYears:1,
      registered:true, transferable:'unknown', serviceFee:85,
      claimPhone:'1-800-555-0106', proofOfPurchase:true, docsAttached:1, room:'Whole home',
      exclusions:'Pre-existing conditions excluded (sample).', notes:'SAMPLE — ends 15 days after SAMPLE_TODAY.' },
    { id:'s-dish', category:'kitchen-appliances', itemName:'SAMPLE — Dishwasher (ended)', brand:'SampleWash', model:'SW-DW-9', serial:'SW111',
      provider:'SampleWash', coverageType:'manufacturer', startDate:'2020-12-01', endDate:'2025-12-01', termYears:5,
      registered:true, transferable:'no', claimPhone:'1-800-555-0107', proofOfPurchase:true, docsAttached:1, room:'Kitchen',
      notes:'SAMPLE — already ended; kept for history.' }
  ];
  var SAMPLE_RECALLS = [
    { id:'s-recall-1', brand:'SampleCold', modelIncludes:'SC-FR', category:'kitchen-appliances',
      title:'SAMPLE RECALL — made-up refrigerator ice-maker recall', date:'2026-11-01',
      remedy:'SAMPLE remedy: maker replaces the ice-maker free' }
  ];
  var api = { SAMPLE_TODAY:SAMPLE_TODAY, SAMPLE_WARRANTIES:SAMPLE_WARRANTIES, SAMPLE_RECALLS:SAMPLE_RECALLS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OrivazWarrantySample = api;
})(typeof window !== 'undefined' ? window : globalThis);
