/* ApproveMyRoof static-page analytics + UTM capture.
   Used by public/calculator.html and public/measure/index.html, which
   are copied verbatim at build time and cannot read VITE_* env vars
   at runtime. The React app uses src/lib/analytics.ts + src/lib/utm.ts
   instead; keep the storage key, sanitizing, and PII rules in sync
   with those files. Docs: ANALYTICS-UTM.md (app root).

   ACTIVATION IS ENV-ONLY: scripts/inject-analytics-config.mjs runs
   at build time and stamps VITE_GA4_ID / VITE_PLAUSIBLE_DOMAIN from
   the deploy host's env into the __AMR_*__ placeholders below in the
   BUILT dist copy. Never hand-edit a real ID into this source file.
   Unstamped (raw public/ deploy) or empty env = placeholders fail
   validation, no analytics scripts load; UTM capture still runs so
   lead forms attach attribution either way. */
window.AMR_ANALYTICS = {
  ga4Id: "G-DZM7B3R5Q6",
  plausibleDomain: ""
};

(function () {
  "use strict";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var STORAGE_KEY = "amr_utm_v1"; /* must match src/lib/utm.ts */

  /* PII-shaped values (email / phone / bare ZIP) are dropped whole,
     never slugified into storage. Mirrors isPiiLikeValue in utm.ts. */
  function isPiiLike(v) {
    if (typeof v !== "string") return false;
    var t = v.trim();
    if (/@/.test(t)) return true;
    if (/^\d{5}(-\d{4})?$/.test(t)) return true;
    var digits = t.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length / Math.max(t.length, 1) > 0.5) return true;
    if (/\d{7,}/.test(t)) return true;
    return false;
  }

  function sanitize(v) {
    if (typeof v !== "string" || isPiiLike(v)) return "";
    return v.toLowerCase().trim()
      .replace(/['’]/g, "")
      .replace(/\./g, "-")
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^[-._]+|[-._]+$/g, "")
      .slice(0, 80)
      .replace(/[-._]+$/, "");
  }

  function storedUtm() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw), out = {};
      UTM_KEYS.forEach(function (k) {
        var v = sanitize(parsed && parsed[k]);
        if (v) out[k] = v;
      });
      return out;
    } catch (e) { return {}; }
  }

  /* Capture utm_* from this URL (last-touch within the session);
     otherwise fall back to what an earlier page this session captured. */
  function captureUtm() {
    var out = {};
    try {
      var params = new URLSearchParams(window.location.search);
      UTM_KEYS.forEach(function (k) {
        var v = sanitize(params.get(k) || "");
        if (v) out[k] = v;
      });
    } catch (e) { /* malformed query — no attribution */ }
    if (Object.keys(out).length) {
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(out)); } catch (e) {}
      return out;
    }
    return storedUtm();
  }

  window.amrUtm = captureUtm;
  captureUtm();

  var cfg = window.AMR_ANALYTICS || {};
  var domain = String(cfg.plausibleDomain || "").trim()
    .replace(/^https?:\/\//i, "").replace(/\/$/, "").toLowerCase();
  /* Bare hostname only — rejects the unstamped placeholder and junk. */
  if (/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(domain)) {
    var p = document.createElement("script");
    p.defer = true;
    p.dataset.domain = domain;
    p.src = "https://plausible.io/js/script.js";
    document.head.appendChild(p);
  }
  var ga4Id = String(cfg.ga4Id || "").trim().toUpperCase();
  if (/^G-[A-Z0-9]{4,}$/.test(ga4Id)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ga4Id, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ga4Id);
    document.head.appendChild(g);
  }

  /* Event-prop allowlist — mirrors sanitizeEventProps in
     src/lib/analytics.ts. Anything else (name/email/phone/address/
     ZIP) is stripped here, never sent. */
  var ALLOWED = {
    utm_source: 1, utm_medium: 1, utm_campaign: 1, utm_content: 1,
    utm_term: 1, source: 1, slug: 1, label: 1, price: 1, in_service_area: 1
  };

  /* Fire an event to whichever analytics is loaded, with session UTMs. */
  window.amrTrack = function (event, props) {
    try {
      var merged = {}, utm = storedUtm(), k, v;
      for (k in utm) merged[k] = utm[k];
      if (props) for (k in props) {
        if (!ALLOWED[k]) continue;
        v = props[k];
        if (typeof v === "number" && isFinite(v)) merged[k] = v;
        else if (typeof v === "string" && sanitize(v)) merged[k] = sanitize(v);
      }
      if (window.plausible) window.plausible(event, { props: merged });
      if (window.gtag) window.gtag("event", event, merged);
    } catch (e) { /* analytics must never break the page */ }
  };
})();
