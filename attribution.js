/* ApproveMyRoof attribution + segmentation tags + form guard (Dec 26, 2026 A+)
   Tags: heard:* stage:* city:* storm:*
   Stored utm-safe as utm_campaign suffix chain so they ride existing captures
   + the alert email TODAY with no migration:
     <campaign>__heard-adjuster__stage-denied__city-hendersonville-tn__storm-2026-04-hail
   Also tries real columns (heard_from/stage/city_tag/storm_tag/tags) first and
   retries encoded-only on HTTP 400, so it upgrades automatically if/when the
   migration in SEGMENTATION-TAGS.md lands. Backward compatible: old
   __heard-<value> parsing and window.AMR_HEARD still work.
   Sources (never invented):
     heard: one-tap chips, ?heard= / ?ref=
     stage: ?stage=, form field [name=stage|claim_stage], else page-path map
     city:  ?city=, town-page slug, form city field at submit
     storm: ?storm= ONLY (a storm date/name is never guessed)
   First-touch heard/storm persist; stage/city update to latest known.
   Form guard: honeypot + time-trap + soft client throttle (see amrIsBot).
   Turnstile: OFF unless window.AMR_TURNSTILE_SITEKEY is set AND a server-side
   verify endpoint exists — client-only Turnstile is theater (see prep doc). */
(function(){
"use strict";
var OPTS=[["adjuster","Insurance adjuster"],["agent","Insurance agent"],["friend-family","Friend / family"],["facebook","Facebook"],["instagram","Instagram"],["google","Google search"],["roofer","Roofer / contractor"],["other","Other"]];
var KEY="amr_heard_from", TKEY="amr_tags_v1";
function slug(s){return (s||"").toString().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)}
var STAGES={"not-filed":1,"filed":1,"adjuster-meeting":1,"approved":1,"denied":1,"underpaid":1,"supplement":1,"appraisal":1,"repairing":1,"done":1};
var PATH_STAGE=[
 [/denied-or-underpaid/,"denied"],[/after-claim-approved/,"approved"],
 [/what-is-a-supplement|re-inspection/,"supplement"],[/appraisal/,"appraisal"],
 [/acv-gap|rcv-vs-acv|recoverable-depreciation|estimate-lower/,"underpaid"],
 [/adjuster-meeting/,"adjuster-meeting"],
 [/roof-insurance-claim-process|hail-or-wind-claim|^\/start\//,"not-filed"]];
function stageFromPath(p){for(var i=0;i<PATH_STAGE.length;i++)if(PATH_STAGE[i][0].test(p))return PATH_STAGE[i][1];return ""}
function cityFromPath(p){var m=p.match(/roof-inspection-([a-z-]+)-tn\//);return m?m[1]+"-tn":""}
function loadTags(){try{return JSON.parse(localStorage.getItem(TKEY)||"{}")}catch(e){return {}}}
function saveTags(t){try{localStorage.setItem(TKEY,JSON.stringify(t))}catch(e){}}
var params=new URLSearchParams(location.search);
var tags=loadTags();
var preset=params.get("heard")||params.get("ref")||"";
if(preset&&OPTS.some(function(o){return o[0]===preset})){tags.heard=preset;try{localStorage.setItem(KEY,preset)}catch(e){}}
if(!tags.heard){try{tags.heard=localStorage.getItem(KEY)||""}catch(e){}}
var pStage=slug(params.get("stage")||""); if(STAGES[pStage])tags.stage=pStage;
else {var ps=stageFromPath(location.pathname); if(ps)tags.stage=ps;}
var pCity=slug(params.get("city")||""); if(pCity)tags.city=pCity;
else {var pc=cityFromPath(location.pathname); if(pc)tags.city=pc;}
var pStorm=slug(params.get("storm")||""); if(pStorm&&!tags.storm)tags.storm=pStorm; /* first-touch */
saveTags(tags);
function current(){var el=document.querySelector("[data-heard-chip][aria-pressed='true']");if(el)return el.getAttribute("data-heard-chip");return tags.heard||""}
function otherText(){var el=document.querySelector("[data-heard-other]");return el?el.value.trim():""}
function formField(names){for(var i=0;i<names.length;i++){var el=document.querySelector("[name='"+names[i]+"']");if(el&&el.value&&el.value.trim())return el.value.trim()}return ""}
function collectTags(){
 var t={heard:current(),stage:tags.stage||"",city:tags.city||"",storm:tags.storm||""};
 var fs=slug(formField(["stage","claim_stage"])); if(STAGES[fs])t.stage=fs;
 var fc=slug(formField(["city"])); if(fc)t.city=fc;
 tags.heard=t.heard;tags.stage=t.stage;tags.city=t.city;saveTags(tags);
 return t;
}
function tagList(t){var out=[];["heard","stage","city","storm"].forEach(function(k){if(t[k])out.push(k+":"+t[k])});return out}
function encodeCampaign(base,t,other){
 var c=base||"capture";
 if(/__heard-/.test(c))return c; /* already encoded upstream */
 if(t.heard)c+="__heard-"+t.heard+(t.heard==="other"&&other?"-"+slug(other):"");
 if(t.stage)c+="__stage-"+t.stage;
 if(t.city)c+="__city-"+t.city;
 if(t.storm)c+="__storm-"+t.storm;
 return c;
}
var css=document.createElement("style");css.textContent=".amr-heard{margin:14px 0;text-align:left}.amr-heard p{font-weight:700;margin:0 0 8px;font-size:15px}.amr-heard .opt{font-weight:400;color:inherit;opacity:.85;font-size:13px}.amr-chips{display:flex;flex-wrap:wrap;gap:8px}.amr-chips button{border:1.5px solid #cbd5e1;background:#fff;color:#0f2a4a;border-radius:999px;padding:9px 14px;font-size:14px;cursor:pointer;min-height:44px}.amr-chips button[aria-pressed='true']{background:#0f2a4a;color:#fff;border-color:#0f2a4a}.amr-heard input{margin-top:8px;width:100%;box-sizing:border-box;padding:11px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:15px}.amr-review-prompt{margin-top:14px;background:#fbf7ea;border:1px solid #e7d9a8;border-radius:12px;padding:14px;text-align:center}.amr-review-prompt a{font-weight:800;color:#0f2a4a}";
document.head.appendChild(css);
function buildChips(container){
 if(container.querySelector(".amr-heard"))return;
 var wrap=document.createElement("div");wrap.className="amr-heard";
 wrap.innerHTML="<p>Where did you learn about ApproveMyRoof? <span class='opt'>(optional, one tap)</span></p><div class='amr-chips' role='group' aria-label='Where did you learn about ApproveMyRoof'></div><input data-heard-other type='text' maxlength='80' placeholder='Tell us where (optional)' style='display:none' aria-label='Other source'>";
 var chips=wrap.querySelector(".amr-chips"),other=wrap.querySelector("[data-heard-other]");
 OPTS.forEach(function(o){
  var b=document.createElement("button");b.type="button";b.textContent=o[1];b.setAttribute("data-heard-chip",o[0]);b.setAttribute("aria-pressed",current()===o[0]?"true":"false");
  if(current()===o[0]&&o[0]==="other")other.style.display="block";
  b.addEventListener("click",function(){
   var was=b.getAttribute("aria-pressed")==="true";
   chips.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed","false")});
   b.setAttribute("aria-pressed",was?"false":"true");
   other.style.display=(!was&&o[0]==="other")?"block":"none";
   tags.heard=was?"":o[0];saveTags(tags);
   try{if(was)localStorage.removeItem(KEY);else localStorage.setItem(KEY,o[0])}catch(e){}
   tagBuyLinks();
  });
  chips.appendChild(b);
 });
 container.appendChild(wrap);
}

/* --- Form guard: honeypot + time-trap + soft throttle ---
   Bot fill / instant no-interaction submit = silently fake-success (201,
   NO insert), so no welcome email/alert fires. Honest limit: this only
   guards the browser path — a script POSTing straight to Supabase with the
   public publishable key bypasses it. Real fix = Turnstile + Edge Function
   rate limit (TURNSTILE-RATELIMIT-PREP.md). */
var AMR_LOAD_T=Date.now(),AMR_INTERACTED=false,AMR_SUBMITS=[];
["pointerdown","keydown","touchstart","focusin"].forEach(function(ev){
  document.addEventListener(ev,function(){AMR_INTERACTED=true},{capture:true,passive:true});
});
function amrHoneypot(f){
  if(!f.querySelector("input[type='email']")&&!f.hasAttribute("data-lead-form"))return;
  if(f.querySelector("input[name='amr_hp_field']"))return;
  if(!f.getAttribute("data-amr-born"))f.setAttribute("data-amr-born",String(Date.now()));
  var hp=document.createElement("input");
  hp.type="text";hp.name="amr_hp_field";hp.value="";
  hp.setAttribute("tabindex","-1");hp.setAttribute("autocomplete","off");
  hp.setAttribute("aria-hidden","true");
  hp.style.cssText="position:absolute!important;left:-9999px!important;top:auto;width:1px;height:1px;opacity:0;pointer-events:none";
  var lab=document.createElement("label");
  lab.setAttribute("aria-hidden","true");
  lab.style.cssText="position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden";
  lab.textContent="Leave this field empty";
  lab.appendChild(hp);f.appendChild(lab);
}
function amrIsBot(){
  var filled=false;
  document.querySelectorAll("input[name='amr_hp_field']").forEach(function(el){
    if(el.value&&el.value.trim()!=="")filled=true;
  });
  if(filled)return true;
  if(!AMR_INTERACTED&&(Date.now()-AMR_LOAD_T)<2500)return true;
  /* soft throttle: >3 capture submits / 10 min from this browser */
  var now=Date.now();AMR_SUBMITS=AMR_SUBMITS.filter(function(t){return now-t<600000});
  if(AMR_SUBMITS.length>=3)return true;
  AMR_SUBMITS.push(now);
  return false;
}
function amrFakeOk(){
  return Promise.resolve(new Response("{}",{status:201,headers:{"Content-Type":"application/json"}}));
}

function injectForms(){
 document.querySelectorAll("form").forEach(function(f){
  if(!f.querySelector("input[type='email']")&&!f.hasAttribute("data-lead-form"))return;
  amrHoneypot(f);
  if(f.querySelector(".amr-heard"))return;
  var holder=document.createElement("div");
  var btn=f.querySelector("button[type='submit'],input[type='submit'],button.cta");
  if(btn&&btn.parentNode){btn.parentNode.insertBefore(holder,btn)}else{f.appendChild(holder)}
  buildChips(holder);
 });
 var shop=document.querySelector("[data-tab-panel='shop'],#tab-shop,#shop");
 if(shop&&!shop.querySelector(".amr-heard")){
  var card=document.createElement("section");card.className="card";shop.appendChild(card);buildChips(card);
  var rv=document.createElement("div");rv.className="amr-review-prompt";
  rv.innerHTML="<strong>Did ApproveMyRoof help?</strong><br><a href='/reviews/?src=app'>Leave a review — how it helped, how easy it was</a>";
  shop.appendChild(rv);
 }
}
function tagBuyLinks(){
 var t=collectTags();if(!tagList(t).length)return;
 document.querySelectorAll("a[href*='gumroad.com']").forEach(function(a){
  try{var u=new URL(a.href);
   u.searchParams.set("utm_content",tagList(t).join("_").replace(/:/g,"-"));
   a.href=u.toString()}catch(e){}
 });
}
/* fetch wrapper: attach tags to capture + review inserts */
var origFetch=window.fetch.bind(window);
window.fetch=function(input,init){
 var url=typeof input==="string"?input:(input&&input.url)||"";
 var isCapture=/supabase\.co\/rest\/v1\/(email_captures|lead_captures|reviews)/.test(url)&&init&&init.method==="POST"&&init.body;
 if(!isCapture)return origFetch(input,init);
 if(amrIsBot())return amrFakeOk();
 var t=collectTags(),other=otherText();
 var body;try{body=JSON.parse(init.body)}catch(e){return origFetch(input,init)}
 if(!tagList(t).length)return origFetch(input,init).then(function(r){maybePrompt(r);return r});
 var encoded=Object.assign({},body,{utm_campaign:encodeCampaign(body.utm_campaign,t,other)});
 if(/\/reviews/.test(url)&&body.source)encoded.source=body.source+"|"+tagList(t).join(",");
 var withCol=Object.assign({},encoded,{heard_from:t.heard||null,heard_other:other||null,
   stage:t.stage||null,city_tag:t.city||null,storm_tag:t.storm||null,tags:tagList(t)});
 var initCol=Object.assign({},init,{body:JSON.stringify(withCol)});
 var initEnc=Object.assign({},init,{body:JSON.stringify(encoded)});
 return origFetch(input,initCol).then(function(r){
  if(r.status===400)return origFetch(input,initEnc).then(function(r2){maybePrompt(r2);return r2});
  maybePrompt(r);return r;
 }).then(function(r){
  try{if(window.gtag&&(r.ok||r.status===409))window.gtag("event","amr_capture",{heard:t.heard,stage:t.stage,city:t.city,storm:t.storm})}catch(e){}
  return r;
 });
};
function maybePrompt(r){
 if(!r||!(r.ok||r.status===409))return;
 if(document.querySelector(".amr-review-prompt"))return;
 var form=document.querySelector("form .amr-heard");
 var anchor=form?form.closest("form"):null;if(!anchor)return;
 var d=document.createElement("div");d.className="amr-review-prompt";
 d.innerHTML="<strong>One more thing — did this help?</strong><br><a href='/reviews/?src=capture'>Leave a quick review for the next homeowner</a>";
 anchor.appendChild(d);
}
function amrInit(){injectForms();tagBuyLinks();
 if("MutationObserver" in window&&document.body){
  var pending=false;
  var mo=new MutationObserver(function(){
   if(pending)return;pending=true;
   setTimeout(function(){pending=false;injectForms()},250);
  });
  mo.observe(document.body,{childList:true,subtree:true});
  setTimeout(function(){mo.disconnect()},30000);
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",amrInit);
else{amrInit()}
window.AMR_HEARD={current:current,options:OPTS};
window.AMR_TAGS={get:collectTags,list:function(){return tagList(collectTags())},
 _encode:encodeCampaign,_slug:slug,_stageFromPath:stageFromPath,_cityFromPath:cityFromPath};
})();
