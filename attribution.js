/* ApproveMyRoof attribution + review prompt (Dec 25, 2026)
   Optional one-tap "Where did you learn about ApproveMyRoof?"
   Stored utm-safe in utm_campaign suffix __heard-<value> so it rides
   existing captures + Brian alert email today; tries heard_from column
   first once that migration lands, retries encoded on 400. */
(function(){
"use strict";
var OPTS=[["adjuster","Insurance adjuster"],["agent","Insurance agent"],["friend-family","Friend / family"],["facebook","Facebook"],["instagram","Instagram"],["google","Google search"],["roofer","Roofer / contractor"],["other","Other"]];
var KEY="amr_heard_from";
function slug(s){return (s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)}
var params=new URLSearchParams(location.search);
var preset=params.get("heard")||params.get("ref")||"";
if(preset&&OPTS.some(function(o){return o[0]===preset})){try{localStorage.setItem(KEY,preset)}catch(e){}}
function current(){var el=document.querySelector("[data-heard-chip][aria-pressed='true']");if(el)return el.getAttribute("data-heard-chip");try{return localStorage.getItem(KEY)||""}catch(e){return ""}}
function otherText(){var el=document.querySelector("[data-heard-other]");return el?el.value.trim():""}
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
   try{if(was)localStorage.removeItem(KEY);else localStorage.setItem(KEY,o[0])}catch(e){}
   tagBuyLinks();
  });
  chips.appendChild(b);
 });
 container.appendChild(wrap);
}
function injectForms(){
 document.querySelectorAll("form").forEach(function(f){
  if(!f.querySelector("input[type='email']")&&!f.hasAttribute("data-lead-form"))return;
  if(f.querySelector(".amr-heard"))return;
  var holder=document.createElement("div");
  var btn=f.querySelector("button[type='submit'],input[type='submit'],button.cta");
  if(btn&&btn.parentNode){btn.parentNode.insertBefore(holder,btn)}else{f.appendChild(holder)}
  buildChips(holder);
 });
 /* App: Shop tab gets heard card + review card */
 var shop=document.querySelector("[data-tab-panel='shop'],#tab-shop,#shop");
 if(shop&&!shop.querySelector(".amr-heard")){
  var card=document.createElement("section");card.className="card";shop.appendChild(card);buildChips(card);
  var rv=document.createElement("div");rv.className="amr-review-prompt";
  rv.innerHTML="<strong>Did ApproveMyRoof help?</strong><br><a href='/reviews/?src=app'>Leave a review — how it helped, how easy it was</a>";
  shop.appendChild(rv);
 }
}
function tagBuyLinks(){
 var h=current();if(!h)return;
 document.querySelectorAll("a[href*='gumroad.com']").forEach(function(a){
  try{var u=new URL(a.href);u.searchParams.set("utm_content","heard-"+h);a.href=u.toString()}catch(e){}
 });
}
/* fetch wrapper: attach attribution to capture inserts */
var origFetch=window.fetch.bind(window);
window.fetch=function(input,init){
 var url=typeof input==="string"?input:(input&&input.url)||"";
 var isCapture=/supabase\.co\/rest\/v1\/(email_captures|lead_captures)/.test(url)&&init&&init.method==="POST"&&init.body;
 if(!isCapture)return origFetch(input,init);
 var h=current();if(!h)return origFetch(input,init).then(function(r){maybePrompt(r);return r});
 var body;try{body=JSON.parse(init.body)}catch(e){return origFetch(input,init)}
 if(body.utm_campaign&&/__heard-/.test(body.utm_campaign))return origFetch(input,init);
 var other=h==="other"&&otherText()?"-"+slug(otherText()):"";
 var encoded=Object.assign({},body,{utm_campaign:(body.utm_campaign||"capture")+"__heard-"+h+other});
 var withCol=Object.assign({},encoded,{heard_from:h,heard_other:otherText()||null});
 var initCol=Object.assign({},init,{body:JSON.stringify(withCol)});
 var initEnc=Object.assign({},init,{body:JSON.stringify(encoded)});
 return origFetch(input,initCol).then(function(r){
  if(r.status===400)return origFetch(input,initEnc).then(function(r2){maybePrompt(r2);return r2});
  maybePrompt(r);return r;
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
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){injectForms();tagBuyLinks()});
else{injectForms();tagBuyLinks()}
window.AMR_HEARD={current:current,options:OPTS};
})();
