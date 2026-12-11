/* ApproveMyRoof static-page analytics + UTM capture.
   Used by public/calculator.html and public/measure/index.html, which
   are copied verbatim at build time and cannot read VITE_* env vars.
   The React app uses src/lib/analytics.ts + src/lib/utm.ts instead;
   keep the storage key and sanitizing in sync with those files.
   Docs: ANALYTICS-UTM.md (app root).

   TO ENABLE: fill in one or both values below (same values as the
   app's VITE_GA4_ID / VITE_PLAUSIBLE_DOMAIN env vars) and redeploy.
   Empty = no analytics scripts load; UTM capture still runs so lead
   forms attach attribution either way. */
window.AMR_ANALYTICS = {
  ga4Id: "", /* e.g. "G-XXXXXXXXXX" — from analytics.google.com */
  plausibleDomain: "" /* e.g. "approvemyroof.com" — bare domain */
};

(function () {
  "use strict";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var STORAGE_KEY = "amr_utm_v1"; /* must match src/lib/utm.ts */

  function sanitize(v) {
    if (typeof v !== "string") return "";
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
  if (cfg.plausibleDomain) {
    var p = document.createElement("script");
    p.defer = true;
    p.dataset.domain = String(cfg.plausibleDomain).replace(/^https?:\/\//, "").replace(/\/$/, "");
    p.src = "https://plausible.io/js/script.js";
    document.head.appendChild(p);
  }
  if (cfg.ga4Id && /^G-[A-Z0-9]{4,}$/i.test(cfg.ga4Id)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", cfg.ga4Id, { anonymize_ip: true });
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.ga4Id);
    document.head.appendChild(g);
  }

  /* Fire an event to whichever analytics is loaded, with session UTMs.
     Never pass PII (name/email/phone/address/ZIP) as props. */
  window.amrTrack = function (event, props) {
    try {
      var merged = {}, utm = storedUtm(), k;
      for (k in utm) merged[k] = utm[k];
      if (props) for (k in props) merged[k] = props[k];
      if (window.plausible) window.plausible(event, { props: merged });
      if (window.gtag) window.gtag("event", event, merged);
    } catch (e) { /* analytics must never break the page */ }
  };
})();
