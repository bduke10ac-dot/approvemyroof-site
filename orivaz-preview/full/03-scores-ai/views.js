// Cluster 03 views — framework-free HTML-string renderers mirroring Lovable page structure.
// Demo fixture is fictional sample data, labeled as such. No network, no real data.
"use strict";
const L=(typeof module!=="undefined"&&module.exports)?require("./logic.js"):window.OrivazScores;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"$"+Math.round(n).toLocaleString();
const bar=v=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`;
const ring=(score,label)=>`<div class="ring" style="--p:${score}"><b>${score}</b><span>${esc(label)}</span></div>`;
const card=(title,body)=>`<section class="card"><h3>${esc(title)}</h3>${body}</section>`;
const badge=t=>`<span class="badge">${esc(t)}</span>`;
const list=items=>items.length?`<ul>${items.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>`:`<p class="muted">Nothing here yet.</p>`;
const stub=`<p class="stub">${esc(L.AI_STUB)}</p>`;
const head=(title,sub)=>`<header class="pagehead"><a href="#/">← Back to property</a><h1>${esc(title)}</h1><p class="muted">${esc(sub)}</p></header>`;
const scoreRows=rows=>rows.map(r=>`<div class="row"><span>${esc(r.label)}</span><b>${r.score}</b></div>${bar(r.score)}`).join("");

const DEMO={
 property:{address_line:"1204 Sample Creekside Ln",city:"Gallatin",state:"TN",zip:"37066",year_built:2009},
 records:[{category:"roof",verified:true,performed_at:"2024-05-01",cost:14500,title:"Roof replacement"},
  {category:"hvac maintenance",verified:true,performed_at:"2026-03-15",cost:180},
  {category:"permit",verified:false,performed_at:"2024-04-20",cost:250},
  {category:"insurance policy",verified:true,performed_at:"2026-01-10",cost:1900},
  {category:"repair plumbing",verified:false,performed_at:"2025-11-02",cost:640},
  {category:"inspection",verified:true,performed_at:"2025-09-18",cost:425}],
 healthRows:[{section:"Roof",install_date:"2024-05-01",lifespan_years:25,contractor_name:"Sample Roofing Co",warranty_expires:"2049-05-01",status:"tracked"},
  {section:"HVAC",install_date:"2016-06-01",lifespan_years:15,warranty_expires:"2026-06-01",status:"tracked",next_maintenance_date:"2026-10-01"},
  {section:"Plumbing",install_date:"2018-02-01",lifespan_years:12,status:"tracked"}],
 installYears:{roof:2024,hvac:2016,water_heater:2018,electrical:2009},
 risk:{hail:"high",wind:"medium",flood:"low"},
 hazards:[{hazard_type:"Hail history",label:"Repeated hail (sample)",risk_level:"high",distance_m:1200,insurance_impact:"Premium pressure",recommended_action:"Impact-resistant shingles at next replacement"},
  {hazard_type:"Flood zone",label:"Zone X (sample)",risk_level:"low",distance_m:800,recommended_action:"No flood policy required; optional coverage available"},
  {hazard_type:"Tornado history",label:"County tornado paths (sample)",risk_level:"medium",distance_m:5200,recommended_action:"Keep shelter plan current"}],
 deferred:[{system:"HVAC",issue:"Condenser near end of life",severity:"high",estimated_cost_low:6000,estimated_cost_high:12000,urgency_months:12,status:"open"},
  {system:"Exterior",issue:"Paint peeling on south elevation",severity:"medium",estimated_cost_low:2500,estimated_cost_high:5000,urgency_months:18,status:"open"},
  {system:"Gutters",issue:"Two downspouts disconnected",severity:"low",estimated_cost_low:150,estimated_cost_high:400,urgency_months:3,status:"open"}],
 crime:[{period:"30d",category:"Theft",count:2},{period:"30d",category:"Property crime",count:3},
  {period:"12mo",category:"Theft",count:31},{period:"12mo",category:"Property crime",count:44},
  {period:"12mo",category:"Vehicle theft",count:9},{period:"5yr",category:"Property crime",count:210}],
 weather:[{event_type:"Hail",severity:"severe",event_date:"2026-04-12",description:"1.5in hail reported (sample)"},
  {event_type:"Wind",severity:"moderate",event_date:"2025-12-02",description:"60mph gusts (sample)"}],
 neighborhood:[{section_key:"School information",data:{summary:"Sample elementary 8/10"},source:"GreatSchools (sample)",confidence:"medium",saved_to_report:true},
  {section_key:"Property tax info",data:{summary:"Assessed $412k (sample)"},source:"County (sample)",confidence:"high",saved_to_report:true}],
 warranties:[{title:"Roof manufacturer warranty",category:"roof",expires:"2049-05-01"},
  {title:"HVAC parts warranty",category:"hvac",expires:"2027-06-01"}],
 reminders:[{title:"HVAC tune-up",due_date:"2026-10-01",status:"open"},
  {title:"Gutter cleaning",due_date:"2026-05-01",status:"completed",completed_at:"2026-05-03"}],
 protectionDone:["roof_docs","hvac_warranty","permits","inspections","maintenance_history"],
 claimCount:1,badgesVerified:2,permitCount:2};

function ctx(d=DEMO,now=Date.now()){
  const health=L.computePropertyHealth({yearBuilt:d.property.year_built,installYears:d.installYears,risk:d.risk},now);
  const risk=L.computeRiskScore({yearBuilt:d.property.year_built,recordCount:d.records.length,
    highHazards:d.hazards.filter(h=>h.risk_level==="high").length,claimCount:d.claimCount},now);
  return{d,now,health,risk};}

const VIEWS={
HomeConfidenceScore(c){const r=L.computeConfidenceScore({records:c.d.records,health:c.d.healthRows,
  hasInsurance:true,badgesVerified:c.d.badgesVerified},c.now);
  return head(c.d.property.address_line,`${c.d.property.city}, ${c.d.property.state} ${c.d.property.zip}`)+
  `<section class="card hero"><div class="heroScore"><span>Home Confidence</span><b>${r.overall}</b><span>${r.status} · out of 100</span></div>
   <div>${bar(r.overall)}<p class="muted">A composite of 15 categories covering systems, documentation, insurance, contractors, and long-term value protection.</p></div></section>
   <div class="grid3">${card("Helping your score",r.helping.length?r.helping.map(x=>`<div class="row"><span>${esc(x.label)}</span>${badge(x.score)}</div>`).join(""):`<p class="muted">Build up documentation to see strengths emerge.</p>`)}
   ${card("Lowering your score",r.hurting.length?r.hurting.map(x=>`<div class="row"><span>${esc(x.label)}</span>${badge(x.score)}</div>`).join(""):`<p class="muted">No critical gaps detected.</p>`)}
   ${card("Top 3 actions",r.topActions.map(x=>`<div class="mini"><b>${esc(x.label)}</b><p class="muted">${esc(x.recommended_action)}</p></div>`).join(""))}</div>
   ${card("All 15 categories",`<p class="muted">Each category contributes equally to your overall Confidence Score.</p><div class="grid2">`+
     r.categories.map(x=>`<div class="mini"><div class="row"><b>${esc(x.label)}</b><span>${x.score} · ${x.status}</span></div>${bar(x.score)}
     <p class="muted">${esc(x.explanation)}</p><p>${esc(x.recommended_action)}</p>
     <button>Upload</button> <button class="ghost">Mark complete</button></div>`).join("")+"</div>")}`;},
HomeHealth(c){const s=L.summarizeHealthSections(c.d.healthRows,c.now);
  return head("Home Health",`${c.d.property.address_line} — track every system from install date to expected replacement. ${s.trackedCount}/${s.total} tracked (${s.coveragePct}%).`)+
  `<div class="grid3">`+s.sections.map(x=>card(x.name+(x.tracked?" · "+(x.row.status??"tracked"):""),
    x.tracked?`${x.row.install_date?`<p class="muted">Installed ${x.row.install_date} · age ${x.ageYears} yrs</p>`:""}
      ${x.row.lifespan_years?`<p class="muted">Expected lifespan: ${x.row.lifespan_years} yrs</p>${bar(x.remainingPct*100)}`:""}
      ${x.row.contractor_name?`<p class="muted">By ${esc(x.row.contractor_name)}</p>`:""}
      ${x.row.warranty_expires?`<p class="muted">Warranty until ${x.row.warranty_expires}</p>`:""}
      ${x.row.next_maintenance_date?`<p class="muted">Next service: ${x.row.next_maintenance_date}</p>`:""}
      <button>Update</button>`:`<p class="muted">No record yet.</p><button>Add details</button>`)).join("")+"</div>";},
PropertyHealthScore(c){const h=c.health;
  return head("Home health score","Recomputed from roof / HVAC / water-heater / panel install years.")+
  `<section class="card hero">${ring(h.overall,"Health")}<div><h2>${h.overall}/100 · Grade ${h.grade}</h2>
   <div class="grid3">${Object.entries(h.scores).map(([k,v])=>`<div class="mini"><p class="muted">${L.SYSTEM_LABELS[k]}</p><b>${v}</b>${bar(v)}</div>`).join("")}</div></div></section>
   <div class="grid3">${card("Strengths",list(h.strengths))}${card("Risks",list(h.risks))}${card("Next actions",list(h.nextActions))}</div>
   ${card("System details",Object.entries(c.d.installYears).map(([k,v])=>`<label>${L.SYSTEM_LABELS[k]} install year <input type="number" value="${v}"></label>`).join("")+`<button>Save &amp; recompute</button>`)}`;},
PropertyRiskScore(c){const r=c.risk;
  return head("Property Risk Score","Overall + environmental / future-appreciation risk. Higher = healthier.")+
  `<section class="card hero">${ring(r.overall,"Overall")}<div><h2>${r.overall}/100</h2><p>${esc(r.summary)}</p>${stub}</div></section>
   <div class="grid2">`+r.categories.map(x=>card(`${x.label} · ${x.level} risk`,
     `${bar(x.score)}<p>${esc(x.summary)}</p><p class="muted">${esc(x.action)}</p>`)).join("")+"</div>";},
InsuranceReadinessScore(c){const r=L.computeInsuranceReadiness({yearBuilt:c.d.property.year_built,records:c.d.records,claimCount:c.d.claimCount},c.now);
  const check=items=>items.map(i=>`<div class="row"><span>${i.done?"✓":"○"} ${esc(i.label)}</span></div>`).join("");
  return head("Insurance Readiness Score",r.summary)+
  `<section class="card hero">${ring(r.overall,"Readiness")}<div><h2>${r.overall}/100</h2>
   <p>Estimated premium savings opportunity: <b>${money(r.premiumSavingsEstimateCents/100)}/yr</b></p></div></section>
   ${card("18-Factor Scorecard",scoreRows(r.factors))}
   <div class="grid2">${card("Documentation Checklist",check(r.documentationChecklist))}
   ${card("Claim Readiness",check(r.claimReadinessChecklist))}</div>
   ${card("Questions to Ask Your Agent",list(r.questions))}`;},
HomeValueProtection(c){const ir=L.computeInsuranceReadiness({yearBuilt:c.d.property.year_built,records:c.d.records,claimCount:c.d.claimCount},c.now);
  const r=L.computeValueProtection({records:c.d.records,permitCount:c.d.permitCount,insuranceReadiness:ir.overall});
  return head("Home Value Protection Score",r.summary)+
  `<section class="card hero">${ring(r.overall,"Protection")}<div><h2>${r.overall}/100</h2></div></section>
   ${card("Components",scoreRows(r.components))}`;},
PropertyValueProtection(c){const r=L.protectionChecklist(c.d.protectionDone);
  return head("Value Protection Center","Upload roof/HVAC/water-heater docs & warranties to protect resale value.")+
  card(`Checklist · ${r.completed} / ${r.total} complete (${r.pct}%, impact-weighted ${r.weightedPct}%)`,
   bar(r.weightedPct)+r.items.map(i=>`<div class="row"><span>${i.done?"✓":"○"} ${esc(i.label)}</span>${badge(i.impact+" impact")}</div>`).join(""));},
FutureCostForecast(c){const f=L.forecastFutureCosts({yearBuilt:c.d.property.year_built},c.now);
  return head("Future Cost Forecast","Deterministic lifespan catalog (source edge function; no AI call). Spawn reminders from any row.")+
  `<div class="grid2">`+[1,3,5,10].map(h=>card(`Within ${h} year${h>1?"s":""}`,
    `<p>${f.byHorizon[h].count} items · ${money(f.byHorizon[h].lowCents/100)}–${money(f.byHorizon[h].highCents/100)}</p>`)).join("")+"</div>"+
  `<div class="grid2">`+f.rows.map(r=>card(`${r.item} · ${r.urgency}`,
    `<p>${money(r.lowCostCents/100)}–${money(r.highCostCents/100)} · ${esc(r.recommendedTiming)}</p>
     <p class="muted">${esc(r.notes)}</p><button>Add reminder</button>`)).join("")+"</div>";},
DeferredMaintenance(c){const s=L.summarizeDeferred(c.d.deferred);
  return head("Deferred Maintenance Estimator","Outstanding backlog, severity-sorted.")+
  card("Estimated outstanding",`<p class="big">${money(s.lowTotal)}–${money(s.highTotal)}</p>
    <p class="muted">${s.open.length} open · ${s.dueWithin12mo} due within 12 months · ${s.resolvedCount} resolved</p>`)+
  s.open.map(i=>card(`${i.system} · ${i.severity}`,
    `<p>${esc(i.issue)}</p><p class="muted">${money(i.estimated_cost_low)}–${money(i.estimated_cost_high)} · urgency ${i.urgency_months} mo</p>
     <button>Resolve</button> <button class="ghost">Delete</button>`)).join("")+
  card("Add deferred item",`<label>System <input value="Roof"></label><label>Issue <input></label>
    <label>Severity <select><option>low</option><option selected>medium</option><option>high</option></select></label>
    <label>Urgency (months) <input type="number" value="12"></label>
    <label>Cost low ($) <input type="number" value="500"></label><label>Cost high ($) <input type="number" value="1500"></label>
    <label>Notes <input></label><button>Add</button>`);},
ImprovementROI(c){const r=L.improvementROI("roof",{});
  return head("Home Improvement ROI","Pure calculator — no database in source.")+
  `<div class="chips">${L.ROI_PROJECTS.map(p=>`<button class="${p.key==="roof"?"on":""}">${esc(p.label)}</button>`).join("")}</div>
   <section class="card hero"><div><p class="muted">ROOF REPLACEMENT</p><p class="big">${money(r.midCost)} midpoint</p>
   <p>Value lift ${r.project.valueLiftPct}% (${money(r.valueLift)}) · Insurance savings ~${money(r.insuranceSavings)}/yr ·
   Energy savings ${money(r.project.energySavingsAnnual)}/yr · Warranty ${r.project.warranty} · Resale ${r.project.resale.toUpperCase()}</p>
   <p>Payback ${r.paybackYears??"—"} yrs · ${r.years}-yr net ${money(r.netAtHorizon)} (${r.roiPct}% ROI)</p></div></section>
   ${card("Documentation checklist",list(r.project.docs))}`;},
HazardMap(c){const s=L.summarizeHazards(c.d.hazards);
  return head("Hazard Intelligence","FEMA flood, tornado, wind, wildfire, earthquake, mine subsidence — 17 hazard types.")+
  `<p>${s.byLevel.high} high · ${s.byLevel.medium} medium · ${s.byLevel.low} low</p>`+
  s.rows.map(h=>card(`${h.label} · ${h.risk_level}`,
    `<p class="muted">${esc(h.hazard_type)}${h.distance_m?` · ${(h.distance_m/1000).toFixed(2)} km away`:""}</p>
     ${h.insurance_impact?`<p>Insurance: ${esc(h.insurance_impact)}</p>`:""}
     ${h.recommended_action?`<p class="muted">${esc(h.recommended_action)}</p>`:""}`)).join("")+
  card("Add hazard",`<label>Type <select>${L.HAZARD_TYPES.map(t=>`<option>${t}</option>`).join("")}</select></label>
    <label>Risk <select><option>low</option><option>medium</option><option>high</option></select></label><button>Add</button>`);},
CrimeTimeline(c){const t=L.crimeTrend(c.d.crime);
  return head("Crime Timeline","Vehicle / property / fire incidents by period. Sample data labeled in source.")+
  `<div class="grid2">${L.CRIME_PERIODS.map(p=>card(p,`<p class="big">${t.byPeriod[p]}</p><p class="muted">incidents (sample)</p>`)).join("")}</div>
   ${card("AI Interpretation",`<p>${esc(t.interpretation)}</p>${stub}<button>Load sample data</button>`)}
   ${card("Categories",list(L.CRIME_CATEGORIES))}`;},
WeatherTimeline(c){const s=L.summarizeWeather(c.d.weather,c.now);
  return head("Weather & Environmental Timeline",`${s.lastYearCount} events in the last year · ${s.severeCount} severe+`)+
  s.events.map(e=>card(`${e.event_type} · ${e.severity}`,
    `<p class="muted">${e.event_date}</p><p>${esc(e.description??"")}</p>`)).join("")+
  card("Add event",`<label>Type <select>${L.WEATHER_TYPES.map(t=>`<option>${t}</option>`).join("")}</select></label>
    <label>Severity <select>${L.WEATHER_SEVERITIES.map(t=>`<option>${t}</option>`).join("")}</select></label><button>Add</button>`);},
NeighborhoodIntelligence(c){const s=L.summarizeNeighborhood(c.d.neighborhood);
  return head("Neighborhood Intelligence",`Schools, tax, market comps, storm/wildfire/hail history. ${s.coveredCount}/${s.totalSections} sections covered · ${s.savedToReport} saved to report.`)+
  s.items.map(i=>card(i.section_key,`<p>${esc(i.data?.summary??"")}</p>
    <p class="muted">Source: ${esc(i.source??"")} · confidence ${esc(i.confidence??"")}</p>
    <button>${i.saved_to_report?"★ Saved to report":"☆ Save to report"}</button> <button class="ghost">Delete</button>`)).join("")+
  card("Add data point",`<label>Section <select>${L.NEIGHBORHOOD_SECTIONS.map(x=>`<option>${x}</option>`).join("")}</select></label>
    <label>Summary <input></label><label>Source <input placeholder="NOAA, FBI UCR, GreatSchools…"></label><button>Add</button>`)+
  card("Not yet covered",list(s.missing));},
PropertyIntelMap(c){
  return head("Property Intelligence Map","17 toggleable layers of risk, history, and neighborhood data.")+
  `<section class="card mapPlaceholder"><p>Map placeholder — Leaflet in source; sample NOAA/FEMA layers.</p>
   <p class="muted">Sample data shown for layers not yet connected to live sources.</p></section>
   <h2>Layers</h2><div class="grid2">`+L.INTEL_LAYERS.map(l=>card(`${l.label} · ${l.severity}`,
     `<p>${esc(l.why)}</p><p class="muted">Source: ${esc(l.source)}</p>
      <label><input type="checkbox" ${["hail","flood","crime"].includes(l.id)?"checked":""}> Show layer</label>`)).join("")+"</div>";},
PropertyIntelligence(c){const h=c.health;const cost=L.trueMonthlyCost({mortgage:2150,taxAnnual:3900,insuranceAnnual:1900,utilitiesMonthly:240,maintenanceReserveAnnual:3600,hoaMonthly:45});
  const cmp=L.compareHomes({label:"This home",healthScore:h.overall,riskScore:c.risk.overall,monthlyCost:cost.total,deferredTotal:13500},
    {label:"Comparison home",healthScore:72,riskScore:68,monthlyCost:3100,deferredTotal:8000});
  const block=(t,items)=>card(t,list(items));
  return head("The Property Operating System","Showcase surface — demo/hardcoded in source, no DB. Values below computed locally from sample data.")+
  card("AI Property Advisor",`<textarea placeholder="Ask anything about this property…"></textarea><button>Ask</button>${stub}`)+
  `<div class="grid2">${card("Signals analyzed",list(["System ages","Records","Hazards","Claims","Warranties"]))}
   ${card("Factor breakdown",scoreRows(Object.entries(h.scores).map(([k,v])=>({label:L.SYSTEM_LABELS[k],score:v}))))}</div>`+
  card("Verified Property Passport",`<p>Health ${h.overall}/100 · Grade ${h.grade} · ${c.d.records.length} records · ${c.d.badgesVerified} verified badges</p>`)+
  `<div class="grid2">${card("Inputs",list([`Built ${c.d.property.year_built}`,"Roof 2024","HVAC 2016"]))}
   ${card("True monthly cost",`<p class="big">${money(cost.total)}/mo</p>`+
     Object.entries(cost.parts).map(([k,v])=>`<div class="row"><span>${k}</span><span>${money(v)}</span></div>`).join(""))}</div>`+
  card("AI Home Comparison",`<p>Winner: <b>${esc(cmp.winner??"Tie")}</b> (${cmp.aScore} vs ${cmp.bScore})</p>${stub}`)+
  card("Builder Certified Homes",`<p class="muted">Certified-home showcase (demo in source).</p>`)+
  card("Property Timeline",list(c.d.records.map(r=>`${r.performed_at} — ${r.title||r.category}`)))+
  `<h2>Should I Buy This Property?</h2><div class="grid2">
   ${block("Top strengths",h.strengths)}${block("Top risks",h.risks)}
   ${block("Expected 10-yr repairs",["~$18,500 total (sample)","Water heater year ~10 ($1.8K)","Exterior paint year 8 ($4K)"])}
   ${block("Insurance concerns",["Hail rider recommended","Wind deductible — review at renewal"])}
   ${block("Negotiation points",["Request transferable warranties","Ask for recent termite inspection"])}
   ${block("Questions to ask seller",["Any unfiled work?","Insurance claim history?","Original builder contact?"])}
   ${block("Documents still needed",["Survey","Septic / sewer inspection"])}</div>`+
  card("Marketplace Recommendations",list(h.opportunities.map(o=>o.recommended_action)));},
PropertyCommandCenter(c){const s=L.commandCenterSummary({warranties:c.d.warranties,reminders:c.d.reminders,
  records:c.d.records,contacts:[{name:"Sample HVAC Co"}],inventory:[{name:"Water heater",value:1400},{name:"Fridge",value:1800}]},c.now);
  const aud=(t,b)=>card(t,`<p>${b}</p>`);
  return head("Property Command Center","Sample Creekside-style data in source, no DB — computed here from the sample fixture.")+
  `<div class="grid2">${card("Property Record Strength",`<p class="big">${s.recordStrength}/100</p>${bar(s.recordStrength)}`)}
   ${card("Needs Attention",list([...s.warrantiesExpiring90d.map(w=>`Warranty expiring: ${w.title}`),
     ...s.tuneUpsDue.map(r=>`Due: ${r.title}`),`${s.missingReceipts} records missing receipts/verification`]))}</div>
   <div class="grid3">${aud("Homeowners","Most homeowners lose receipts, warranty papers, contractor records, and repair history. Orivaz keeps your property's full story protected, organized, and transferable.")}
   ${aud("Builders","Give every buyer a smarter home handoff with warranties, manuals, maintenance guidance, and verified property history from day one.")}
   ${aud("Realtors","Help listings stand out with organized records, maintenance proof, warranty details, and a cleaner buyer handoff.")}</div>`+
  card("AI Property Assistant",`<input placeholder="Ask about this home…"><button>Ask</button>${stub}`)+
  card("Recent Activity",list(c.d.records.map(r=>`${r.performed_at} — ${r.title||r.category}`)))+
  `<div class="grid2">${card("Home Inventory Vault",`<input placeholder="Search inventory…"><p>${s.inventoryCount} items · ${money(s.inventoryValue)}</p>`)}
   ${card("Document & Manual Vault",`<p>${c.d.records.length} documents</p>`)}
   ${card("Warranty & Manual Vault",list(c.d.warranties.map(w=>`${w.title} — until ${w.expires}`)))}
   ${card("Trusted Contacts",`<p>${s.contactsCount} contacts</p>`)}
   ${card("Shared Ownership Access",`<p class="muted">Share controls (demo).</p>`)}
   ${card("Professional Network",`<p class="muted">Pros near this home (demo).</p>`)}
   ${card("Digital Evidence Timeline",list(c.d.weather.map(e=>`${e.event_date} — ${e.event_type}`)))}
   ${card("Effortless Property Transfer",`<p class="muted">Transfer the full record to the next owner.</p>`)}</div>`;},
AskPropertyAI(c){const a=L.askProperty("When should I replace my roof?",
  {health:{yearBuilt:c.d.property.year_built,installYears:c.d.installYears,risk:c.d.risk},
   warranties:c.d.warranties,reminders:c.d.reminders,claimCount:c.d.claimCount,protectionDone:c.d.protectionDone},c.now);
  return head("Ask Orivaz AI","Q&A over the property record. Deterministic local router — labeled stub, no AI gateway.")+
  `<div class="chips">${L.ASK_SUGGESTIONS.map(s=>`<button>${esc(s)}</button>`).join("")}</div>
   <section class="card"><input placeholder="Ask anything about this home…"><button>Send</button></section>
   ${card("Latest answer",`<p><b>${esc(a.question)}</b></p><p>${esc(a.answer)}</p>
     <p class="muted">Confidence ${a.confidence} · sources: ${a.sources.join(", ")||"none"}</p>${stub}`)}`;},
BuyerDecisionReport(c){const r=L.buyerDecisionReport({health:c.health,risk:c.risk,deferred:c.d.deferred,
  hazards:c.d.hazards,permitCount:c.d.permitCount,recordCount:c.d.records.length});
  return head("AI Buyer Decision Report","Maintenance, negotiation, safety, weather, permit concerns — computed locally.")+
  `<button>Regenerate</button>`+card("AI Recommendation",`<p class="big">${esc(r.recommendation)}</p>${stub}`)+
  `<div class="grid2">`+r.sections.map(s=>card(s.label,list(s.items))).join("")+"</div>"+
  `<div class="grid2">${card("Insurance outlook",`<p>${esc(r.insuranceOutlook)}</p>`)}
   ${card("Long-term outlook",`<p>${esc(r.longTermOutlook)}</p>`)}
   ${card("Neighborhood overview",`<p>${esc(r.neighborhoodOverview)}</p>`)}
   ${card("Warranty / Contractor history",list(c.d.warranties.map(w=>w.title)))}
   ${card("Estimated annual ownership cost",`<p class="big">${money(r.estimatedAnnualOwnershipCost)}/yr</p>`)}</div>`;},
AnnualReport(c){const r=L.annualReport({records:c.d.records,weather:c.d.weather,
  permits:[{issued_date:"2026-02-01"}],reminders:c.d.reminders},c.now);
  return head('Annual "What Changed?" Report',"Records, spend, storms, permits, reminders — trailing 12 months.")+
  `<div class="grid2">${card("Records added",`<p class="big">${r.recordsAdded}</p><p class="muted">${money(r.spend)} documented spend</p>`)}
   ${card("Storms & permits",`<p>${r.storms} weather events · ${r.permits} permits</p>`)}</div>
   <h3>Maintenance completed (${r.done.length})</h3>${list(r.done.map(x=>x.title))}
   <h3>Maintenance missed (${r.missed.length})</h3>${list(r.missed.map(x=>x.title))}
   ${card("AI summary",`<p>${esc(r.summary)}</p>${stub}`)}`;},
NegotiationAssistant(c){const r=L.negotiationReport({title:"Sample negotiation",listPrice:425000,
  inspectionSummary:"Roof aging, HVAC near end of life",sellerDisclosures:"No known flooding",
  appraisalSummary:"At list",insuranceQuote:"Wind/hail deductible 2%",deferred:c.d.deferred});
  return head("AI Negotiation Assistant","Repair / safety / code / insurance points + realtor talking points. Routes: /negotiate and /property/:id/negotiate.")+
  card("New report",`<label>Title <input></label><label>List price ($) <input type="number"></label>
   <label>Inspection report summary <textarea rows="4"></textarea></label>
   <label>Seller disclosures <textarea rows="3"></textarea></label>
   <label>Repair estimates <textarea rows="3"></textarea></label>
   <label>Appraisal summary <textarea rows="3"></textarea></label>
   <label>Insurance quote / concerns <textarea rows="2"></textarea></label><button>Generate</button>`)+
  card(r.title,`<p>${esc(r.summary)}</p><p>Suggested opening: <b>${r.suggestedOffer?money(r.suggestedOffer):"—"}</b></p>
   ${r.points.map(p=>`<div class="mini">${badge(p.type)}<p>${esc(p.text)}</p></div>`).join("")}${stub}
   <button class="ghost">Delete report</button>`);},
MyHomeOpportunities(c){const opps=c.health.opportunities;
  return head("Opportunities for your home","Heuristic suggestions based on your home's systems and ages. Nothing here is shared with anyone unless you turn on data sharing.")+
  `<button>Refresh / recompute</button>`+
  (opps.length?opps.map(o=>card(`${o.label} · ${o.urgency}`,
    `<p>${esc(o.recommended_action)}</p><p class="muted">${esc(o.rationale)} Confidence ${o.confidence}%.</p>
     <button class="ghost">Dismiss</button>`)).join("")
   :card("All clear",`<p class="muted">No opportunities — every system scores 65+.</p>`));},
RegionalEducation(c){const r=L.regionalEducation(c.d.property.state);
  return head("Regional Home Education",`${r.state} → ${r.region} region: termite, humidity, hurricane prep, wind/hail deductible and more.`)+
  `<div class="grid2">`+r.items.map(i=>card(i.topic,
    `<p><b>Inspection:</b> ${esc(i.inspection)}</p><p><b>Insurance:</b> ${esc(i.insurance)}</p><p class="muted">${esc(i.education)}</p>`)).join("")+"</div>";},
};
const ROUTES={HomeConfidenceScore:"/confidence",HomeHealth:"/health",PropertyHealthScore:"/health-score",
 PropertyRiskScore:"/risk",InsuranceReadinessScore:"/insurance-readiness",HomeValueProtection:"/value-protection",
 PropertyValueProtection:"/protection-checklist",FutureCostForecast:"/forecast",DeferredMaintenance:"/deferred",
 ImprovementROI:"/roi",HazardMap:"/hazards",CrimeTimeline:"/crime",WeatherTimeline:"/weather",
 NeighborhoodIntelligence:"/neighborhood",PropertyIntelMap:"/intel-map",PropertyIntelligence:"/intelligence",
 PropertyCommandCenter:"/command-center",AskPropertyAI:"/ask",BuyerDecisionReport:"/buyer-report",
 AnnualReport:"/annual-report",NegotiationAssistant:"/negotiate",MyHomeOpportunities:"/opportunities",
 RegionalEducation:"/regional"};
function renderPage(name,data,now){const fn=VIEWS[name];if(!fn)throw new Error("Unknown page "+name);
  return fn(ctx(data,now));}
const api={VIEWS,ROUTES,DEMO,renderPage,esc};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(typeof window!=="undefined")window.OrivazScoreViews=api;
