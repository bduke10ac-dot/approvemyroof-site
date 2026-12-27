/* Maddie help bubble + thank-you presence (Dec 25, 2026).
   Maddie cartoon, plain orange shirt (Brian-approved candidate A Dec 25, 2026; same avatar asset as
   maddie-widget.js / app icon) — never redrawn. Friendly guide,
   not a pop-up ad: fixed position (no layout shift), dismissible
   for the session, hidden after a capture. No pricing/legal copy.
   Loaded with defer; ~14KB total incl. avatar, cached site-wide. */
(function () {
  "use strict";
  if (window.__amrMaddieHelp) return;
  window.__amrMaddieHelp = true;
  var AVATAR = "data:image/webp;base64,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";

  /* Maddie pic beside a Maddie mention (Brian Dec 26, 2026) — but NEVER
     double up: if Maddie is already pictured anywhere in the same area
     (button, card, section, header/footer, bubble), skip. One per area. */
  function maddiePicDecorate(root){
    try{
      function isMaddieImg(img){
        if(!img||img.tagName!=='IMG')return false;
        var s=((img.className||'')+' '+(img.alt||'')+' '+(img.getAttribute('data-maddie-avatar')!==null?'maddie':'')+' '+(img.getAttribute('src')||'')).toLowerCase();
        if(/maddie/.test(s))return true;
        var p=img.closest('.amrh-pill,.amrh-card,.amrh-thanks,.amr-maddie-btn,.maddie-card,[class*="maddie"]');
        return !!p;
      }
      function areaOf(el){
        /* Button/card/section wins over the inner text block, so a Maddie
           pic elsewhere in that area counts and we never add a second. */
        return el.closest('button,a,[role="button"],.amrh-pill,.amrh-card,.amrh-thanks,.amr-maddie-btn')
          || el.closest('.card,[class*="card"],section,article,header,footer,nav,form,li,td')
          || el.closest('label,h1,h2,h3,h4,p') || el.parentElement;
      }
      function areaHasMaddie(el,except){
        var a=areaOf(el); if(!a)return false;
        var imgs=a.querySelectorAll('img');
        var btnArea=/^(BUTTON|A)$/.test(a.tagName)||a.getAttribute('role')==='button';
        for(var i=0;i<imgs.length;i++){if(imgs[i]!==except&&(btnArea||isMaddieImg(imgs[i])))return true;}
        return false;
      }
      /* Cleanup pass: remove decorator pics that duplicate a Maddie pic
         already in the area, and keep only the first decorator per area. */
      var seen=[];
      document.querySelectorAll('img.maddie-pic').forEach(function(img){
        var a=areaOf(img);
        var btnA=a&&(/^(BUTTON|A)$/.test(a.tagName)||a.getAttribute('role')==='button');var others=a?Array.prototype.filter.call(a.querySelectorAll('img'),function(o){return o!==img&&!o.classList.contains('maddie-pic')&&(btnA||isMaddieImg(o));}):[];
        if(others.length||seen.indexOf(a)>-1){img.remove();return;}
        if(a)seen.push(a);
      });
      var walker=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
        if(!/Maddie/.test(n.nodeValue))return NodeFilter.FILTER_REJECT;
        var p=n.parentElement; if(!p)return NodeFilter.FILTER_REJECT;
        if(p.closest('script,style,title,option,textarea,.amrh-card,.amrh-pill,.amrh-thanks,.amr-maddie-btn,.amr-video,[data-maddie-video],[data-maddie-pic-done]'))return NodeFilter.FILTER_REJECT;
        if(areaHasMaddie(p))return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;}});
      var nodes=[]; while(walker.nextNode())nodes.push(walker.currentNode);
      nodes.forEach(function(n){
        var p=n.parentElement; if(!p||areaHasMaddie(p))return;
        var img=document.createElement('img'); img.src=AVATAR; img.alt='Maddie the dog';
        img.className='maddie-pic'; img.width=28; img.height=28;
        img.style.cssText='width:28px;height:28px;border-radius:50%;object-fit:cover;vertical-align:-8px;margin-right:7px;display:inline-block';
        n.parentNode.insertBefore(img,n);
      });
    }catch(e){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){maddiePicDecorate()});
  else maddiePicDecorate();
  [600,1800,3500].forEach(function(ms){setTimeout(function(){maddiePicDecorate()},ms)});

  var path = location.pathname;

  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function track(ev, label) { try { if (window.gtag) window.gtag("event", ev, { label: label || path }); } catch (e) {} }

  var css = document.createElement("style");
  css.textContent =
    "body:has([aria-label^=\"Ask Maddie\"]) .amrh-pill,body:has([aria-label^=\"Ask Maddie\"]) .amrh-x{display:none!important}" +
    ".amrh-pill{width:auto;max-width:calc(100vw - 94px);position:fixed;right:66px;bottom:max(14px,env(safe-area-inset-bottom));z-index:9997;display:flex;align-items:center;gap:9px;background:#0f2a4a;border:2px solid #f5b921;border-radius:999px;padding:6px 18px 6px 6px;min-height:60px;box-sizing:border-box;box-shadow:0 10px 28px rgba(15,42,74,.35);cursor:pointer;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;opacity:0;transform:translateY(10px);pointer-events:none;transition:opacity .35s ease,transform .35s ease}" +
    ".amrh-pill.on{opacity:1;transform:none;pointer-events:auto}" +
    ".amrh-pill img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 16%;background:#fff;display:block}" +
    ".amrh-pill b{display:block;color:#fff;font-size:15px;white-space:nowrap;line-height:1.15;text-align:left}" +
    ".amrh-pill span{display:block;color:#ffe08a;font-size:13px;font-weight:700;white-space:nowrap;text-align:left}" +
    ".amrh-x{width:44px;min-width:44px;max-width:44px;flex:none;padding:0;box-sizing:border-box;position:fixed;right:14px;bottom:max(22px,calc(env(safe-area-inset-bottom) + 22px));z-index:9999;height:44px;min-height:44px;max-height:44px;border-radius:50%;border:2px solid #f5b921;background:#0f2a4a;color:#fff;font-size:20px;line-height:1;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .35s ease;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(15,42,74,.45)}" +
    ".amrh-x.on{opacity:1;pointer-events:auto}" +
    ".amrh-card{position:fixed;right:14px;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 68px);z-index:9998;width:min(322px,calc(100vw - 28px));background:#fff;border-radius:18px;box-shadow:0 18px 44px rgba(15,42,74,.35);padding:16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2937;box-sizing:border-box}" +
    ".amrh-row{display:flex;align-items:center;gap:11px}" +
    ".amrh-row img{width:52px;height:52px;border-radius:50%;object-fit:cover;object-position:50% 16%;border:2px solid #c9a227;background:#fff;flex:none}" +
    ".amrh-says{color:#8a6d14;font-weight:800;font-size:11px;letter-spacing:1.6px;text-transform:uppercase}" +
    ".amrh-copy{font-size:15px;line-height:1.5;margin:10px 0 14px}" +
    ".amrh-btn{display:block;text-align:center;text-decoration:none;font-weight:800;font-size:16px;padding:14px 16px;border-radius:12px;background:#c9a227;color:#0f2a4a}" +
    ".amrh-btn2{display:block;text-align:center;text-decoration:none;font-weight:700;font-size:15px;padding:12px 16px;border-radius:12px;border:2px solid #0f2a4a;color:#0f2a4a;margin-top:9px}" +
    ".amrh-close{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;background:transparent;font-size:20px;color:#6b7280;cursor:pointer}" +
    ".amrh-thanks{display:flex;align-items:center;gap:11px;text-align:left;background:rgba(201,162,39,.14);border:1px solid rgba(201,162,39,.55);border-radius:14px;padding:11px 13px;margin:0 0 12px}" +
    ".amrh-thanks img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 16%;border:2px solid #c9a227;background:#fff;flex:none}" +
    ".amrh-thanks p{margin:0;font-size:14.5px;line-height:1.45;color:#0f2a4a}" +
    "@media (prefers-reduced-motion:reduce){.amrh-pill,.amrh-x{width:44px;min-width:44px;max-width:44px;flex:none;padding:0;box-sizing:border-box;position:fixed;right:14px;bottom:max(22px,calc(env(safe-area-inset-bottom) + 22px));z-index:9999;height:44px;min-height:44px;max-height:44px;border-radius:50%;border:2px solid #f5b921;background:#0f2a4a;color:#fff;font-size:20px;line-height:1;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .35s ease;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(15,42,74,.45)}";
  document.head.appendChild(css);

  /* Fill any static step-guide avatar slots (reserved size = no shift) */
  document.querySelectorAll("img[data-maddie-avatar]").forEach(function (img) {
    img.src = AVATAR;
  });

  /* ---- Thank-you presence on capture success ---- */
  function maddieThanks(el) {
    if (!el || el.querySelector(".amrh-thanks")) return;
    var row = document.createElement("div");
    row.className = "amrh-thanks";
    row.innerHTML = '<img alt="Maddie, your ApproveMyRoof guide" width="46" height="46">' +
      "<p><strong>Maddie says:</strong> You're in. Download it now, then start with the " +
      "15-minute photo walk — ground level, no ladder, one step at a time.</p>";
    row.querySelector("img").src = AVATAR;
    el.insertBefore(row, el.firstChild);
    store("amr-maddie-captured", "1");
    hideBubble();
    track("maddie_thankyou_shown");
  }
  ["captureMsg", "fc-msg"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el || !("MutationObserver" in window)) return;
    var done = false;
    new MutationObserver(function () {
      if (done) return;
      var t = el.textContent || "";
      if (/you're in|got it|on the list|download your|sent/i.test(t) && !/couldn't|did not|valid email/i.test(t)) {
        done = true;
        maddieThanks(el);
      }
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* ---- Help bubble ---- */
  var pill = null, xBtn = null, card = null;
  function hideBubble() {
    [pill, xBtn, card].forEach(function (n) { if (n) n.remove(); });
    pill = xBtn = card = null;
  }
  if (store("amr-maddie-dismissed") || store("amr-maddie-captured")) return;
  /* Kit/measure/etc. already carry the Maddie chat bubble — never two Maddies */
  if (document.querySelector(".amr-maddie-btn") ||
      document.querySelector('script[src*="maddie-widget"]')) return;

  var onMini = /\/mini-pack\/?$/.test(path);
  var onCheck = /\/free-checklist\/?$/.test(path);
  var utm = "?utm_source=maddie-bubble&utm_medium=help&utm_campaign=first-48-hours";
  var copy, primary, secondary;
  if (onMini) {
    copy = "You're in the right place. One job: your email, and your free mini-pack download appears right here on this page.";
    primary = ["Email Me the Free Mini-Pack", "#captureEmail"];
    secondary = ["See the Free 6-Step Checklist", "/free-checklist/" + utm];
  } else if (onCheck) {
    copy = "Start with step 1 — photos from the ground. Want it all in one PDF? The free mini-pack walks you through the first 48 hours.";
    primary = ["Get the Free Mini-Pack", "/mini-pack/" + utm];
    secondary = ["Email Me This Checklist", "#fc-email"];
  } else {
    copy = "Storm damage is stressful. Knowing your next step shouldn't be. Grab the free mini-pack — what to photograph, write down, and get in writing.";
    primary = ["Get the Free Mini-Pack", "/mini-pack/" + utm];
    secondary = ["Free 6-Step Checklist", "/free-checklist/" + utm];
  }

  pill = document.createElement("button");
  pill.type = "button";
  pill.className = "amrh-pill";
  pill.setAttribute("aria-label", "Maddie can help — open free mini-pack and checklist options");
  pill.innerHTML = '<img alt="" width="46" height="46"><span><b>Maddie</b><span>Need a hand?</span></span>';
  pill.querySelector("img").src = AVATAR;

  xBtn = document.createElement("button");
  xBtn.type = "button";
  xBtn.className = "amrh-x";
  xBtn.textContent = "×";
  xBtn.setAttribute("aria-label", "Dismiss Maddie help for this visit");
  xBtn.onclick = function () {
    store("amr-maddie-dismissed", "1");
    track("maddie_bubble_dismiss");
    hideBubble();
  };

  pill.onclick = function () {
    if (card) { card.remove(); card = null; return; }
    card = document.createElement("div");
    card.className = "amrh-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Maddie says");
    card.innerHTML =
      '<button type="button" class="amrh-close" aria-label="Close Maddie help">×</button>' +
      '<div class="amrh-row"><img alt="Maddie, your ApproveMyRoof guide" width="52" height="52">' +
      '<div><div class="amrh-says">Maddie says</div><strong>One step at a time.</strong></div></div>' +
      '<p class="amrh-copy"></p>' +
      '<a class="amrh-btn"></a><a class="amrh-btn2"></a>';
    card.querySelector("img").src = AVATAR;
    card.querySelector(".amrh-copy").textContent = copy;
    var a1 = card.querySelector(".amrh-btn"), a2 = card.querySelector(".amrh-btn2");
    a1.textContent = primary[0]; a1.href = primary[1];
    a2.textContent = secondary[0]; a2.href = secondary[1];
    [a1, a2].forEach(function (a) {
      a.addEventListener("click", function () {
        track("maddie_bubble_click", a.textContent);
        if (a.getAttribute("href").charAt(0) === "#") {
          var t = document.querySelector(a.getAttribute("href"));
          if (t) { setTimeout(function () { t.focus({ preventScroll: false }); }, 60); }
          card.remove(); card = null;
        }
      });
    });
    card.querySelector(".amrh-close").onclick = function () { card.remove(); card = null; };
    if (pill.dataset.lift) {
      card.style.bottom = "calc(max(14px,env(safe-area-inset-bottom)) + " +
        (parseInt(pill.dataset.lift, 10) + 68) + "px)";
    }
    document.body.appendChild(card);
    track("maddie_bubble_open");
  };

  document.body.appendChild(pill);
  document.body.appendChild(xBtn);
  /* Sit above any sticky bottom CTA bar (e.g. homepage) instead of under it */
  function applyLift() {
  var lift = 0;
  document.querySelectorAll("body > *, body > * > *").forEach(function (el) {
    if (el === pill || el === xBtn || lift) return;
    var cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.position === "fixed" && r.bottom >= innerHeight - 2 && r.height >= 40 &&
        r.height <= 180 && r.width > innerWidth * 0.6) lift = Math.round(r.height) + 10;
  });
  if (lift) {
    pill.style.bottom = "calc(max(14px,env(safe-area-inset-bottom)) + " + lift + "px)";
    xBtn.style.bottom = "calc(max(14px,env(safe-area-inset-bottom)) + " + (lift - 6) + "px)";
    pill.dataset.lift = lift;
  }
  }
  applyLift();
  /* Gentle entrance after load — fixed position, so zero layout shift */
  /* amr-visual-fix-2026-12-25: one Maddie per surface */
  function hasAskMaddie() {
    return !!document.querySelector('[aria-label^="Ask Maddie"],.amr-maddie-btn');
  }
  setTimeout(function () {
    if (hasAskMaddie()) { hideBubble(); return; }
    applyLift();
    if (pill) pill.classList.add("on");
    if (xBtn) xBtn.classList.add("on");
  }, 1000);
  setTimeout(function () { if (hasAskMaddie()) hideBubble(); }, 2800);
  /* tailfix1 watchdog: SPA hydration can wipe the pill from body (e.g. /start/);
     re-append while no Ask Maddie exists. hideBubble() nulls pill, so a real
     Ask/dismiss/capture never resurrects it. */
  var amrSingle=setInterval(function(){
    if(hasAskMaddie()){hideBubble();clearInterval(amrSingle);return}
    if(pill&&!document.contains(pill)){document.body.appendChild(pill);pill.classList.add("on")}
    if(xBtn&&!document.contains(xBtn)){document.body.appendChild(xBtn);xBtn.classList.add("on")}
  },500);
  setTimeout(function(){clearInterval(amrSingle)},60000);document.body.style.paddingBottom="110px";if("MutationObserver" in window){var mo3=new MutationObserver(function(){if(hasAskMaddie()){hideBubble();mo3.disconnect()}});mo3.observe(document.body,{childList:true,subtree:true});setTimeout(function(){mo3.disconnect()},20000);}
  setTimeout(applyLift, 2800);
})();
