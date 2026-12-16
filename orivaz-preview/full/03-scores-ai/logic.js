// Orivaz cluster 03 — scores / intelligence / AI. Owned, deterministic, no network.
// Formulas ported from Lovable codebase: src/lib/confidenceScore.ts, healthScore.ts,
// riskScores.ts and supabase/functions/{compute-property-health,compute-risk-score,
// compute-insurance-readiness,compute-value-protection,forecast-future-costs}.
// Where Lovable called its AI gateway, this returns template text labeled as a stub.
// All functions accept an injected `now` (ms epoch) so results are reproducible.
"use strict";
const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
const round=Math.round;
const yearsBetween=(from,now)=>from==null?null:(now-new Date(from).getTime())/(365.25*24*3600*1000);
const gradeFor=s=>s>=90?"A":s>=80?"B":s>=70?"C":s>=60?"D":"F";
const AI_STUB="Local deterministic summary — no AI model was called. Connect an owned model/provider to replace this stub.";

/* ---------- HomeConfidenceScore (15 categories, equal weight) ---------- */
const CONFIDENCE_CATEGORIES=[
 {key:"roof",label:"Roof condition",systems:["Roof"]},
 {key:"hvac",label:"HVAC condition",systems:["HVAC","Furnace","AC"]},
 {key:"plumbing",label:"Plumbing condition",systems:["Plumbing","Water Heater"]},
 {key:"electrical",label:"Electrical condition",systems:["Electrical"]},
 {key:"foundation",label:"Foundation condition",systems:["Foundation"]},
 {key:"insurance",label:"Insurance readiness",systems:[]},
 {key:"maintenance",label:"Maintenance compliance",systems:[]},
 {key:"energy",label:"Energy efficiency",systems:["Solar","Insulation","Windows"]},
 {key:"permits",label:"Permit compliance",systems:[]},
 {key:"documentation",label:"Documentation completeness",systems:[]},
 {key:"warranty",label:"Warranty coverage",systems:[]},
 {key:"contractor",label:"Contractor verification",systems:[]},
 {key:"weather",label:"Weather / storm risk",systems:[]},
 {key:"buyer",label:"Buyer confidence",systems:[]},
 {key:"value",label:"Property value protection",systems:[]}];
const confStatus=s=>s>=85?"Excellent":s>=65?"Good":s>=40?"Needs Attention":"Critical";
function scoreSystem(systems,health,now){
  const matched=health.filter(s=>systems.some(sys=>String(s.section).toLowerCase().includes(sys.toLowerCase())));
  if(!matched.length)return{score:35,note:`No ${systems[0]} record on file. Add install date, contractor, and warranty to improve.`};
  let total=0;for(const m of matched){
    if(!m.install_date||!m.lifespan_years){total+=60;continue;}
    const age=(now-new Date(m.install_date).getTime())/(1000*60*60*24*365);
    total+=round(Math.max(0,1-age/m.lifespan_years)*100);}
  return{score:round(total/matched.length),note:`Based on ${matched.length} documented ${systems[0]} record${matched.length>1?"s":""}.`};}
function computeConfidenceScore({records=[],health=[],hasInsurance=false,badgesVerified=0}={},now=Date.now()){
  const cats=CONFIDENCE_CATEGORIES.map(c=>{
    let score=50,explanation="",action="";
    if(c.systems.length){const s=scoreSystem(c.systems,health,now);score=s.score;explanation=s.note;
      action=score<65?`Document or service ${c.systems[0]} to improve this score.`:"Keep records current at each service.";}
    else switch(c.key){
      case "insurance":score=hasInsurance?90:25;
        explanation=hasInsurance?"Active insurance policy on file.":"No insurance policy uploaded.";
        action=hasInsurance?"Review annually before renewal.":"Upload your current homeowners policy.";break;
      case "maintenance":{const recent=records.filter(r=>r.performed_at&&(now-new Date(r.performed_at).getTime())<365*24*3600*1000).length;
        score=Math.min(100,40+recent*8);explanation=`${recent} maintenance record(s) in the last 12 months.`;
        action=recent<4?"Log routine maintenance (filters, gutters, HVAC tune-up).":"Maintenance cadence looks healthy.";break;}
      case "permits":{const p=records.filter(r=>(r.category??"").toLowerCase().includes("permit")).length;
        score=Math.min(100,40+p*15);explanation=`${p} permit record(s) on file.`;
        action=p===0?"Add any historical permits to prove code compliance.":"Keep adding permits for new work.";break;}
      case "documentation":score=Math.min(100,30+records.length*4);
        explanation=`${records.length} total records documented.`;
        action=records.length<10?"Add more documents and photos to strengthen the record.":"Excellent documentation depth.";break;
      case "warranty":{const active=health.filter(s=>s.warranty_expires&&new Date(s.warranty_expires).getTime()>now).length;
        score=Math.min(100,30+active*15);explanation=`${active} active warranty record(s).`;
        action=active===0?"Upload warranty documents from builders, contractors, and appliances.":"Track warranty expiration dates.";break;}
      case "contractor":{const v=records.filter(r=>r.verified).length;
        score=Math.min(100,30+v*8);explanation=`${v} contractor-verified record(s).`;
        action=v<5?"Invite contractors to verify their completed projects.":"Strong verified contractor history.";break;}
      case "weather":score=65;explanation="Regional weather/storm exposure considered.";
        action="Document any storm damage and inspections in the Timeline.";break;
      case "buyer":{const v=records.filter(r=>r.verified).length;
        score=Math.min(100,30+records.length*3+v*5);
        explanation="Based on documentation depth and verification.";
        action="Stronger records build buyer confidence.";break;}
      case "value":score=Math.min(100,40+records.length*3+(hasInsurance?10:0)+badgesVerified*5);
        explanation="Composite of documentation, insurance, and verified badges.";
        action="Each verified record protects long-term value.";break;}
    return{key:c.key,label:c.label,score,status:confStatus(score),explanation,recommended_action:action};});
  const overall=round(cats.reduce((a,c)=>a+c.score,0)/cats.length);
  return{overall,status:overall>=85?"Excellent":overall>=65?"Strong":overall>=40?"Building":"Needs attention",
    categories:cats,
    helping:cats.filter(c=>c.score>=70).slice(0,5),
    hurting:cats.filter(c=>c.score<50).slice(0,5),
    topActions:[...cats].sort((a,b)=>a.score-b.score).slice(0,3)};}

/* ---------- HomeHealth (24 sections) ---------- */
const HEALTH_SECTIONS=["Roof","HVAC","Plumbing","Electrical","Foundation","Windows","Doors","Siding","Gutters","Drainage","Appliances","Attic","Insulation","Crawlspace/Basement","Garage","Driveway","Deck/Patio","Fence","Pool/Spa","Solar","Septic","Well","Irrigation","Security systems"];
function summarizeHealthSections(rows=[],now=Date.now()){
  const byKey=new Map(rows.map(r=>[r.section,r]));
  const sections=HEALTH_SECTIONS.map(name=>{const r=byKey.get(name)||null;
    const age=r?.install_date?+(((now-new Date(r.install_date).getTime())/(1000*60*60*24*365)).toFixed(1)):null;
    const remainingPct=(r?.install_date&&r?.lifespan_years)?clamp(1-age/r.lifespan_years,0,1):null;
    return{name,tracked:!!r,row:r,ageYears:age,remainingPct,
      warrantyActive:r?.warranty_expires?new Date(r.warranty_expires).getTime()>now:null};});
  return{sections,trackedCount:sections.filter(s=>s.tracked).length,total:HEALTH_SECTIONS.length,
    coveragePct:round(sections.filter(s=>s.tracked).length/HEALTH_SECTIONS.length*100)};}

/* ---------- PropertyHealthScore (7 systems) + opportunities ---------- */
const SYSTEM_LIFESPANS={roof:25,hvac:15,water_heater:12,electrical:40,plumbing:60,exterior:30,foundation:80};
const SYSTEM_LABELS={roof:"Roof",hvac:"HVAC",water_heater:"Water heater",electrical:"Electrical panel",plumbing:"Plumbing",exterior:"Exterior",foundation:"Foundation"};
function ageScore(installYear,lifespan,yearBuilt,now){
  const yr=installYear??yearBuilt;if(!yr)return 60;
  const age=Math.max(0,new Date(now).getFullYear()-yr);
  return round(20+Math.max(0,1-age/lifespan)*80);}
function computePropertyHealth({yearBuilt=null,installYears={},risk={}}={},now=Date.now()){
  const scores={
    roof:ageScore(installYears.roof,SYSTEM_LIFESPANS.roof,yearBuilt,now),
    hvac:ageScore(installYears.hvac,SYSTEM_LIFESPANS.hvac,yearBuilt,now),
    water_heater:ageScore(installYears.water_heater,SYSTEM_LIFESPANS.water_heater,yearBuilt,now),
    electrical:ageScore(installYears.electrical,SYSTEM_LIFESPANS.electrical,yearBuilt,now),
    plumbing:ageScore(null,SYSTEM_LIFESPANS.plumbing,yearBuilt,now),
    exterior:ageScore(null,SYSTEM_LIFESPANS.exterior,yearBuilt,now),
    foundation:ageScore(null,SYSTEM_LIFESPANS.foundation,yearBuilt,now)};
  if(risk.hail==="high"||risk.wind==="high")scores.roof=Math.max(20,scores.roof-10);
  if(risk.flood==="high")scores.foundation=Math.max(20,scores.foundation-10);
  const overall=round(Object.values(scores).reduce((a,b)=>a+b,0)/7);
  const strengths=[],risks=[],nextActions=[],opportunities=[];
  for(const[sys,score]of Object.entries(scores)){
    if(score>=80)strengths.push(`${SYSTEM_LABELS[sys]} is in good shape (${score}/100).`);
    else if(score<50){risks.push(`${SYSTEM_LABELS[sys]} scored ${score}/100 — likely nearing end of life.`);
      nextActions.push(`Get a ${SYSTEM_LABELS[sys].toLowerCase()} inspection or quote.`);}
    if(score<65){const remainingPct=(score-20)/80;
      opportunities.push({system:sys,label:SYSTEM_LABELS[sys],score,
        opportunity_type:score<50?"replace_or_repair":"inspect_and_plan",
        urgency:remainingPct<=0.15?"high":remainingPct<=0.4?"medium":"low",
        confidence:installYears[sys]?85:55,
        recommended_action:`Get a ${SYSTEM_LABELS[sys].toLowerCase()} inspection or quote.`,
        rationale:`${SYSTEM_LABELS[sys]} scored ${score}/100 from install-year vs ${SYSTEM_LIFESPANS[sys]}-yr expected lifespan.`});}}
  return{overall,grade:gradeFor(overall),scores,strengths,risks,nextActions,opportunities};}
// Heuristic record-based health (src/lib/healthScore.ts) — used by passport surfaces.
function computeHeuristicHealth(property={},records=[],now=Date.now()){
  const yr=new Date(now).getFullYear();const factors=[];let score=100;
  const recent=re=>records.filter(r=>r.performed_at&&re.test(`${r.category} ${r.title??""} ${r.description??""}`))
    .sort((a,b)=>new Date(b.performed_at)-new Date(a.performed_at))[0]||null;
  const roof=recent(/roof|shingle|reroof/i);
  const roofAge=roof?yearsBetween(roof.performed_at,now):property.year_built?yr-property.year_built:null;
  if(roofAge!=null){const i=roofAge>25?-20:roofAge>15?-10:roofAge>8?-4:2;score+=i;
    factors.push({label:"Roof age",impact:i,detail:roof?`Last roof work ${round(roofAge)}y ago`:`Estimated from year built (${round(roofAge)}y)`});}
  const hvac=recent(/hvac|furnace|a\/c|air condition/i);
  const hvacAge=hvac?yearsBetween(hvac.performed_at,now):property.year_built?yr-property.year_built:null;
  if(hvacAge!=null){const i=hvacAge>18?-12:hvacAge>12?-6:hvacAge>6?-2:2;score+=i;
    factors.push({label:"HVAC age",impact:i,detail:hvac?`Last HVAC service/install ${round(hvacAge)}y ago`:`Estimated (${round(hvacAge)}y)`});}
  const maint=records.filter(r=>["maintenance","repair","inspection"].includes(r.category)&&r.performed_at)
    .sort((a,b)=>new Date(b.performed_at)-new Date(a.performed_at))[0];
  if(maint){const gap=yearsBetween(maint.performed_at,now);const i=gap>2?-8:gap>1.5?-4:3;score+=i;
    factors.push({label:"Maintenance cadence",impact:i,detail:`Most recent maintenance ${gap<1?"<1":round(gap)}y ago`});}
  else if(records.length===0){score-=6;factors.push({label:"Maintenance cadence",impact:-6,detail:"No maintenance records on file"});}
  if(records.length){const ratio=records.filter(r=>r.verified).length/records.length;
    const i=round((ratio-0.5)*10);score+=i;
    factors.push({label:"Verified records",impact:i,detail:`${round(ratio*100)}% of records verified`});}
  const claims=records.filter(r=>/claim|insurance claim|damage/i.test(`${r.category} ${r.title??""} ${r.description??""}`)).length;
  if(claims){const i=-Math.min(12,claims*4);score+=i;
    factors.push({label:"Insurance claims",impact:i,detail:`${claims} claim${claims>1?"s":""} on record`});}
  if(property.year_built){const age=yr-property.year_built;
    const i=age>80?-6:age>50?-3:age>20?-1:1;score+=i;
    factors.push({label:"Home age",impact:i,detail:`Built ${property.year_built} (${age}y)`});}
  score=clamp(round(score));
  return{score,grade:gradeFor(score),factors:factors.sort((a,b)=>Math.abs(b.impact)-Math.abs(a.impact))};}

/* ---------- PropertyRiskScore (7 categories, higher = healthier) ---------- */
const RISK_CATEGORIES=[["structural","Structural"],["weather","Weather"],["insurance","Insurance"],
 ["environmental","Environmental"],["maintenance","Maintenance"],["neighborhood","Neighborhood"],
 ["appreciation","Future Appreciation"]];
const riskBand=s=>s>=80?"low":s>=55?"medium":"high";
function computeRiskScore({yearBuilt=null,recordCount=0,highHazards=0,claimCount=0,neighborhoodScore=null}={},now=Date.now()){
  const age=yearBuilt?new Date(now).getFullYear()-yearBuilt:30;
  const raw={
    structural:clamp(100-age*1.2+recordCount*2,20,100),
    weather:clamp(90-highHazards*15,20,100),
    insurance:clamp(90-claimCount*12-highHazards*8,20,100),
    environmental:clamp(95-highHazards*10,20,100),
    maintenance:clamp(50+recordCount*4,20,100),
    neighborhood:neighborhoodScore??75,
    appreciation:clamp(70+recordCount,20,100)};
  const text={
    structural:[`Home age ${age}y with ${recordCount} documented records.`,"Document any major structural work to improve this score."],
    weather:[`Regional weather exposure with ${highHazards} high-risk hazards nearby.`,"Review roof and storm preparation annually."],
    insurance:[`${claimCount} claims on record affecting insurability.`,"Review policy and consider a wind/hail rider."],
    environmental:["No major environmental flags detected.","Monitor regional advisories."],
    maintenance:[`${recordCount} maintenance records on file.`,"Upload receipts and service records."],
    neighborhood:[`Neighborhood profile (${neighborhoodScore!=null?"provided":"modeled:default"}).`,"Review crime and school trends."],
    appreciation:["Stable appreciation outlook.","Track local comps quarterly."]};
  const categories=RISK_CATEGORIES.map(([key,label])=>({key,label,score:round(raw[key]),
    level:riskBand(raw[key]),summary:text[key][0],action:text[key][1]}));
  const overall=round(categories.reduce((a,c)=>a+c.score,0)/7);
  return{overall,categories,neighborhoodSource:neighborhoodScore!=null?"provided":"modeled:default",
    summary:`Overall risk score ${overall}/100 based on age, records and hazards.`,aiStub:AI_STUB};}

/* ---------- InsuranceReadinessScore (18 factors) ---------- */
const INSURANCE_FACTORS=["roof_age","roof_material","storm_exposure","claim_history","tree_risks",
 "maintenance_documentation","inspection_records","electrical_updates","plumbing_updates","hvac_condition",
 "foundation_condition","fire_safety","smoke_detectors","co_detectors","water_shutoff","security_system",
 "flood_risk","wind_hail_risk"];
const titleize=k=>k.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
function computeInsuranceReadiness({yearBuilt=null,records=[],claimCount=0,overrides={}}={},now=Date.now()){
  const age=yearBuilt?new Date(now).getFullYear()-yearBuilt:30;
  const base={roof_age:Math.max(20,100-age*2),roof_material:70,storm_exposure:65,
    claim_history:Math.max(20,100-claimCount*20),tree_risks:75,
    maintenance_documentation:Math.min(100,40+records.length*5),
    inspection_records:Math.min(100,40+records.filter(r=>/inspection/i.test(r.category??"")).length*15),
    electrical_updates:Math.max(30,100-age*1.5),plumbing_updates:Math.max(30,100-age*1.5),
    hvac_condition:70,foundation_condition:Math.max(40,100-age),fire_safety:70,smoke_detectors:80,
    co_detectors:70,water_shutoff:60,security_system:60,flood_risk:70,wind_hail_risk:65};
  const factors={...base,...overrides};
  const overall=round(INSURANCE_FACTORS.reduce((s,f)=>s+(factors[f]??70),0)/INSURANCE_FACTORS.length);
  const savingsCents=overall>=85?50000:overall>=70?25000:0;
  return{overall,factors:INSURANCE_FACTORS.map(k=>({key:k,label:titleize(k),score:round(factors[k]??70)})),
    premiumSavingsEstimateCents:savingsCents,
    summary:`Insurance readiness score ${overall}/100. Estimated annual premium savings opportunity: $${(savingsCents/100).toFixed(0)}.`,
    documentationChecklist:[
      {label:"Roof age/installation receipt",done:factors.roof_age>=70},
      {label:"Latest inspection report",done:factors.inspection_records>=70},
      {label:"Electrical panel update receipt",done:factors.electrical_updates>=70},
      {label:"Plumbing service records",done:factors.plumbing_updates>=70},
      {label:"Photos of every room/exterior elevation",done:false}],
    claimReadinessChecklist:[
      {label:"Personal property inventory (Disaster Vault)",done:false},
      {label:"Pre-loss photos within last 12 months",done:false},
      {label:"Policy declarations page on file",done:false},
      {label:"Mortgagee/lender contact saved",done:false}],
    questions:["Am I covered for wind/hail with a separate deductible?",
      "Is my dwelling limit keeping up with rebuild costs?",
      "Do I have ordinance-and-law coverage?",
      "Is my roof on ACV or replacement cost basis?",
      "What discounts apply for monitored security or water shutoff?"]};}

/* ---------- HomeValueProtection (11 components) ---------- */
function computeValueProtection({records=[],permitCount=0,insuranceReadiness=null}={}){
  const c={
    maintenance_consistency:Math.min(100,records.length*8),
    documented_repairs:Math.min(100,records.filter(r=>/repair|fix/i.test(r.category??"")).length*15+40),
    verified_contractors:Math.min(100,records.filter(r=>r.verified).length*12+40),
    permitted_work:Math.min(100,permitCount*15+40),
    warranty_tracking:65,
    energy_improvements:Math.min(100,records.filter(r=>/solar|insulat|window|efficient/i.test(r.category??"")).length*25+40),
    safety_upgrades:Math.min(100,records.filter(r=>/smoke|alarm|security|safety/i.test(r.category??"")).length*20+50),
    insurance_readiness:insuranceReadiness??70,
    neighborhood_trends:70,market_comparison:70,
    resale_documentation:Math.min(100,records.length*5+40)};
  const overall=round(Object.values(c).reduce((a,b)=>a+b,0)/11);
  return{overall,components:Object.entries(c).map(([key,score])=>({key,label:titleize(key),score})),
    summary:`Home Value Protection score ${overall}/100 — measures how well you're protecting long-term value.`};}

/* ---------- PropertyValueProtection checklist (12 items) ---------- */
const PROTECTION_ITEMS=[
 {key:"roof_docs",label:"Upload roof documentation",impact:"High"},
 {key:"hvac_warranty",label:"Upload HVAC warranty",impact:"High"},
 {key:"water_heater_warranty",label:"Upload water heater warranty",impact:"Medium"},
 {key:"contractor_invoices",label:"Upload contractor invoices",impact:"High"},
 {key:"before_after_photos",label:"Add before/after photos",impact:"Medium"},
 {key:"permits",label:"Document permits",impact:"High"},
 {key:"inspections",label:"Upload inspection reports",impact:"Medium"},
 {key:"warranties_registered",label:"Register warranties",impact:"Medium"},
 {key:"emergency_contacts",label:"Add emergency contacts",impact:"Low"},
 {key:"ownership_history",label:"Complete ownership history",impact:"Medium"},
 {key:"maintenance_history",label:"Log maintenance history",impact:"Medium"},
 {key:"claims",label:"Document insurance claim history",impact:"Low"}];
function protectionChecklist(doneKeys=[]){
  const done=new Set(doneKeys);
  const items=PROTECTION_ITEMS.map(i=>({...i,done:done.has(i.key)}));
  const completed=items.filter(i=>i.done).length;
  const weight={High:3,Medium:2,Low:1};
  const weighted=round(items.reduce((a,i)=>a+(i.done?weight[i.impact]:0),0)/
    items.reduce((a,i)=>a+weight[i.impact],0)*100);
  return{items,completed,total:items.length,pct:round(completed/items.length*100),weightedPct:weighted};}

/* ---------- FutureCostForecast (15-item catalog) ---------- */
const FORECAST_CATALOG=[
 {item:"Roof replacement",category:"Roof",lifespan:25,low:1200000,high:3500000},
 {item:"HVAC replacement",category:"HVAC",lifespan:18,low:600000,high:1500000},
 {item:"Water heater replacement",category:"Plumbing",lifespan:12,low:100000,high:350000},
 {item:"Appliance replacement",category:"Appliances",lifespan:12,low:80000,high:400000},
 {item:"Window replacement",category:"Windows",lifespan:25,low:800000,high:2500000},
 {item:"Deck maintenance",category:"Exterior",lifespan:3,low:30000,high:150000},
 {item:"Driveway sealing",category:"Exterior",lifespan:3,low:30000,high:90000},
 {item:"Gutter replacement",category:"Exterior",lifespan:20,low:100000,high:300000},
 {item:"Plumbing update",category:"Plumbing",lifespan:50,low:200000,high:1500000},
 {item:"Electrical update",category:"Electrical",lifespan:40,low:200000,high:800000},
 {item:"Foundation inspection",category:"Foundation",lifespan:5,low:20000,high:80000},
 {item:"Pest inspection",category:"Inspection",lifespan:1,low:10000,high:30000},
 {item:"Termite inspection",category:"Inspection",lifespan:1,low:10000,high:40000},
 {item:"Insurance policy review",category:"Insurance",lifespan:1,low:0,high:0},
 {item:"General maintenance reserve",category:"General",lifespan:1,low:100000,high:300000}];
function forecastFutureCosts({yearBuilt=null}={},now=Date.now()){
  const age=yearBuilt?new Date(now).getFullYear()-yearBuilt:25;
  const rows=FORECAST_CATALOG.map(it=>{
    const yearsToReplace=Math.max(1,it.lifespan-(age%it.lifespan));
    return{item:it.item,category:it.category,lifespan:it.lifespan,
      horizonYears:yearsToReplace<=1?1:yearsToReplace<=3?3:yearsToReplace<=5?5:10,
      yearsToReplace,lowCostCents:it.low,highCostCents:it.high,
      urgency:yearsToReplace<=1?"high":yearsToReplace<=3?"medium":"low",
      recommendedTiming:`Within ${yearsToReplace} year${yearsToReplace>1?"s":""}`,
      notes:`Typical lifespan ${it.lifespan}y. Home age ~${age}y.`};});
  const byHorizon={};for(const h of[1,3,5,10]){
    const rs=rows.filter(r=>r.horizonYears===h);
    byHorizon[h]={count:rs.length,lowCents:rs.reduce((a,r)=>a+r.lowCostCents,0),
      highCents:rs.reduce((a,r)=>a+r.highCostCents,0)};}
  return{age,rows:rows.sort((a,b)=>a.horizonYears-b.horizonYears),byHorizon};}

/* ---------- DeferredMaintenance ---------- */
const SEVERITY_RANK={high:3,medium:2,low:1};
function summarizeDeferred(items=[]){
  const open=items.filter(i=>(i.status??"open")==="open")
    .sort((a,b)=>(SEVERITY_RANK[b.severity]??0)-(SEVERITY_RANK[a.severity]??0)||
      (a.urgency_months??99)-(b.urgency_months??99));
  return{open,resolvedCount:items.length-open.length,
    lowTotal:open.reduce((a,i)=>a+(+i.estimated_cost_low||0),0),
    highTotal:open.reduce((a,i)=>a+(+i.estimated_cost_high||0),0),
    dueWithin12mo:open.filter(i=>(i.urgency_months??99)<=12).length};}

/* ---------- ImprovementROI (12 projects, no DB in source) ---------- */
const ROI_PROJECTS=[
 {key:"roof",label:"Roof replacement",cost:[9000,25000],valueLiftPct:4,insuranceSavingsPct:12,energySavingsAnnual:150,warranty:"25–50 yr",resale:"high",docs:["Permit","Manufacturer warranty","Inspection","Photos"]},
 {key:"windows",label:"Windows (whole house)",cost:[12000,30000],valueLiftPct:3,insuranceSavingsPct:4,energySavingsAnnual:400,warranty:"20 yr",resale:"med",docs:["U-factor spec","Permit","Energy rebate paperwork"]},
 {key:"kitchen",label:"Kitchen remodel",cost:[25000,80000],valueLiftPct:7,insuranceSavingsPct:0,energySavingsAnnual:100,warranty:"Varies",resale:"high",docs:["Permits","Designer plans","Receipts"]},
 {key:"bath",label:"Bathroom remodel",cost:[10000,35000],valueLiftPct:4,insuranceSavingsPct:0,energySavingsAnnual:60,warranty:"Varies",resale:"med",docs:["Plumbing permit","Receipts"]},
 {key:"hvac",label:"HVAC replacement",cost:[6000,14000],valueLiftPct:2,insuranceSavingsPct:2,energySavingsAnnual:350,warranty:"10 yr",resale:"med",docs:["Permit","Manual J","Manufacturer warranty"]},
 {key:"solar",label:"Solar PV system",cost:[15000,30000],valueLiftPct:4,insuranceSavingsPct:0,energySavingsAnnual:1500,warranty:"25 yr",resale:"med",docs:["Interconnect agreement","Permit","ITC docs"]},
 {key:"siding",label:"Siding replacement",cost:[10000,30000],valueLiftPct:3,insuranceSavingsPct:5,energySavingsAnnual:80,warranty:"20–40 yr",resale:"med",docs:["Permit","Material warranty"]},
 {key:"flooring",label:"Flooring",cost:[4000,18000],valueLiftPct:2,insuranceSavingsPct:0,energySavingsAnnual:0,warranty:"10–25 yr",resale:"med",docs:["Receipts","Warranty"]},
 {key:"landscape",label:"Landscaping",cost:[3000,20000],valueLiftPct:2,insuranceSavingsPct:0,energySavingsAnnual:0,warranty:"1 yr",resale:"med",docs:["Site plan","Receipts"]},
 {key:"smart",label:"Smart home upgrades",cost:[1000,6000],valueLiftPct:1,insuranceSavingsPct:3,energySavingsAnnual:120,warranty:"1–3 yr",resale:"low",docs:["Device manifest","Receipts"]},
 {key:"insulation",label:"Insulation",cost:[1500,7000],valueLiftPct:1,insuranceSavingsPct:0,energySavingsAnnual:250,warranty:"Lifetime",resale:"low",docs:["R-value report","Receipts"]},
 {key:"gutters",label:"Gutters & guards",cost:[1500,5000],valueLiftPct:1,insuranceSavingsPct:2,energySavingsAnnual:0,warranty:"5–20 yr",resale:"low",docs:["Receipts","Warranty"]}];
function improvementROI(projectKey,{homeValue=350000,annualPremium=1800,years=10}={}){
  const p=ROI_PROJECTS.find(x=>x.key===projectKey)||ROI_PROJECTS[0];
  const midCost=(p.cost[0]+p.cost[1])/2;
  const valueLift=homeValue*p.valueLiftPct/100;
  const insuranceSavings=annualPremium*p.insuranceSavingsPct/100;
  const annualSavings=insuranceSavings+p.energySavingsAnnual;
  const netAtHorizon=valueLift+annualSavings*years-midCost;
  return{project:p,midCost,valueLift,insuranceSavings,annualSavings,
    paybackYears:annualSavings>0?+(midCost/annualSavings).toFixed(1):null,
    roiPct:+(netAtHorizon/midCost*100).toFixed(1),netAtHorizon,years};}

/* ---------- HazardMap / CrimeTimeline / WeatherTimeline ---------- */
const HAZARD_TYPES=["Flood zone","FEMA flood data","Tornado history","Hail history","High wind events",
 "Wildfire zone","Earthquake zone","Sinkhole","Mine subsidence","EPA site","Superfund site",
 "Chemical plant","Pipeline","High-voltage transmission line","Railroad crossing","Airport","Noise exposure zone"];
function summarizeHazards(rows=[]){
  const byLevel={high:0,medium:0,low:0};
  for(const r of rows)if(byLevel[r.risk_level]!=null)byLevel[r.risk_level]++;
  return{rows:[...rows].sort((a,b)=>(SEVERITY_RANK[b.risk_level]??0)-(SEVERITY_RANK[a.risk_level]??0)||
    (a.distance_m??1e12)-(b.distance_m??1e12)),byLevel,highCount:byLevel.high};}
const CRIME_PERIODS=["30d","6mo","12mo","5yr"];
const CRIME_CATEGORIES=["Theft","Vehicle theft","Burglary","Assault","Property crime","Fire incidents","EMS calls"];
function crimeTrend(rows=[]){ // rows: {period,category,count}
  const total=period=>rows.filter(r=>r.period===period).reduce((a,r)=>a+(+r.count||0),0);
  const recent=total("30d")*12,prior=total("12mo");
  const direction=prior===0?"unknown":recent>prior*1.1?"rising":recent<prior*0.9?"falling":"flat";
  const top=[...rows].filter(r=>r.period==="12mo").sort((a,b)=>b.count-a.count)[0]||null;
  return{byPeriod:Object.fromEntries(CRIME_PERIODS.map(p=>[p,total(p)])),direction,
    topCategory:top?top.category:null,
    interpretation:`Crime trend is ${direction} (annualized 30-day count ${recent} vs 12-month ${prior})`+
      (top?`; largest 12-month category is ${top.category} (${top.count}).`:"."),
    aiStub:AI_STUB};}
const WEATHER_TYPES=["Hail","Wind","Tornado","Hurricane","Ice storm","Flood","Wildfire","Earthquake","Drought","Extreme temperature"];
const WEATHER_SEVERITIES=["minor","moderate","severe","catastrophic"];
function summarizeWeather(events=[],now=Date.now()){
  const sorted=[...events].sort((a,b)=>new Date(b.event_date)-new Date(a.event_date));
  const lastYear=sorted.filter(e=>now-new Date(e.event_date).getTime()<365*24*3600*1000);
  const byType={};for(const e of sorted)byType[e.event_type]=(byType[e.event_type]||0)+1;
  return{events:sorted,lastYearCount:lastYear.length,byType,
    severeCount:sorted.filter(e=>["severe","catastrophic"].includes(e.severity)).length};}

/* ---------- NeighborhoodIntelligence (28 sections) / PropertyIntelMap (17 layers) ---------- */
const NEIGHBORHOOD_SECTIONS=["Crime trends","School information","Property tax info","Market comparisons",
 "Recent sales","Weather/storm history","Flood risk","Wildfire risk","Hail/wind/tornado history",
 "Utility providers","Internet providers","Cell coverage","Local officials","Voting info",
 "DMV/city hall distance","Local amenities","Shopping","Hospitals","Fire stations","Police stations",
 "Road construction","Future developments","HOA info","Noise concerns","Air quality","Walkability",
 "Public transportation","Insurance risk factors"];
function summarizeNeighborhood(items=[]){
  const covered=new Set(items.map(i=>i.section_key));
  return{items,savedToReport:items.filter(i=>i.saved_to_report).length,
    coveredCount:NEIGHBORHOOD_SECTIONS.filter(s=>covered.has(s)).length,
    totalSections:NEIGHBORHOOD_SECTIONS.length,
    missing:NEIGHBORHOOD_SECTIONS.filter(s=>!covered.has(s))};}
const INTEL_LAYERS=[
 {id:"hail",label:"Hail history",why:"Repeated hail drives roof claims and premium hikes.",severity:"moderate",source:"NOAA SPC (sample)"},
 {id:"tornado",label:"Tornado activity",why:"Path proximity affects structural and insurance risk.",severity:"low",source:"NOAA SPC (sample)"},
 {id:"flood",label:"Flood zones",why:"FEMA SFHA zones require flood insurance and disclosures.",severity:"moderate",source:"FEMA NFHL (sample)"},
 {id:"wildfire",label:"Wildfire risk",why:"WUI exposure changes coverage availability and pricing.",severity:"low",source:"USFS WHP (sample)"},
 {id:"storm",label:"Storm exposure",why:"Severe wind / hail / tornado density over the last 10 years.",severity:"moderate",source:"NOAA Storm Events (sample)"},
 {id:"roof_age",label:"Roof age heatmap",why:"Older roofs in the area predict shared claim cycles.",severity:"info",source:"Orivaz derived"},
 {id:"home_age",label:"Home age",why:"Block-level build year clusters identify systems near end-of-life.",severity:"info",source:"Parcel records"},
 {id:"permits",label:"Permit activity",why:"Recent permits nearby signal active investment and code updates.",severity:"info",source:"Local permits"},
 {id:"taxes",label:"Property tax history",why:"Trend reveals reassessment risk.",severity:"info",source:"County assessor"},
 {id:"appreciation",label:"Neighborhood appreciation",why:"5-yr value trend for resale planning.",severity:"info",source:"Market comps"},
 {id:"crime",label:"Crime trends",why:"Direction of trend matters more than the single number.",severity:"moderate",source:"Local PD (sample)"},
 {id:"schools",label:"School ratings",why:"Boundary changes can swing resale value.",severity:"info",source:"GreatSchools (sample)"},
 {id:"insurance",label:"Insurance risk",why:"Composite of hazard + claims + roof age.",severity:"moderate",source:"Orivaz derived"},
 {id:"utilities",label:"Utility providers",why:"Electric / gas / water options & reliability.",severity:"info",source:"Local utility"},
 {id:"internet",label:"Internet providers",why:"Fiber availability affects daily life and value.",severity:"info",source:"FCC (sample)"},
 {id:"fema",label:"FEMA zone information",why:"Official flood zone designation drives mandatory coverage.",severity:"moderate",source:"FEMA"},
 {id:"developments",label:"Nearby developments",why:"New construction can shift comps and traffic.",severity:"info",source:"Planning dept (sample)"}];

/* ---------- PropertyIntelligence / PropertyCommandCenter (demo in source) ---------- */
function trueMonthlyCost({mortgage=0,taxAnnual=0,insuranceAnnual=0,utilitiesMonthly=0,maintenanceReserveAnnual=0,hoaMonthly=0}={}){
  const parts={mortgage,tax:taxAnnual/12,insurance:insuranceAnnual/12,utilities:utilitiesMonthly,
    maintenanceReserve:maintenanceReserveAnnual/12,hoa:hoaMonthly};
  return{parts,total:round(Object.values(parts).reduce((a,b)=>a+b,0))};}
function compareHomes(a,b){ // {label,healthScore,riskScore,monthlyCost,deferredTotal}
  const score=h=>h.healthScore+h.riskScore-h.monthlyCost/100-h.deferredTotal/10000;
  const winner=score(a)===score(b)?null:score(a)>score(b)?a.label:b.label;
  return{winner,aScore:+score(a).toFixed(1),bScore:+score(b).toFixed(1)};}
function commandCenterSummary({warranties=[],reminders=[],records=[],contacts=[],inventory=[]}={},now=Date.now()){
  const in90=now+90*24*3600*1000;
  return{
    warrantiesExpiring90d:warranties.filter(w=>w.expires&&new Date(w.expires).getTime()>=now&&new Date(w.expires).getTime()<=in90),
    tuneUpsDue:reminders.filter(r=>r.due_date&&new Date(r.due_date).getTime()<=in90&&(r.status??"open")==="open"),
    missingReceipts:records.filter(r=>!r.receipt_url&&!r.verified).length,
    recordStrength:clamp(round(records.length*4+records.filter(r=>r.verified).length*5)),
    contactsCount:contacts.length,inventoryCount:inventory.length,
    inventoryValue:inventory.reduce((a,i)=>a+(+i.value||0),0)};}

/* ---------- AskPropertyAI (deterministic router, honest stub) ---------- */
const ASK_SUGGESTIONS=["What maintenance is due this month?","What warranties are still active?",
 "When should I replace my roof?","Explain this inspection report.","What documents are missing?",
 "What insurance claims exist?","What should I check before winter?","What systems are near end of life?",
 "Generate a buyer-friendly property summary."];
function askProperty(question,ctx={},now=Date.now()){
  const q=String(question||"").toLowerCase();const sources=[];
  const health=ctx.health?computePropertyHealth(ctx.health,now):null;
  let answer,confidence="low";
  if(/roof/.test(q)&&health){answer=`Roof scores ${health.scores.roof}/100 against a ${SYSTEM_LIFESPANS.roof}-yr expected lifespan. `+
    (health.scores.roof<50?"Plan replacement quotes now.":"No immediate replacement signal; keep inspecting after storms.");
    confidence=ctx.health.installYears?.roof?"high":"medium";sources.push("property_health_scores");}
  else if(/warrant/.test(q)){const active=(ctx.warranties||[]).filter(w=>!w.expires||new Date(w.expires).getTime()>now);
    answer=active.length?`${active.length} active warranties: ${active.map(w=>w.title||w.category).join(", ")}.`:"No active warranties on file.";
    confidence="high";sources.push("warranties");}
  else if(/maintenance|due|winter|check/.test(q)){const due=(ctx.reminders||[]).filter(r=>(r.status??"open")==="open");
    answer=due.length?`${due.length} open reminders: ${due.slice(0,5).map(r=>r.title).join(", ")}.`:"No open maintenance reminders.";
    confidence="high";sources.push("maintenance_reminders");}
  else if(/claim|insurance/.test(q)){answer=`${ctx.claimCount??0} insurance claim(s) on record.`;
    confidence="high";sources.push("insurance_claims");}
  else if(/missing|document/.test(q)){const p=protectionChecklist(ctx.protectionDone||[]);
    const missing=p.items.filter(i=>!i.done);
    answer=missing.length?`Missing: ${missing.map(i=>i.label).join("; ")}.`:"Protection checklist is complete.";
    confidence="high";sources.push("protection_checklist");}
  else if(/end of life|systems|replace/.test(q)&&health){
    const weak=Object.entries(health.scores).filter(([,s])=>s<50).map(([k,s])=>`${SYSTEM_LABELS[k]} (${s})`);
    answer=weak.length?`Near end of life: ${weak.join(", ")}.`:"No system scores below 50.";
    confidence="medium";sources.push("property_health_scores");}
  else if(/buyer|summary|inspection/.test(q)&&health){
    answer=`Health ${health.overall}/100 (grade ${health.grade}). Strengths: ${health.strengths.join(" ")||"none yet"} Risks: ${health.risks.join(" ")||"none flagged"}`;
    confidence="medium";sources.push("property_health_scores");}
  else answer="I can answer from on-file data about: roof, warranties, maintenance due, claims, missing documents, systems near end of life, and a buyer summary.";
  return{question,answer,confidence,sources,aiStub:AI_STUB};}

/* ---------- BuyerDecisionReport / AnnualReport / NegotiationAssistant ---------- */
const BUYER_SECTIONS=[["hidden_risks","Hidden risks"],["expected_maintenance","Expected maintenance"],
 ["negotiation_items","Negotiation items"],["upgrade_opportunities","Upgrade opportunities"],
 ["safety_concerns","Safety concerns"],["weather_risks","Weather risks"],["permit_concerns","Permit concerns"]];
function buyerDecisionReport({health,risk,deferred=[],hazards=[],permitCount=0,recordCount=0}={}){
  const sections={
    hidden_risks:health?health.risks:[],
    expected_maintenance:deferred.map(d=>`${d.system}: ${d.issue} ($${d.estimated_cost_low}–$${d.estimated_cost_high})`),
    negotiation_items:deferred.filter(d=>d.severity==="high").map(d=>`Credit or repair: ${d.issue}`),
    upgrade_opportunities:health?health.opportunities.map(o=>o.recommended_action):[],
    safety_concerns:hazards.filter(h=>h.risk_level==="high").map(h=>h.label||h.hazard_type),
    weather_risks:hazards.filter(h=>/hail|wind|tornado|flood|storm/i.test(h.hazard_type)).map(h=>`${h.hazard_type} (${h.risk_level})`),
    permit_concerns:permitCount===0?["No permits on file — verify past work was permitted."]:[]};
  const deferredTotal=deferred.reduce((a,d)=>a+((+d.estimated_cost_low||0)+(+d.estimated_cost_high||0))/2,0);
  const verdict=!health?"Insufficient data":health.overall>=75&&deferredTotal<10000?"Proceed — strong documented condition":
    health.overall>=55?"Proceed with negotiation — price the deferred items":"Caution — budget for near-term system work";
  return{recommendation:verdict,sections:BUYER_SECTIONS.map(([key,label])=>({key,label,items:sections[key]})),
    insuranceOutlook:risk?`Insurance category ${risk.categories.find(c=>c.key==="insurance").score}/100.`:"Not computed.",
    longTermOutlook:health?`Health ${health.overall}/100; ${recordCount} records support resale documentation.`:"Not computed.",
    neighborhoodOverview:risk?`Neighborhood category ${risk.categories.find(c=>c.key==="neighborhood").score}/100 (${risk.neighborhoodSource}).`:"Not computed.",
    estimatedAnnualOwnershipCost:round(deferredTotal/5)+3000,aiStub:AI_STUB};}
function annualReport({records=[],weather=[],permits=[],reminders=[]}={},now=Date.now()){
  const yrAgo=now-365*24*3600*1000;
  const inYear=d=>d&&new Date(d).getTime()>=yrAgo;
  const recs=records.filter(r=>inYear(r.performed_at));
  const done=reminders.filter(r=>r.status==="completed"&&inYear(r.completed_at||r.due_date));
  const missed=reminders.filter(r=>(r.status??"open")==="open"&&r.due_date&&new Date(r.due_date).getTime()<now);
  const spend=recs.reduce((a,r)=>a+(+r.cost||0),0);
  return{recordsAdded:recs.length,spend,storms:weather.filter(e=>inYear(e.event_date)).length,
    permits:permits.filter(p=>inYear(p.issued_date)).length,done,missed,
    summary:`${recs.length} records added, $${spend.toLocaleString()} documented spend, `+
      `${weather.filter(e=>inYear(e.event_date)).length} weather events, ${done.length} maintenance items completed, ${missed.length} overdue.`,
    aiStub:AI_STUB};}
function negotiationReport({title="",listPrice=0,inspectionSummary="",sellerDisclosures="",
    repairEstimates="",appraisalSummary="",insuranceQuote="",deferred=[]}={}){
  const repairTotal=deferred.reduce((a,d)=>a+((+d.estimated_cost_low||0)+(+d.estimated_cost_high||0))/2,0);
  const points=[];
  for(const d of deferred.filter(d=>d.severity==="high"))
    points.push({type:"repair",text:`${d.system}: ${d.issue} — ask seller credit $${round(((+d.estimated_cost_low||0)+(+d.estimated_cost_high||0))/2).toLocaleString()}.`});
  if(/roof|hvac|foundation|electrical|plumbing/i.test(inspectionSummary))
    points.push({type:"safety/code",text:"Inspection flags major systems — request licensed-contractor quotes before removing contingencies."});
  if(insuranceQuote)points.push({type:"insurance",text:`Insurance concern on file: ${insuranceQuote}`});
  if(appraisalSummary)points.push({type:"appraisal",text:`Appraisal note: ${appraisalSummary}`});
  if(sellerDisclosures)points.push({type:"disclosure",text:"Cross-check disclosures against permits and claim history."});
  const suggestedOffer=listPrice?round(listPrice-repairTotal):null;
  return{title:title||"Negotiation report",listPrice,repairTotal:round(repairTotal),suggestedOffer,
    points,talkingPoints:points.map(p=>p.text),
    summary:suggestedOffer?`List $${listPrice.toLocaleString()} minus $${round(repairTotal).toLocaleString()} documented deferred work suggests opening near $${suggestedOffer.toLocaleString()}.`:"Add list price and deferred items to price the ask.",
    aiStub:AI_STUB};}

/* ---------- RegionalEducation ---------- */
const REGIONS={south:["TX","LA","MS","AL","GA","FL","SC","NC","TN","AR","OK"],
 north:["ME","VT","NH","MA","CT","RI","NY","PA","NJ","OH","MI","WI","MN","IL","IN","ND","SD"],
 west:["CA","OR","WA","NV","AZ","UT","CO","NM","ID","MT","WY","AK","HI"]};
const REGIONAL_CONTENT={
 south:[{topic:"Termite risk",inspection:"Annual termite inspection",insurance:"Most policies exclude termite damage",education:"High humidity accelerates wood-destroying organisms."},
  {topic:"Hurricane prep",inspection:"Wind-mitigation inspection",insurance:"Wind/hail deductible separate",education:"Document pre-storm condition with photos every year."},
  {topic:"HVAC strain",inspection:"Bi-annual HVAC service",insurance:"Mechanical breakdown often optional",education:"Constant cooling demand shortens compressor life."},
  {topic:"Flood zones",inspection:"Confirm FEMA flood zone",insurance:"Standard policies exclude flood",education:"Consider NFIP or private flood coverage."}],
 north:[{topic:"Ice dams",inspection:"Roof and attic ventilation inspection",insurance:"Ice-dam damage may be limited",education:"Adequate insulation prevents melt-and-refreeze cycles."},
  {topic:"Boilers",inspection:"Annual boiler service",insurance:"Mechanical breakdown rider",education:"Bleed radiators annually; check pressure monthly."},
  {topic:"Snow load",inspection:"Structural snow-load review for older homes",insurance:"Collapse coverage check",education:"Heavy wet snow exceeds typical load limits."},
  {topic:"Freeze risk",inspection:"Insulate pipes, install freeze sensors",insurance:"Water damage may exclude freeze if heat off",education:"Keep heat above 55°F when away."}],
 west:[{topic:"Wildfire",inspection:"Defensible space audit",insurance:"Many carriers restrict in WUI zones",education:"Clear 30 ft of vegetation; ember-resistant vents."},
  {topic:"Earthquake",inspection:"Foundation bolting review",insurance:"Separate earthquake policy",education:"Strap water heater; secure tall furniture."},
  {topic:"Drought",inspection:"Drip irrigation audit",insurance:"Water restrictions affect landscaping coverage",education:"Mulch deeply; convert lawn to xeriscape."},
  {topic:"Solar",inspection:"Annual solar production check",insurance:"Notify carrier of solar install",education:"Track inverter warranties; clean panels yearly."}],
 central:[{topic:"Tornadoes",inspection:"Safe-room or basement shelter check",insurance:"Wind damage typically covered",education:"Practice family shelter plan."},
  {topic:"Hail",inspection:"Roof inspection after each season",insurance:"Hail can have separate deductible",education:"Impact-resistant shingles may earn premium discounts."},
  {topic:"Sump pumps",inspection:"Test pump and backup quarterly",insurance:"Water/sewer backup rider",education:"Battery backup pumps prevent basement flooding."},
  {topic:"Freeze/thaw",inspection:"Foundation crack monitoring",insurance:"Foundation movement often excluded",education:"Maintain grading away from foundation."}]};
function regionalEducation(state){
  const s=String(state||"").toUpperCase();
  const region=Object.keys(REGIONS).find(r=>REGIONS[r].includes(s))||"central";
  return{state:s,region,items:REGIONAL_CONTENT[region]};}

const api={AI_STUB,CONFIDENCE_CATEGORIES,computeConfidenceScore,HEALTH_SECTIONS,summarizeHealthSections,
 SYSTEM_LIFESPANS,SYSTEM_LABELS,computePropertyHealth,computeHeuristicHealth,RISK_CATEGORIES,computeRiskScore,
 INSURANCE_FACTORS,computeInsuranceReadiness,computeValueProtection,PROTECTION_ITEMS,protectionChecklist,
 FORECAST_CATALOG,forecastFutureCosts,summarizeDeferred,ROI_PROJECTS,improvementROI,HAZARD_TYPES,
 summarizeHazards,CRIME_PERIODS,CRIME_CATEGORIES,crimeTrend,WEATHER_TYPES,WEATHER_SEVERITIES,summarizeWeather,
 NEIGHBORHOOD_SECTIONS,summarizeNeighborhood,INTEL_LAYERS,trueMonthlyCost,compareHomes,commandCenterSummary,
 ASK_SUGGESTIONS,askProperty,BUYER_SECTIONS,buyerDecisionReport,annualReport,negotiationReport,
 REGIONS,REGIONAL_CONTENT,regionalEducation,gradeFor,titleize};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(typeof window!=="undefined")window.OrivazScores=api;
