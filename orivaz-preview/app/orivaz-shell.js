
(function(){
"use strict";
var KEYS=["orivaz-added","orivaz-done","orivaz-successor","orivaz-mode","orivaz-big","orivaz-large-text","orivaz-ask-records","living360-setup","orivaz-cookie-consent"];
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function truthy(v){return v==="1"||v==="true"||v==="yes"}
// Large text: honor wedge (orivaz-big) and 1.4 shell (orivaz-large-text) settings.
var large=truthy(ls("orivaz-big"))||truthy(ls("orivaz-large-text"));
function applyLarge(){document.documentElement.classList.toggle("orivaz-large",large);
 var b=document.getElementById("orivaz-large-btn");if(b)b.setAttribute("aria-pressed",large?"true":"false");}
applyLarge();
// Migration: same-origin records (1.4 Capacitor / PWA / wedge PWA) are preserved
// and snapshotted. 1.3 Android used a file:// origin, which this app cannot read;
// the notice below says so and offers JSON import instead of pretending.
var found={};KEYS.forEach(function(k){var v=ls(k);if(v!==null&&v!==""&&v!=="[]")found[k]=v});
var migrated=null;try{migrated=JSON.parse(ls("orivaz-migrated-v15")||"null")}catch(e){}
if(Object.keys(found).length&&!migrated){
 migrated={version:"2.3",at:new Date().toISOString(),data:found};
 set("orivaz-migrated-v15",JSON.stringify(migrated));
}
function el(tag,text){var n=document.createElement(tag);if(text)n.textContent=text;return n}
function notice(){
 if(ls("orivaz-v15-notice")==="dismissed")return;
 var box=el("div");box.id="orivaz-notice";box.setAttribute("role","status");
 var n=Object.keys(found).length;
 var msg=n?("Orivaz 2.3 private test (sample data): kept "+n+" saved item(s) from your earlier Orivaz on this device. Export a backup, or dismiss.")
   :"Orivaz 2.3 private test (sample data): if you saved records in the old 1.3 Android app, they cannot be read automatically by this version. Import a backup file if you have one; nothing was deleted by installing over it, but do not uninstall 1.3 until you have checked.";
 box.appendChild(el("p",msg));
 var ios=/iPhone|iPad|iPod/.test(navigator.userAgent)&&!window.navigator.standalone&&!/CriOS|FxiOS/.test(navigator.userAgent);
 if(ios)box.appendChild(el("p","iPhone: tap Share, then Add to Home Screen to install Orivaz. It then works offline."));
 var exp=el("button","Export backup");exp.type="button";
 exp.addEventListener("click",function(){
   var data={};KEYS.concat(["orivaz-migrated-v15"]).forEach(function(k){var v=ls(k);if(v!==null)data[k]=v});
   var a=el("a");a.href=URL.createObjectURL(new Blob([JSON.stringify({orivazBackup:"2.3",data:data},null,2)],{type:"application/json"}));
   a.download="orivaz-backup.json";document.body.appendChild(a);a.click();a.remove();});
 box.appendChild(exp);
 var lab=el("label","Import backup");var inp=el("input");inp.type="file";inp.accept="application/json,.json";
 inp.addEventListener("change",function(){var f=inp.files&&inp.files[0];if(!f||f.size>1048576)return;
   f.text().then(function(t){var j=JSON.parse(t);var d=(j&&j.data)||j;var c=0;
     KEYS.forEach(function(k){if(typeof d[k]==="string"){set(k,d[k]);c++}});
     box.firstChild.textContent="Imported "+c+" saved item(s). Reloading…";
     setTimeout(function(){location.reload()},600);
   }).catch(function(){box.firstChild.textContent="That file could not be read as an Orivaz backup."})});
 lab.appendChild(inp);box.appendChild(lab);
 var dis=el("button","Dismiss");dis.type="button";
 dis.addEventListener("click",function(){set("orivaz-v15-notice","dismissed");box.remove()});
 box.appendChild(dis);document.body.appendChild(box);
}
function bar(){
 var wrap=el("div");wrap.id="orivaz-a11y";
 var v=el("span","Orivaz 2.3");v.id="orivaz-version";v.style.cssText="font:700 11px system-ui;color:#0f1e3d;background:#c9a24b;border-radius:999px;padding:4px 8px;margin-right:6px";wrap.appendChild(v);var b=el("button","A+");b.id="orivaz-large-btn";b.type="button";
 b.setAttribute("aria-label","Large text");b.setAttribute("aria-pressed",large?"true":"false");
 b.addEventListener("click",function(){large=!large;set("orivaz-big",large?"1":"");set("orivaz-large-text",large?"1":"");applyLarge()});
 wrap.appendChild(b);document.body.appendChild(wrap);applyLarge();notice();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bar);else bar();
// PWA offline: web/PWA only. Native Capacitor already bundles every asset;
// a service worker there would only risk stale shells.
var native=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
if(!native&&"serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
 window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(function(){})});
}
})();
