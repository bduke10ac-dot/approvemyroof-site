/* Orivaz autofill layer (web / PWA / Android WebView — same file everywhere).
 *
 * Why a layer instead of editing every form: the app has 100+ pages of forms
 * and new ones keep landing. This scans the DOM (and watches for new nodes),
 * then gives every field the autocomplete token, type, inputmode, name and
 * label a browser / password manager / Android Autofill needs to fill it.
 * Fields that already declare a real autocomplete token are left alone;
 * autocomplete="off" is removed/replaced (it blocks password managers and
 * Android autofill and helps nobody here).
 *
 * Also: saved-profile prefill (name/email/phone/org/address the user typed
 * before on this device — never passwords or one-time codes) and Nominatim
 * (OpenStreetMap) address suggestions that fill city/state/ZIP siblings.
 * Opt out per field with data-no-autofill / data-no-prefill / data-no-suggest.
 */
(function () {
  "use strict";
  if (window.__orivazAutofill) return;
  window.__orivazAutofill = true;

  var PROFILE_KEY = "orivaz.profile.v1";
  var PROFILE_TOKENS = {
    name: 1, "given-name": 1, "family-name": 1, email: 1, tel: 1,
    organization: 1, "street-address": 1, "address-line2": 1,
    "address-level2": 1, "address-level1": 1, "postal-code": 1,
    "country-name": 1, bday: 1,
  };
  var NAME_ATTR = {
    name: "name", "given-name": "given-name", "family-name": "family-name",
    email: "email", username: "username", tel: "tel",
    organization: "organization", "street-address": "address",
    "address-line1": "address-line1", "address-line2": "address-line2",
    "address-level2": "city", "address-level1": "state",
    "postal-code": "zip", "country-name": "country",
    "current-password": "password", "new-password": "new-password",
    "one-time-code": "one-time-code", url: "url", bday: "bday",
  };
  // Contexts that mean "somebody else" — autocomplete token still applies,
  // but never prefill the signed-in user's own saved profile into them.
  var OTHER_PERSON = /invitee|their|next owner|recipient|transfer to|emergency|spouse|beneficiary|tenant|landlord|seller|sample|fake|search|tester|label/;

  function norm(s) {
    return String(s || "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  /* Pure classifier (unit-tested): field context text -> autofill spec. */
  function classify(rawText, type) {
    var t = " " + norm(rawText) + " ";
    type = (type || "text").toLowerCase();
    if (type === "search" || /\b(search|filter|find a|look up)\b/.test(t) && !/address/.test(t) || /^\s*search\b/.test(t))
      return { token: null, kind: "search" };
    if (/\b(otp|one time|verification code|verify code|auth code|security code|2fa|two factor|confirmation code)\b/.test(t))
      return { token: "one-time-code", inputmode: "numeric", pattern: "[0-9]*", autocapitalize: "none" };
    if (type === "password" || /\b(password|passcode)\b/.test(t)) {
      var isNew = /\b(new|confirm|create|set|choose|repeat|sign up|signup|register|reset)\b/.test(t);
      return { token: isNew ? "new-password" : "current-password", type: "password" };
    }
    if (/\b(user ?name|login id|user id)\b/.test(t))
      return { token: "username", autocapitalize: "none", spellcheck: false };
    if (type === "email" || /\b(e ?mail)\b/.test(t) || /@[\w.-]+\.[a-z]{2,}/.test(t))
      return { token: "email", type: "email", inputmode: "email", autocapitalize: "none", spellcheck: false };
    if (/\bname\b/.test(t) && /\bphone\b/.test(t)) return { token: null }; // mixed "name and phone" field
    if (type === "tel" || /\b(phone|mobile|cell|telephone|tel)\b/.test(t))
      return { token: "tel", type: "tel", inputmode: "tel" };
    if (/\b(zip|postal)\b/.test(t))
      return { token: "postal-code", inputmode: "numeric", pattern: "[0-9]*", autocapitalize: "none" };
    if (/\b(city|town)\b/.test(t) && !/search/.test(t))
      return { token: "address-level2", autocapitalize: "words" };
    if (/\bstate\b/.test(t) && !/statement|state board|real estate/.test(t))
      return { token: "address-level1", autocapitalize: "words" };
    if (/\bcountry\b/.test(t))
      return { token: "country-name", autocapitalize: "words" };
    if (/\b(apt|apartment|suite|unit|address line 2|line 2)\b/.test(t))
      return { token: "address-line2" };
    if (/\b(street|address|addr)\b/.test(t))
      return { token: "street-address", suggest: true };
    if (/\b(company|business|organization|organisation|firm|brokerage|employer|your company)\b/.test(t))
      return { token: "organization", autocapitalize: "words" };
    if (/\b(first name|given name)\b/.test(t))
      return { token: "given-name", autocapitalize: "words" };
    if (/\b(last name|family name|surname)\b/.test(t))
      return { token: "family-name", autocapitalize: "words" };
    if (/\b(full name|your name|contact name|owner name|name)\b/.test(t) &&
        !/\b(property|home|portfolio|file|document|report|template|plan|project|room|pet|product|brand|model|title|street|city|state|user|display name of)\b/.test(t))
      return { token: "name", autocapitalize: "words" };
    if (/\b(display name)\b/.test(t))
      return { token: "name", autocapitalize: "words" };
    if (type === "url" || /\b(website|url|web site)\b/.test(t))
      return { token: "url", type: "url", inputmode: "url", autocapitalize: "none", spellcheck: false };
    if (/\b(date of birth|birthday|birth date|dob)\b/.test(t))
      return { token: "bday" };
    if (/\b(card number|credit card)\b/.test(t))
      return { token: "cc-number", inputmode: "numeric", autocapitalize: "none" };
    if (/\b(invite code|invitation token|token|code)\b/.test(t))
      return { token: null, kind: "code", autocapitalize: "characters", spellcheck: false };
    if (/\b(price|cost|amount|budget|value|payment|rent|fee|salary|income)\b|\$/.test(t))
      return { token: null, inputmode: "decimal" };
    if (/\b(year|square feet|sq ?ft|quantity|count|months|bedrooms?|bathrooms?|stories|acres|mileage|age)\b/.test(t))
      return { token: null, inputmode: "numeric" };
    return { token: null };
  }

  function fieldContext(el) {
    var parts = [el.id, el.name, el.placeholder, el.getAttribute("aria-label")];
    var label = null;
    if (el.id) {
      var esc = window.CSS && CSS.escape ? CSS.escape(el.id) : el.id.replace(/["\\]/g, "\\$&");
      label = document.querySelector('label[for="' + esc + '"]');
    }
    if (!label) label = el.closest("label");
    if (!label && el.parentElement) {
      // Single-input wrapper: a sibling <label> is this field's label.
      var sib = el.parentElement.querySelector(":scope > label");
      if (sib && el.parentElement.querySelectorAll("input,select,textarea").length === 1) label = sib;
    }
    if (label) parts.push(label.textContent);
    return { text: parts.filter(Boolean).join(" "), label: label };
  }

  function loadProfile() {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") || {}; }
    catch (e) { return {}; }
  }
  function saveProfile(token, value) {
    if (!PROFILE_TOKENS[token] || !value || value.length > 200) return;
    try {
      var p = loadProfile();
      if (p[token] === value) return;
      p[token] = value;
      localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    } catch (e) { /* storage unavailable (private mode) — prefill just won't persist */ }
  }

  /* Set a value the way React/Vue controlled inputs notice. */
  function setValue(el, value) {
    var proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var setter = Object.getOwnPropertyDescriptor(proto, "value");
    if (setter && setter.set) setter.set.call(el, value); else el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function enhance(el) {
    if (el.dataset.orivazAf || el.hasAttribute("data-no-autofill")) return;
    var type = (el.getAttribute("type") || "text").toLowerCase();
    if (["hidden", "file", "checkbox", "radio", "submit", "button", "image", "range", "color"].indexOf(type) >= 0) return;
    el.dataset.orivazAf = "1";

    var ctx = fieldContext(el);
    var spec = classify(ctx.text, type);
    var existing = (el.getAttribute("autocomplete") || "").trim().toLowerCase();

    // Two password fields in one form: the second is the new one.
    if (spec.token === "current-password" && el.form) {
      var pws = el.form.querySelectorAll('input[type="password"]');
      if (pws.length > 1 && pws[0] !== el) spec.token = "new-password";
    }

    if (existing && existing !== "off" && existing !== "on") {
      spec.token = existing.split(/\s+/).pop(); // respect a declared token
    } else if (spec.token) {
      el.setAttribute("autocomplete", spec.token);
    } else {
      el.removeAttribute("autocomplete"); // kill "off"; default is on
    }
    if (spec.type && (type === "text" || !el.getAttribute("type"))) el.setAttribute("type", spec.type);
    if (spec.inputmode && !el.getAttribute("inputmode")) el.setAttribute("inputmode", spec.inputmode);
    if (spec.pattern && !el.getAttribute("pattern")) el.setAttribute("pattern", spec.pattern);
    if (spec.autocapitalize && !el.getAttribute("autocapitalize")) el.setAttribute("autocapitalize", spec.autocapitalize);
    if (spec.spellcheck === false) el.setAttribute("spellcheck", "false");
    if (spec.maxlength && !el.getAttribute("maxlength")) el.setAttribute("maxlength", String(spec.maxlength));
    if (spec.kind === "search" && !el.getAttribute("enterkeyhint")) el.setAttribute("enterkeyhint", "search");
    if (spec.token && NAME_ATTR[spec.token] && !el.name) el.name = NAME_ATTR[spec.token];

    // Accessible label when the field only has a placeholder (or nothing).
    if (!ctx.label && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby")) {
      var hint = (el.placeholder || "").replace(/^e\.g\.?\s*/i, "").replace(/\s*\*$/, "").trim();
      if (!hint && (el.id || el.name)) hint = norm(el.id || el.name).replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      if (hint) el.setAttribute("aria-label", hint);
    }

    // Saved-profile prefill (once per element, empty fields only).
    if (spec.token && PROFILE_TOKENS[spec.token] && !el.value && !el.readOnly && !el.disabled &&
        !el.hasAttribute("data-no-prefill") && !OTHER_PERSON.test(norm(ctx.text))) {
      var saved = loadProfile()[spec.token];
      if (saved) setValue(el, saved);
    }

    // Remember what the user types for next time (profile tokens only).
    if (spec.token && PROFILE_TOKENS[spec.token]) {
      el.addEventListener("change", function () {
        if (el.value.trim()) saveProfile(spec.token, el.value.trim());
      });
    }

    if (spec.suggest && !el.hasAttribute("data-no-suggest") &&
        el.getAttribute("aria-autocomplete") !== "list") attachSuggestions(el);
  }

  /* ---- Nominatim address suggestions -> fill city/state/ZIP siblings ---- */
  var suggestCache = {};
  function attachSuggestions(el) {
    var box = null, items = [], highlight = -1, timer = null, seq = 0;
    function close() { if (box) { box.remove(); box = null; } el.setAttribute("aria-expanded", "false"); }
    function siblings() {
      var scope = el.form || el.closest(".card,section,fieldset") || el.parentElement;
      var found = {};
      for (var depth = 0; scope && depth < 4; depth++) {
        scope.querySelectorAll("input").forEach(function (other) {
          if (other === el) return;
          var tok = (other.getAttribute("autocomplete") || "").split(/\s+/).pop();
          if (["address-level2", "address-level1", "postal-code", "country-name"].indexOf(tok) >= 0 && !found[tok]) found[tok] = other;
        });
        if (found["address-level2"] && found["postal-code"]) break;
        scope = scope.parentElement;
      }
      return found;
    }
    function pick(item) {
      var a = item.address || {};
      var street = [a.house_number, a.road].filter(Boolean).join(" ") ||
        String(item.display_name || "").split(",")[0];
      setValue(el, street);
      var sib = siblings();
      var city = a.city || a.town || a.village || a.hamlet || a.county || "";
      if (sib["address-level2"] && city) setValue(sib["address-level2"], city);
      if (sib["address-level1"] && a.state) setValue(sib["address-level1"], a.state);
      if (sib["postal-code"] && a.postcode) setValue(sib["postal-code"], a.postcode);
      if (sib["country-name"] && a.country) setValue(sib["country-name"], a.country);
      saveProfile("street-address", street);
      if (city) saveProfile("address-level2", city);
      if (a.state) saveProfile("address-level1", a.state);
      if (a.postcode) saveProfile("postal-code", a.postcode);
      close();
      el.focus();
    }
    function render(results) {
      close();
      if (!results.length) return;
      items = results; highlight = -1;
      box = document.createElement("div");
      box.setAttribute("role", "listbox");
      box.setAttribute("aria-label", "Address suggestions");
      box.style.cssText = "position:absolute;z-index:9999;background:#fff;color:#111;" +
        "border:1px solid #c9c9c9;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.25);" +
        "overflow:hidden;font-size:15px;text-align:left";
      var parent = el.parentElement;
      if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
      box.style.left = el.offsetLeft + "px";
      box.style.top = (el.offsetTop + el.offsetHeight + 4) + "px";
      box.style.width = el.offsetWidth + "px";
      results.forEach(function (item, i) {
        var row = document.createElement("div");
        row.setAttribute("role", "option");
        row.textContent = item.display_name;
        row.style.cssText = "padding:10px 12px;cursor:pointer;border-bottom:1px solid #eee";
        row.addEventListener("mousedown", function (e) { e.preventDefault(); pick(item); });
        row.addEventListener("mouseenter", function () { highlight = i; paint(); });
        box.appendChild(row);
      });
      var credit = document.createElement("div");
      credit.textContent = "© OpenStreetMap contributors";
      credit.style.cssText = "padding:4px 12px;font-size:11px;color:#777";
      box.appendChild(credit);
      parent.appendChild(box);
      el.setAttribute("aria-expanded", "true");
    }
    function paint() {
      if (!box) return;
      Array.prototype.forEach.call(box.children, function (row, i) {
        row.style.background = i === highlight ? "#eef3fb" : "";
      });
    }
    el.setAttribute("aria-autocomplete", "list");
    el.setAttribute("aria-expanded", "false");
    el.addEventListener("input", function () {
      var q = el.value.trim();
      clearTimeout(timer);
      if (q.length < 5) { close(); return; }
      timer = setTimeout(function () {
        if (suggestCache[q]) { render(suggestCache[q]); return; }
        var mine = ++seq;
        var url = "https://nominatim.openstreetmap.org/search?format=jsonv2" +
          "&addressdetails=1&limit=5&countrycodes=us&q=" + encodeURIComponent(q);
        fetch(url, { headers: { Accept: "application/json" } })
          .then(function (r) { return r.ok ? r.json() : []; })
          .then(function (data) {
            if (mine !== seq || document.activeElement !== el) return;
            suggestCache[q] = Array.isArray(data) ? data : [];
            render(suggestCache[q]);
          })
          .catch(function () { /* offline (Android shell) — typing still works */ });
      }, 500); // Nominatim usage policy: debounce, cache, <=1 req/s
    });
    el.addEventListener("keydown", function (e) {
      if (!box) return;
      if (e.key === "ArrowDown") { e.preventDefault(); highlight = Math.min(highlight + 1, items.length - 1); paint(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlight = Math.max(highlight - 1, 0); paint(); }
      else if (e.key === "Enter" && highlight >= 0) { e.preventDefault(); pick(items[highlight]); }
      else if (e.key === "Escape") close();
    });
    el.addEventListener("blur", function () { setTimeout(close, 150); });
  }

  function scan(root) {
    (root || document).querySelectorAll("input,textarea,select").forEach(function (el) {
      if (el.tagName === "SELECT") {
        if ((el.getAttribute("autocomplete") || "") === "off") el.removeAttribute("autocomplete");
        return;
      }
      enhance(el);
    });
    (root || document).querySelectorAll("form").forEach(function (f) {
      if ((f.getAttribute("autocomplete") || "") === "off") f.setAttribute("autocomplete", "on");
    });
  }

  function start() {
    scan(document);
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; scan(document); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.OrivazAutofill = {
    classify: classify,
    scan: scan,
    clearProfile: function () { try { localStorage.removeItem(PROFILE_KEY); } catch (e) {} },
  };
})();
