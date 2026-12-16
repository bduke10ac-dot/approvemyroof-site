// Orivaz cluster 04 — maintenance / warranty / insurance / estate / life modes.
// Pure logic, no network, no Lovable/Supabase dependence. Sample data only.
"use strict";
const DAY=86400000;
const daysUntil=(date,now=new Date())=>Math.ceil((new Date(date)-new Date(now))/DAY);
function reminderStatus(r,now=new Date()){ if(r.done) return "completed"; const d=daysUntil(r.due,now);
  return d<0?"overdue":d<=30?"due-soon":"upcoming"; }
function bucketReminders(list,now=new Date()){ const b={overdue:[],dueSoon:[],upcoming:[],completed:[]};
  for(const r of list){const s=reminderStatus(r,now); b[s==="due-soon"?"dueSoon":s].push(r);} return b; }
const PRESET_REMINDERS=[
 ["Change air filters","HVAC",90],["Test smoke detectors","Safety",180],["Test CO detectors","Safety",180],
 ["Clean gutters","Exterior",180],["Inspect roof","Roof",365],["Inspect attic","Structure",365],
 ["Inspect crawlspace","Structure",365],["Check foundation","Foundation",365],["Flush water heater","Plumbing",365],
 ["HVAC service","HVAC",180],["Pest control","Pest",90],["Termite inspection","Pest",365],
 ["Dryer vent cleaning","Safety",365],["Check sump pump","Plumbing",180],["Check exterior caulking","Exterior",365],
 ["Inspect siding","Exterior",365],["Review insurance policy","Insurance",365],["Review warranties","Warranty",365],
 ["Update home photos","Documentation",365],["Upload new receipts","Documentation",90],
 ["Realtor follow-up","Follow-up",365],["Annual home value review","Financial",365]
].map(([title,category,cadenceDays])=>({title,category,cadenceDays}));
function nextDue(from,cadenceDays){const d=new Date(from);d.setDate(d.getDate()+cadenceDays);return d.toISOString().slice(0,10);}

function warrantyStatus(w,now=new Date()){ const d=daysUntil(w.expires,now);
  if(d<0)return"expired"; if(d<=90)return"expiring-soon"; return"active"; }
function warrantyFlags(w,now=new Date()){return{status:warrantyStatus(w,now),
  needsRegistration:!w.registered, transferable:!!w.transferable,
  transferRequired:!!w.transferable&&!w.transferStarted, daysLeft:daysUntil(w.expires,now)};}
function warrantyHealth(list,now=new Date()){ if(!list.length)return{score:0,active:0,registered:0,transferable:0,expiring:0};
  const active=list.filter(w=>warrantyStatus(w,now)!=="expired").length;
  const registered=list.filter(w=>w.registered).length, transferable=list.filter(w=>w.transferable).length;
  const expiring=list.filter(w=>warrantyStatus(w,now)==="expiring-soon").length;
  const score=Math.round(100*(0.4*active/list.length+0.35*registered/list.length+0.25*transferable/list.length));
  return{score,active,registered,transferable,expiring,total:list.length}; }
const TRANSFER_STEPS=["Register warranty with provider","Confirm transferability with provider",
 "Notify provider at time of sale","Pay any transfer fee","Buyer registers with provider",
 "Confirmation received","Warranty updated in Orivaz","Reminder scheduled"];
function transferStepsFor(w){ return w.transferable?TRANSFER_STEPS:
  ["Inform new owner this warranty does not transfer","Keep paperwork for your records"]; }
const REGISTRATION_STEPS=["Check provider and product details","Open provider registration",
 "Submit owner name, email, and phone","Save confirmation number","Mark as registered in Orivaz"];

function insuranceReview(p){ const notes=[]; const gap=(p.replacementCost||0)-(p.dwellingCoverage||0);
  if(gap>0)notes.push(`Dwelling coverage may be below replacement cost by $${gap.toLocaleString()}.`);
  if(!p.deductible)notes.push("Deductible not on file.");
  if(!p.carrier)notes.push("Carrier not recorded.");
  if(p.premium&&p.dwellingCoverage&&p.premium/p.dwellingCoverage>0.01)
    notes.push("Premium-to-coverage ratio is high; consider shopping carriers.");
  notes.push("Add water backup, service line, and equipment breakdown endorsements if not present.");
  const score=Math.max(0,100-(gap>0?30:0)-(!p.deductible?15:0)-(!p.carrier?15:0)-(!p.renewalDate?10:0));
  return{gap:Math.max(0,gap),notes,score,ready:score>=80}; }

function contractorScore(c){ const q=(c.quality||0)/5*50, on=(c.onTimeRate||0)/100*30,
  jobs=Math.min(20,(c.jobsCompleted||0)*2), penalty=Math.min(30,(c.complaints||0)*10);
  return Math.max(0,Math.min(100,Math.round(q+on+jobs-penalty))); }
function rankContractors(list){return[...list].map(c=>({...c,score:contractorScore(c)}))
  .sort((a,b)=>b.score-a.score);}

const MARKETPLACE_RULES=[
 {category:"HVAC",test:h=>h.hvacAge>=15,why:"HVAC system nearing end of expected lifespan.",urgency:"soon",low:4500,high:12000},
 {category:"Plumbing",test:h=>h.waterHeaterAge>=10,why:"Water heater approaching replacement window.",urgency:"soon",low:1200,high:3500},
 {category:"Termite inspection",test:h=>h.termiteYears>=1,why:"Yearly termite check protects wood framing.",urgency:"routine",low:75,high:250},
 {category:"Insurance agents",test:h=>h.insuranceReviewYears>=1,why:"Annual policy review keeps coverage aligned with home value.",urgency:"routine",low:0,high:0},
 {category:"Roofing",test:h=>h.roofAge>=18,why:"Roof is in its later years; plan ahead before leaks.",urgency:"plan",low:9000,high:22000},
 {category:"Home inspectors",test:h=>h.yearsSinceInspection>=5,why:"A fresh inspection catches small problems early.",urgency:"routine",low:300,high:600}];
function marketplaceRecommendations(home){return MARKETPLACE_RULES.filter(r=>r.test(home))
  .map(({category,why,urgency,low,high})=>({category,why,urgency,costLow:low,costHigh:high,status:"suggested"}));}

const GOV_CHECKLIST=["Permit on file for scope of work","Licensed contractor verified",
 "Engineering stamp if structural","Setbacks and easements respected","Egress requirements met",
 "Electrical panel compliant","Plumbing rough-in inspected","Insulation R-value documented",
 "Final inspection scheduled"];
function checklistProgress(items){ if(!items.length)return{done:0,total:0,pct:0};
  const done=items.filter(i=>i.done||i===true).length;
  return{done,total:items.length,pct:Math.round(100*done/items.length)}; }

const ESTATE_DOC_TYPES=["Will","Living trust","Title document","Mortgage document","Home insurance policy",
 "Property tax record","Closing document","Power of attorney","Medical power of attorney","Healthcare directive",
 "Beneficiary document","Trust document","Probate document","Safe deposit box info","Digital asset instructions",
 "Property survey","HOA document","Utility account info"];
const ESTATE_READINESS=["Will uploaded","Living trust uploaded","Property deed uploaded","Title documents uploaded",
 "Mortgage information saved","Home insurance policy saved","Power of attorney uploaded",
 "Medical power of attorney uploaded","Healthcare directive uploaded","Beneficiaries documented",
 "Emergency contacts added","Attorney contact added","Tax advisor contact added",
 "Property transfer instructions completed","Digital vault completed","Annual estate review completed"];
const PROBATE_TASKS=["Notify attorney","Notify mortgage company","Notify home insurance carrier","Notify HOA",
 "Notify utility companies","Notify property tax office","Review will / trust","Locate deed / title documents",
 "Review mortgage balance","Secure property","Continue insurance coverage","Transfer utilities if needed",
 "Schedule property inspection","Review maintenance needs"];
const ACCESS_LEVELS=["View only","Emergency access","Property manager access","Legal document access",
 "Insurance access","Maintenance history access","Contractor contact access","Full estate administrator"];
function estateReadiness(doneLabels){const p=checklistProgress(ESTATE_READINESS.map(l=>({done:doneLabels.includes(l)})));
  return{...p,missing:ESTATE_READINESS.filter(l=>!doneLabels.includes(l))};}

const VACATION_PRE=["Test smoke detectors","Test carbon monoxide detectors","Set thermostat",
 "Shut off main water valve (if appropriate)","Check sump pump","Empty trash","Clean refrigerator of perishables",
 "Unplug small appliances","Lock all windows","Lock all doors","Close garage door","Secure valuables",
 "Pause mail / package delivery","Set lighting timers","Adjust irrigation schedule","Secure outdoor furniture",
 "Check weather forecast","Photograph exterior property condition","Photograph roof, siding, windows, doors, yard",
 "Upload photos to Orivaz","Notify trusted contact","Confirm security system is active"];
const VACATION_WHILE=["Severe weather alerts","Freeze warnings","Heat warnings","Water leak detector alerts",
 "Security system reminders","Package delivery reminders","Sump pump check reminder","Neighbor check-in reminder"];
const VACATION_RETURN=["Inspect exterior","Inspect roof from ground","Check ceilings for leaks","Check under sinks",
 "Check water heater","Turn water back on (if shut off)","Reset thermostat","Restart irrigation",
 "Check refrigerator / freezer","Review security alerts","Upload any damage photos",
 "Schedule contractor inspection if needed"];
const VACATION_SERVICES=["Vacation property check","Seasonal inspection","Storm inspection","Maintenance visit",
 "Roof inspection","HVAC inspection","Plumbing leak inspection"];

const EMERGENCY_CATEGORIES=["Storm Damage","Water Leak","Roof Leak","Hail Damage","Wind Damage","Hurricane",
 "Frozen Pipe","Electrical Hazard","Tree Damage","Mold Concern","Structural Concern"];
const EMERGENCY_CHECKLIST=["Capture current photos","Upload damage videos","Save date and time of incident",
 "Pull weather event history","Save NOAA/storm report references","Save insurance policy",
 "Start claim checklist","Contact emergency contractor","Document temporary repairs","Track expenses",
 "Create insurance claim packet","Export PDF report"];

const DISASTER_CATEGORIES=["Home documents","Personal property","Insurance","Legal documents",
 "Financial documents","Emergency contacts","Recovery checklist"];
function inventoryValue(docs){return docs.reduce((s,d)=>s+(+d.value||0),0);}

const CERT_CRITERIA=["Ownership data is verified","Major documents uploaded","Contractors verified",
 "Permits matched","Warranties verified","Maintenance current","Insurance readiness reviewed",
 "AI has reviewed the property file","Photos attached","Safety checklist completed"];
function certification(doneLabels){const p=checklistProgress(CERT_CRITERIA.map(l=>({done:doneLabels.includes(l)})));
  return{...p,eligible:p.pct===100,missing:CERT_CRITERIA.filter(l=>!doneLabels.includes(l))};}

function shareLinkState(link,now=new Date()){ if(!link||link.revoked)return"revoked";
  return daysUntil(link.expires,now)>=0?"active":"expired"; }
function trustScore(parts){ // parts: 0-100 each
  const w={ownership:.2,documents:.2,warranties:.15,maintenance:.15,contractors:.1,permits:.1,insurance:.1};
  return Math.round(Object.entries(w).reduce((s,[k,wt])=>s+(parts[k]||0)*wt,0)); }
function notificationPrefs(){return["Push notifications","Maintenance reminders","Warranty expirations",
 "Insurance reviews","Storm prep & recovery","Safety (smoke, CO, fire ext.)","AI recommendations",
 "Product recalls","Property tax / HOA deadlines"];}
function stormTasks(phase){return phase==="before"
  ?["Secure outdoor furniture","Check gutters and drains","Charge phones and flashlights","Photograph exterior condition","Review insurance policy"]
  :["Photograph any damage","Check roof from the ground","Check ceilings for leaks","Save weather report","Start Emergency Mode if damaged"];}
if(typeof module!=="undefined")module.exports={daysUntil,reminderStatus,bucketReminders,PRESET_REMINDERS,nextDue,
 warrantyStatus,warrantyFlags,warrantyHealth,TRANSFER_STEPS,transferStepsFor,REGISTRATION_STEPS,insuranceReview,
 contractorScore,rankContractors,marketplaceRecommendations,GOV_CHECKLIST,checklistProgress,ESTATE_DOC_TYPES,
 ESTATE_READINESS,PROBATE_TASKS,ACCESS_LEVELS,estateReadiness,VACATION_PRE,VACATION_WHILE,VACATION_RETURN,
 VACATION_SERVICES,EMERGENCY_CATEGORIES,EMERGENCY_CHECKLIST,DISASTER_CATEGORIES,inventoryValue,CERT_CRITERIA,
 certification,shareLinkState,trustScore,notificationPrefs,stormTasks};
