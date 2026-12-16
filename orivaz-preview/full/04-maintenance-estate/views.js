// Orivaz cluster 04 views — owned code, no Lovable/Supabase dependence.
// Every screen renders SAMPLE data, clearly labeled. Plain English, young to old.
// Each render fn returns an HTML string; host shell wires [data-action] clicks.
"use strict";
const L = (typeof require !== "undefined") ? require("./logic.js") : window.OrivazLogic04;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SAMPLE_HOME = { id:"sample-1", address:"123 Example Lane (SAMPLE)", city:"Sample Town, TN",
  roofAge:19, hvacAge:16, waterHeaterAge:11, termiteYears:2, insuranceReviewYears:1, yearsSinceInspection:6 };
const SAMPLE_HOMES = [SAMPLE_HOME, { id:"sample-2", address:"45 Demo Drive (SAMPLE)", city:"Sample Town, TN" }];
const now = new Date();
const iso = d => { const x=new Date(now); x.setDate(x.getDate()+d); return x.toISOString().slice(0,10); };
const REMINDERS = [
  {title:"Change air filters",category:"HVAC",due:iso(-6)},{title:"Test smoke detectors",category:"Safety",due:iso(9)},
  {title:"Clean gutters",category:"Exterior",due:iso(21)},{title:"Flush water heater",category:"Plumbing",due:iso(74)},
  {title:"Review insurance policy",category:"Insurance",due:iso(120)},{title:"HVAC service",category:"HVAC",due:iso(-20),done:true}];
const WARRANTIES = [
  {product:"Sample Roof Shingles",category:"Roof",provider:"Sample Roofing Co.",expires:iso(2400),registered:true,transferable:true,installer:"Sample Installer",installed:iso(-700)},
  {product:"Sample HVAC System",category:"HVAC",provider:"Sample Air Co.",expires:iso(45),registered:false,transferable:true,installer:"Sample Installer",installed:iso(-1800)},
  {product:"Sample Water Heater",category:"Plumbing",provider:"Sample Plumbing Co.",expires:iso(-30),registered:true,transferable:false,installer:"Sample Installer",installed:iso(-2200)},
  {product:"Sample Windows",category:"Windows",provider:"Sample Window Co.",expires:iso(1500),registered:true,transferable:true,transferStarted:true,installer:"Sample Installer",installed:iso(-400)}];
const CONTRACTORS = [
  {name:"Sample Roofing Co.",trade:"Roofing",quality:5,onTimeRate:95,jobsCompleted:14,complaints:0,notes:"Sample notes"},
  {name:"Sample Air Co.",trade:"HVAC",quality:4,onTimeRate:88,jobsCompleted:9,complaints:1,notes:"Sample notes"},
  {name:"Sample Plumbing Co.",trade:"Plumbing",quality:3,onTimeRate:70,jobsCompleted:4,complaints:2,notes:"Sample notes"}];
const POLICY = {carrier:"Sample Insurance Co. (SAMPLE)",policyNumber:"SAMPLE-0000",dwellingCoverage:320000,
  replacementCost:365000,deductible:2500,premium:2100,renewalDate:iso(150)};
const banner = `<p class="sample-banner" role="note">SAMPLE DATA — this is a preview with made-up examples. Nothing here is a real home, policy, or person.</p>`;
const head = (title, sub) => `${banner}<header class="page-head"><a href="#/property/sample-1" data-action="back">← Back to property</a>
  <h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p><p class="home-line">${esc(SAMPLE_HOME.address)} · ${esc(SAMPLE_HOME.city)}</p></header>`;
const card = (title, body) => `<section class="card"><h2>${esc(title)}</h2>${body}</section>`;
const list = items => `<ul class="plain-list">${items.map(i=>`<li>${i}</li>`).join("")}</ul>`;
const checks = (items, done=[]) => `<ul class="check-list">${items.map((i,idx)=>
  `<li><label><input type="checkbox" data-action="toggle-check" data-idx="${idx}" ${done.includes(i)?"checked":""}> ${esc(i)}</label></li>`).join("")}</ul>`;
const field = (label, type="text", val="") => `<label class="field">${esc(label)}<input type="${type}" value="${esc(val)}" placeholder="Sample"></label>`;
const btn = (label, action) => `<button type="button" data-action="${esc(action)}">${esc(label)}</button>`;
const badge = t => `<span class="badge">${esc(t)}</span>`;
const money = n => "$" + Number(n||0).toLocaleString();
const tabs = names => `<nav class="tabs" role="tablist">${names.map((n,i)=>
  `<button type="button" role="tab" data-action="tab" data-tab="${esc(n)}" aria-selected="${i===0}">${esc(n)}</button>`).join("")}</nav>`;
const empty = msg => `<p class="empty">${esc(msg)}</p>`;

/* 1 ─ MaintenanceCenter (/property/:id/maintenance, 649 LOC source) */
function MaintenanceCenter(){
  const b = L.bucketReminders(REMINDERS, now), wh = L.warrantyHealth(WARRANTIES, now), ins = L.insuranceReview(POLICY);
  const row = r => `<li><strong>${esc(r.title)}</strong> ${badge(r.category)} <span>Due ${esc(r.due)}</span>
    ${r.done?"":btn("Mark complete","complete-reminder")}</li>`;
  return head("Maintenance Center","Everything due, overdue, and coming up for this home — in one calm place.")
  + tabs(["Overdue","Upcoming","Calendar","Warranties","Insurance","Safety","Utility","Financial","Weather","AI","Notifications","Follow-ups"])
  + card(`Overdue (${b.overdue.length})`, b.overdue.length?list(b.overdue.map(row)):empty("Nothing overdue. You're on top of every scheduled task. Nice."))
  + card(`Due soon (${b.dueSoon.length})`, list(b.dueSoon.map(row)))
  + card(`Upcoming (${b.upcoming.length})`, list(b.upcoming.map(row)))
  + card(`Completed (${b.completed.length})`, list(b.completed.map(row)))
  + card("Warranty protection", `<p>${wh.active} of ${wh.total} warranties active · ${wh.expiring} expiring soon · health score ${wh.score}/100.</p>${btn("Open Warranty Hub","goto-warranties")}`)
  + card("Insurance readiness", `<p>Score ${ins.score}/100. ${esc(ins.notes[0]||"")}</p>${btn("Insurance review","goto-insurance")}`)
  + card("Storm preparedness", `<h3>Before a storm</h3>${checks(L.stormTasks("before"))}<h3>After a storm</h3>${checks(L.stormTasks("after"))}
      <h3>Regional weather tasks</h3>${list(["Check gutters before heavy rain","Watch for freeze warnings in winter","Inspect siding after high wind"].map(esc))}`)
  + card("Safety Reminder Center", checks(["Test smoke detectors","Test CO detectors","Check fire extinguishers","Review escape plan"]))
  + card("Utility Reminder Center", checks(["Check water heater","Inspect main shutoff valve","Review utility bills for leaks"]))
  + card("Financial Reminder Center", checks(["Property tax deadline","HOA dues","Insurance renewal","Annual home value review"]))
  + card("Vacation Mode", `<p>Going away? Run the leaving-home checklist.</p>${btn("Start Vacation Checklist","goto-vacation")}`)
  + card("Suggested discussion topics", list(["Roof age and next steps","HVAC replacement timing","Insurance coverage gap"].map(esc)))
  + card("AI recommendations", `<p>Sample suggestion: your HVAC is ${SAMPLE_HOME.hvacAge} years old — plan a replacement quote this year.</p>
      <p class="muted">Add more records to unlock predictive insights.</p>`)
  + card("Delivery channels", `<h3>Categories</h3>${checks(L.notificationPrefs(),["Maintenance reminders","Warranty expirations"])}`)
  + card("Contractor follow-ups", list(CONTRACTORS.map(c=>`${esc(c.name)} (${esc(c.trade)}) — sample follow-up due`)))
  + card("Realtor follow-ups", list(["Annual home value review — sample".valueOf()].map(esc)))
  + card("Builder follow-ups", list(["Builder warranty check-in — sample"].map(esc)))
  + `<p>${btn("Add record","add-record")}</p>`;
}

/* 2 ─ MaintenanceReminders (/reminders) */
function MaintenanceReminders(){
  const rows = REMINDERS.map(r=>`<tr><td>${esc(r.title)}</td><td>${esc(r.category)}</td><td>${esc(r.due)}</td>
    <td>${badge(L.reminderStatus(r,now))}</td><td>${btn("Mark complete","complete-reminder")}</td></tr>`).join("");
  return head("Maintenance Reminders","Small jobs, on a schedule, so nothing sneaks up on you.")
  + card("Your reminders", `<table><thead><tr><th>Title</th><th>Category</th><th>Next due</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table>
      <p>${btn("Load defaults","load-defaults")} <span class="muted">Adds ${L.PRESET_REMINDERS.length} starter reminders (filters, detectors, gutters, attic/crawlspace…).</span></p>`)
  + card("Starter presets", list(L.PRESET_REMINDERS.map(p=>`${esc(p.title)} — ${esc(p.category)}, every ${p.cadenceDays} days`)))
  + card("Add a reminder", field("Title")+field("Category")+field("Next due","date")+field("Cadence (days)","number","180")
      + btn("Add","add-reminder")+" "+btn("Save","save-reminder"));
}

/* 3 ─ VacationMode (/vacation, 423 LOC) */
function VacationMode(){
  return head("Vacation Mode","Leave home with peace of mind, and come back to a simple check.")
  + tabs(["Trip","Pre-Departure","While Away","Return Home","Services","Report"])
  + card("Trip details", field("Departure date","date")+field("Return date","date")
      + field("Trusted contact (name & phone)")+field("Pet care notes")+field("Security system notes")
      + btn("Start Vacation Mode","start-vacation"))
  + card("Pre-Departure checklist", checks(L.VACATION_PRE))
  + card("While you're away — alerts", checks(L.VACATION_WHILE,["Severe weather alerts","Freeze warnings"]))
  + card("Return Home checklist", checks(L.VACATION_RETURN)+field("Damage or follow-up notes"))
  + card("Book a service (sample)", list(L.VACATION_SERVICES.map(s=>`${esc(s)} ${btn("Request","request-service")}`)))
  + card("Property Condition Report", `<p>Photos before and after, saved to this home's history.</p>
      ${btn("Upload photos to Vault","upload-photos")} ${btn("Generate report","generate-report")} ${btn("Mark Trip Complete","complete-trip")}
      <p class="muted">Welcome home. Property Condition Report saved to history. (Sample)</p>`);
}

/* 4 ─ EmergencyMode (/emergency) */
function EmergencyMode(){
  return head("Emergency Mode","Something went wrong? Capture it now, while it's fresh. Safety first — call 911 for danger.")
  + card("Activate emergency", field("Category")+list(L.EMERGENCY_CATEGORIES.map(c=>badge(c)))
      + field("Description")+field("Insurance policy #","text",POLICY.policyNumber)
      + field("Weather reference (NOAA event ID)")+btn("Activate Emergency Mode","activate-emergency"))
  + card("Emergency checklist", checks(L.EMERGENCY_CHECKLIST))
  + card("Open incidents (sample)", list([`<strong>Water Leak</strong> — sample incident, ${esc(iso(-2))} ${btn("PDF","export-pdf")} ${btn("Mark resolved","resolve-event")}`]))
  + card("Insurance claim packet", `<p>Photos, timestamps, weather history, and expenses in one packet for your insurer.</p>${btn("Export PDF report","export-pdf")}`);
}

/* 5 ─ DisasterVault (/vault-dr) */
function DisasterVault(){
  const docs=[{title:"Sample deed copy",category:"Home documents",value:0},{title:"Sample TV",category:"Personal property",value:800},
    {title:"Sample sofa",category:"Personal property",value:1500},{title:"Sample insurance policy",category:"Insurance",value:0}];
  return head("Disaster Recovery Vault","Your most important papers and belongings, listed in one safe place.")
  + card("Vault categories", list(L.DISASTER_CATEGORIES.map(esc)))
  + card("Documents & inventory (sample)", list(docs.map(d=>`<strong>${esc(d.title)}</strong> ${badge(d.category)} ${d.value?money(d.value):""} ${btn("Remove","remove-doc")}`))
      + `<p>Personal Property Inventory total: <strong>${money(L.inventoryValue(docs))}</strong> (sample)</p>${btn("Export inventory PDF","export-inventory")}`)
  + card("Add to vault", field("Title")+field("Category")+field("Subcategory")+field("Serial #")
      + field("Value estimate ($)","number")+field("Notes")+field("Attach file/photo","file")+btn("Add to vault","add-doc"))
  + card("Recovery checklist", checks(["Call insurer","Photograph damage","Keep receipts","Contact emergency contractor"]));
}

/* 6 ─ InsuranceReview (/insurance) */
function InsuranceReview(){
  const r=L.insuranceReview(POLICY);
  return head("Insurance Review","Is your coverage enough to rebuild? A plain-English check.")
  + card("Policy details (sample)", field("Carrier","text",POLICY.carrier)+field("Policy #","text",POLICY.policyNumber)
      + field("Dwelling coverage ($)","number",POLICY.dwellingCoverage)+field("Deductible ($)","number",POLICY.deductible)
      + field("Premium ($/yr)","number",POLICY.premium)+field("Renewal date","date",POLICY.renewalDate)
      + field("Notes / summary")+btn("Analyze & save","analyze-insurance"))
  + card("What we found (sample)", `<p>Readiness score: <strong>${r.score}/100</strong> · Replacement-cost gap: <strong>${money(r.gap)}</strong></p>`
      + list(r.notes.map(esc))
      + `<p class="muted">Educational only — not insurance advice. Talk to your agent before changing coverage.</p>`);
}

/* 7 ─ ContractorScores (/contractors) */
function ContractorScores(){
  const ranked=L.rankContractors(CONTRACTORS);
  return head("Contractor Scores","Who did good work on this home, remembered for next time.")
  + card("Scorecards (sample)", list(ranked.map(c=>`<strong>${esc(c.name)}</strong> ${badge(c.trade)}
      Score <strong>${c.score}/100</strong> · Quality ${c.quality}/5 · On-time ${c.onTimeRate}% · ${c.jobsCompleted} jobs · ${c.complaints} complaints ${btn("Remove","remove-contractor")}`)))
  + card("Add contractor", field("Name")+field("Trade")+field("Score (0-100)","number")
      + field("Quality rating (1-5)","number")+field("On-time rate %","number")+field("Jobs completed","number")
      + field("Complaints","number")+field("Notes")+btn("Add contractor","add-contractor"));
}

/* 8 ─ Marketplace (/marketplace) */
function Marketplace(){
  const recs=L.marketplaceRecommendations(SAMPLE_HOME);
  return head("Contextual Marketplace","Helpful services for this home's age and needs — only when they make sense.")
  + card("Recommendations (sample)", list(recs.map(r=>`<strong>${esc(r.category)}</strong> ${badge(r.urgency)}
      <br>${esc(r.why)}<br>Typical cost: ${money(r.costLow)}–${money(r.costHigh)} (sample range)
      ${btn("Request quote","request-quote")} ${btn("Save","save-rec")} ${btn("Dismiss","dismiss-rec")}`))
      + btn("Auto-generate","auto-generate"))
  + card("Add manual recommendation", field("Category")+field("Why recommended")+field("Urgency")
      + field("Cost low ($)","number")+field("Cost high ($)","number")+btn("Add","add-rec"))
  + card("Browse categories", list(["Electrical","Foundation","Pest control","Termite inspection","Insurance agents",
      "Home inspectors","Appraisers","Emergency repair","Restoration","Landscaping","Pool service","Septic service","Well service"].map(esc)));
}

/* 9 ─ GovernmentPortal (/gov) */
function GovernmentPortal(){
  const done=L.GOV_CHECKLIST.slice(0,6), p=L.checklistProgress(L.GOV_CHECKLIST.map(i=>({done:done.includes(i)})));
  return head("Government / Permit Portal","Permits and code checks, kept with the home's record.")
  + card("AI Code Compliance Checklist", `<p>${p.done} of ${p.total} done (${p.pct}%) — sample</p>${checks(L.GOV_CHECKLIST,done)}`)
  + card("Permits on file (sample)", list(["Sample roof permit — approved","Sample electrical permit — final inspection scheduled"].map(esc)))
  + card("File new review", field("Link permit")+field("Status")+field("Inspection notes")
      + field("Code concerns (one per line)")+field("Corrections requested (one per line)")+btn("File review","file-review"))
  + card("Reviews (sample)", list([`Sample review — pending ${btn("Approve","approve-review")} ${btn("Reject","reject-review")} ${btn("Remove","remove-review")}`]));
}

/* 10 ─ WarrantyHub (/warranty-hub) */
function WarrantyHub(){
  return head("Warranty Hub","Pick a home to see every warranty that protects it.")
  + card("Choose a home", list(SAMPLE_HOMES.map(h=>`<strong>${esc(h.address)}</strong> · ${esc(h.city)} ${btn("Open warranties","open-warranties")}`)))
  + card("No home yet?", `<p>Find your home to start its warranty record.</p>${btn("Find your home","find-home")} ${btn("Sign in","sign-in")}`);
}
const warrantyCard = w => { const f=L.warrantyFlags(w,now);
  return `<li><strong>${esc(w.product)}</strong> ${badge(w.category)} ${badge(f.status)}
    ${w.transferable?badge("Transferable"):""} ${f.needsRegistration?badge("Missing Reg."):""}
    <br>Provider: ${esc(w.provider)} · Installer: ${esc(w.installer)} · Installed ${esc(w.installed)}
    <br>Expires ${esc(w.expires)} (${f.daysLeft} days remaining)
    <br>${f.needsRegistration?btn("Start Registration","start-registration"):""} ${w.transferable?btn("Start transfer","start-transfer"):""}</li>`; };

/* 11 ─ PropertyWarranties (/warranties, 800 LOC source) */
function PropertyWarranties(){
  const wh=L.warrantyHealth(WARRANTIES,now);
  const groups={Active:WARRANTIES.filter(w=>L.warrantyStatus(w,now)==="active"),
    "Expiring Soon":WARRANTIES.filter(w=>L.warrantyStatus(w,now)==="expiring-soon"),
    "Needs Registration":WARRANTIES.filter(w=>!w.registered),
    "Transfer Required":WARRANTIES.filter(w=>w.transferable&&!w.transferStarted)};
  return head("Warranty Hub","Manage every warranty for this home.")
  + card("At a glance (sample)", `<p>Health score <strong>${wh.score}/100</strong> · ${wh.active} active · ${wh.registered} registered · ${wh.transferable} transferable · ${wh.expiring} expiring soon</p>
      ${btn("Annual Checkup","annual-checkup")} ${btn("Ask AI","ask-ai")} ${btn("Add warranty","add-warranty")}`)
  + Object.entries(groups).map(([g,ws])=>card(`${g} (${ws.length})`, ws.length?list(ws.map(warrantyCard)):empty("None right now."))).join("")
  + card("All warranties", list(WARRANTIES.map(warrantyCard)))
  + card("Recommendations", list(["Register the sample HVAC warranty before it expires","Confirm roof warranty transfer terms before selling"].map(esc)))
  + card("Add warranty", ["Product name","Model number","Serial number","Install date","Purchase date","Warranty start",
      "Expiration date","Transfer deadline (days)","Provider phone","Provider email","Provider website","Claim phone",
      "Claim website","Installer / contractor","Installer phone","Claim instructions","Transfer instructions"]
      .map(f=>field(f)).join("") + checks(["Registered with provider","Transferable on sale"]) + btn("Save warranty","save-warranty"))
  + card("Registration walkthrough", `<p>Step 1 of 3</p>${list(L.REGISTRATION_STEPS.map(esc))}
      ${field("Owner name")}${field("Owner email","email")}${field("Owner phone","tel")}
      ${btn("Back","reg-back")} ${btn("Continue","reg-next")} ${btn("Open provider registration","open-provider")}
      ${btn("Mark submitted","mark-submitted")} ${btn("Mark registered","mark-registered")}`)
  + card("Transfer walkthrough", field("Seller name")+field("Seller email","email")+field("Buyer name")
      + field("Buyer email","email")+field("Closing date","date")+field("Property address")
      + checks(["Transfer fee paid","Buyer registered","Confirmation received","Warranty updated in Orivaz","Reminder scheduled"])
      + btn("Complete transfer","complete-transfer")
      + `<p class="muted">Sample outcome: “Transfer package ready — Buyer is now protected.”</p>`);
}

/* 12 ─ WarrantyPassport (/warranty-passport) */
function WarrantyPassport(){
  const wh=L.warrantyHealth(WARRANTIES,now);
  return head("Warranty Passport","One shareable page proving this home's warranty coverage.")
  + card("Passport summary (sample)", `<p>Health Score <strong>${wh.score}/100</strong></p>
      ${list([`Active Warranties: ${wh.active}`,`Registered: ${wh.registered}`,`Transferable: ${wh.transferable}`].map(esc))}
      ${btn("Print / Save PDF","print")} ${btn("Download package","download-package")} ${btn("Share link","share-link")}`)
  + card("Warranties", list(WARRANTIES.map(warrantyCard)))
  + card("Registration history", list(["Sample Roof Shingles — registered (sample)","Sample Windows — registered (sample)"].map(esc)))
  + card("Transfer history", list(["Sample Windows — transfer started to new owner (sample)"].map(esc)));
}

/* 13 ─ WarrantyTransferCenter (/warranty-transfer) */
function WarrantyTransferCenter(){
  const active=WARRANTIES.filter(w=>L.warrantyStatus(w,now)!=="expired");
  return head("Warranty Transfer Center","Selling? Make sure buyers keep the protection you paid for.")
  + card(`Active Warranties · ${active.length}`, list(active.map(w=>`<strong>${esc(w.product)}</strong>
      ${badge(w.transferable?"Transferable":"Not transferable")} ${badge(w.registered?"Registered":"Not registered")}
      ${list(L.transferStepsFor(w).map(esc))}`)))
  + card("Good to know", `<p>Warranty transfer automation coming soon. For now, follow the steps above and keep confirmations here.</p>`);
}

/* 14 ─ EstatePlanning (/estate, 761 LOC source) */
function EstatePlanning(){
  const done=L.ESTATE_READINESS.slice(0,9), r=L.estateReadiness(done);
  return head("Estate & Legacy Planning","If something happens to you, your family can find everything for this home.")
  + tabs(["Overview","Documents","Contacts","Incapacity","Legal","Probate","Reviews","Assistant"])
  + card("Estate Readiness Checklist", `<p>${r.done} of ${r.total} done (${r.pct}%) — sample</p>${checks(L.ESTATE_READINESS,done)}
      <p>Still missing: ${r.missing.map(esc).join(", ")}</p>${btn("Export packet","export-packet")}`)
  + card("Documents", list(L.ESTATE_DOC_TYPES.map(t=>`${esc(t)} ${badge(done.some(d=>d.toLowerCase().includes(t.split(" ")[0].toLowerCase()))?"On file (sample)":"Missing")}`))
      + field("Document name")+field("Type")+field("File","file")+field("Notes")+btn("Add document","add-estate-doc"))
  + card("Trusted contacts (sample)", list([`<strong>Sample Contact</strong> — Family · View only ${btn("Send invitation","invite-contact")} ${btn("Remove","remove-contact")}`])
      + field("Name")+field("Relationship")+field("Email","email")+field("Phone","tel")+field("Permission level")
      + list(L.ACCESS_LEVELS.map(esc)) + btn("Add contact","add-contact"))
  + card("Medical Incapacity Planning", checks(["Medical power of attorney uploaded","Healthcare directive uploaded","Emergency contacts added"])
      + field("Notes"))
  + card("Legal professionals (sample)", list(["Sample Attorney — estate law (sample)","Sample Tax Advisor (sample)"].map(esc))
      + field("Name")+field("Email","email")+field("Phone","tel")+btn("Add professional","add-legal"))
  + card("Death & Probate Checklist", checks(L.PROBATE_TASKS))
  + card("Annual Estate Review Reminders", field("Review date","date")+btn("Mark reviewed","mark-reviewed"))
  + card("Estate assistant (sample)", `<p>Ask a plain-English question, e.g. “What documents am I missing?”</p>
      ${field("Your question")}${btn("Send","ask-estate-ai")}
      <p class="muted">Educational only — not legal advice. Work with a licensed attorney for your plan.</p>`);
}

/* 15 ─ EstatePlanningHub (/estate-planning) */
function EstatePlanningHub(){
  return head("Estate & Legacy Planning","Choose a home to open its estate and legacy plan.")
  + card("Choose a home", list(SAMPLE_HOMES.map(h=>`<strong>${esc(h.address)}</strong> · ${esc(h.city)} ${btn("Open","open-estate")}`)))
  + card("New here?", btn("Sign in","sign-in"));
}

/* 16 ─ EstateVault (/estate-vault) */
function EstateVault(){
  return head("Estate Vault","Who to call, who inherits, and how you'd like this home handled.")
  + card("Emergency Contact", field("Name")+field("Phone","tel")+field("Email","email"))
  + card("Estate Planning", field("Beneficiary notes")+field("Transfer instructions")
      + field("Preferred attorney (name & contact)")
      + `<p class="muted">Who should inherit or be notified about this property. How you'd like the property handled if you can't manage it.</p>`)
  + card("Medical Emergency", field("Medical emergency notes")
      + `<p class="muted">Allergies, conditions, who to call. Not a substitute for medical alert systems.</p>`)
  + `<p>${btn("Save Vault","save-vault")}</p>`;
}

/* 17 ─ OwnershipPassport (/passport — first declaration, wins) */
function OwnershipPassport(){
  const link={expires:iso(30),revoked:false};
  return head("Ownership Passport","Proof of ownership history you can share safely for 30 days.")
  + card(esc(SAMPLE_HOME.address), `<p>Sample ownership record · Share link: <strong>${esc(L.shareLinkState(link,now))}</strong> until ${esc(link.expires)}</p>
      ${field("Limited access link","text","https://example.invalid/sample-link")}
      ${btn("Generate 30-day link","generate-link")} ${btn("Revoke","revoke-link")} ${btn("Export passport PDF","export-passport")}`)
  + card("Transfer ownership", field("Transfer to new owner (email)","email")+btn("Request transfer","request-transfer")
      + `<p class="muted">The new owner confirms before anything changes hands. (Sample)</p>`);
}

/* 18 ─ PropertyPassport (/passport duplicate in source — unreachable there; kept here as its own view) */
function PropertyPassport(){
  const score=L.trustScore({ownership:90,documents:75,warranties:70,maintenance:65,contractors:80,permits:60,insurance:72});
  const sections=["Ownership timeline","Warranty center","Maintenance history","Contractor history","Permit history",
    "Insurance & storm history","Photo documentation","Documents (inspection / vault)","Estate & emergency info"];
  return head("Property Passport","This home's whole story, with a trust score. (In the Lovable source this page was shadowed by a duplicate /passport route — see INVENTORY.md.)")
  + card("Overview", `<p>${esc(SAMPLE_HOME.address)} · Trust score <strong>${score}/100</strong> (sample)</p>
      ${btn("Download Property Passport PDF","download-passport")}<p class="muted">Property Passport PDF export coming soon.</p>`)
  + card("Trust Score breakdown", list(["Ownership 90","Documents 75","Warranties 70","Maintenance 65","Contractors 80","Permits 60","Insurance 72"].map(s=>esc(s)+" (sample)")))
  + card("Passport sections", list(sections.map(s=>`${esc(s)} ${btn("Open","open-section")}`)))
  + card("Certification records (sample)", list(["Orivaz Verified™ — in progress (sample)"].map(esc)));
}

/* 19 ─ Certification (/certification — property; pro CertificationCenter is cluster 06) */
function Certification(){
  const done=L.CERT_CRITERIA.slice(0,7), c=L.certification(done);
  return head("Orivaz Verified™","A checked-and-verified badge for this home's record.")
  + card("Criteria", `<p>${c.done} of ${c.total} met (${c.pct}%) — sample</p>${checks(L.CERT_CRITERIA,done)}
      <p>${c.eligible?"Ready to certify.":"Still needed: "+c.missing.map(esc).join(", ")}</p>
      ${btn("Apply for Certified","apply-certified")}`)
  + card("What happens next", list(["We review the property file","You fix anything missing","Badge appears on shared reports"].map(esc)));
}

const PAGES = [
 {name:"MaintenanceCenter",route:"/property/:id/maintenance",render:MaintenanceCenter},
 {name:"MaintenanceReminders",route:"/property/:id/reminders",render:MaintenanceReminders},
 {name:"VacationMode",route:"/property/:id/vacation",render:VacationMode},
 {name:"EmergencyMode",route:"/property/:id/emergency",render:EmergencyMode},
 {name:"DisasterVault",route:"/property/:id/vault-dr",render:DisasterVault},
 {name:"InsuranceReview",route:"/property/:id/insurance",render:InsuranceReview},
 {name:"ContractorScores",route:"/property/:id/contractors",render:ContractorScores},
 {name:"Marketplace",route:"/property/:id/marketplace",render:Marketplace},
 {name:"GovernmentPortal",route:"/property/:id/gov",render:GovernmentPortal},
 {name:"WarrantyHub",route:"/warranty-hub",render:WarrantyHub},
 {name:"PropertyWarranties",route:"/property/:id/warranties",render:PropertyWarranties},
 {name:"WarrantyPassport",route:"/property/:id/warranty-passport",render:WarrantyPassport},
 {name:"WarrantyTransferCenter",route:"/property/:id/warranty-transfer",render:WarrantyTransferCenter},
 {name:"EstatePlanning",route:"/property/:id/estate",render:EstatePlanning},
 {name:"EstatePlanningHub",route:"/estate-planning",render:EstatePlanningHub},
 {name:"EstateVault",route:"/property/:id/estate-vault",render:EstateVault},
 {name:"OwnershipPassport",route:"/property/:id/passport",render:OwnershipPassport},
 {name:"PropertyPassport",route:"/property/:id/passport (duplicate in source)",render:PropertyPassport},
 {name:"Certification",route:"/property/:id/certification",render:Certification}];
function renderPage(name){ const p=PAGES.find(x=>x.name===name); if(!p) throw new Error("Unknown page: "+name); return p.render(); }
if(typeof module!=="undefined") module.exports={PAGES,renderPage,SAMPLE_HOME};
