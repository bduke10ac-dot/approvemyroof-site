/* ApproveMyRoof homeowner-confidence layer (Dec 25, 2026).
   Forgiving forms: friendly errors, save/resume on this device only,
   checklist progress, sticky next-step that gets out of the way.
   No data leaves the device from this file. */
(function () {
  "use strict";

  /* ---------- Friendly validation messages ---------- */
  function friendly(el) {
    if (el.type === "email") return "That email looks incomplete — check for an @ and a dot (like you@email.com), then tap again. Nothing was sent yet.";
    if (el.type === "tel") return "That phone number looks short — add the area code, then tap again. Nothing was sent yet.";
    if (el.type === "checkbox") return "One tap left: check this box so we know it's OK to contact you. You can change your mind anytime.";
    if (el.type === "number") return "That number doesn't look right yet — numbers only, no commas or dollar signs. Your other answers are safe.";
    var label = "";
    if (el.id) { var l = document.querySelector('label[for="' + el.id + '"]'); if (l) label = l.textContent.trim().replace(/\s+/g, " ").slice(0, 60); }
    return "This one still needs an answer" + (label ? " (" + label + ")" : "") + " — everything else you typed is safe.";
  }
  document.addEventListener("invalid", function (e) {
    var el = e.target;
    if (el && el.setCustomValidity) el.setCustomValidity(friendly(el));
  }, true);
  document.addEventListener("input", function (e) {
    if (e.target && e.target.setCustomValidity) e.target.setCustomValidity("");
  }, true);

  /* ---------- Save / resume (this device only) ---------- */
  var SAVE_FORMS = ["captureForm", "fc-form", "measure-form"];
  var SAVE_FIELDS = { "/calculator.html": 1, "/acv-gap/": 1, "/hail-report/": 1, "/photo-proof/": 1, "/measure/": 1, "/start/": 1 };
  function keyFor(scope) { return "amr-calm:" + location.pathname + ":" + scope; }
  function fieldsIn(root) {
    return Array.prototype.slice.call(root.querySelectorAll("input,select,textarea")).filter(function (el) {
      if (["submit", "button", "file", "hidden", "checkbox", "radio", "password"].indexOf(el.type) !== -1  ) return false;
      /* Capture forms wire themselves; don't double-save their fields via a container. */
      if (SAVE_FORMS.indexOf(root.id) === -1 && el.closest && el.closest("#captureForm,#fc-form")) return false;
      return true;
    });
  }
  function wireSave(root, scope) {
    var fields = fieldsIn(root);
    if (!fields.length) return;
    var key = keyFor(scope), saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}
    var restored = false;
    fields.forEach(function (el) {
      var k = el.id || el.name || el.type;
      if (saved[k] != null && saved[k] !== "" && saved[k] !== el.value) { el.value = saved[k]; restored = true; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
    });
    var note = document.createElement("p");
    note.className = "calm-saved";
    note.setAttribute("role", "status");
    function showNote() {
      note.innerHTML = (restored ? "Welcome back — we kept your answers on this device, so you can pick up right here. " : "Your answers save on this device as you type — leave anytime and pick up right here. ") +
        '<button type="button">Clear saved answers</button>';
      note.querySelector("button").addEventListener("click", function () {
        try { localStorage.removeItem(key); } catch (e) {}
        fields.forEach(function (el) { el.value = ""; });
        restored = false; showNote();
      });
    }
    showNote();
    root.appendChild(note);
    var t;
    root.addEventListener("input", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var out = {};
        fields.forEach(function (el) { out[el.id || el.name || el.type] = el.value; });
        try { localStorage.setItem(key, JSON.stringify(out)); } catch (e) {}
      }, 300);
    });
    if (root.tagName === "FORM") root.addEventListener("submit", function () {
      /* Keep answers if the send fails; clear once a success message shows. */
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        var ok = document.querySelector("#captureMsg,#fc-msg");
        if (ok && /you'?re in|got it|download/i.test(ok.textContent)) {
          try { localStorage.removeItem(key); } catch (e) {}
          clearInterval(iv);
        } else if (tries > 20) clearInterval(iv);
      }, 500);
    });
  }
  SAVE_FORMS.forEach(function (id) {
    var f = document.getElementById(id);
    if (f) wireSave(f, id);
  });
  document.querySelectorAll("form[data-amr-capture-form]").forEach(function (f, i) { wireSave(f, "amr-capture" + i); });
  if (SAVE_FIELDS[location.pathname]) {
    document.querySelectorAll("main, .wrap, body > section, body > div").forEach(function (root, i) {
      if (root.querySelector("input[type=number], input[type=text]")) {
        if (!root.dataset.calmWired) { root.dataset.calmWired = "1"; wireSave(root, "fields" + i); }
      }
    });
  }

  /* ---------- Checklist progress (free-checklist 6 steps) ---------- */
  var steps = document.querySelectorAll(".steps .step");
  if (steps.length >= 3) {
    var ckey = keyFor("checklist"), done = {};
    try { done = JSON.parse(localStorage.getItem(ckey) || "{}"); } catch (e) {}
    var bar = document.createElement("p");
    bar.className = "calm-progress";
    bar.setAttribute("role", "status");
    steps[0].parentNode.insertBefore(bar, steps[0]);
    function render() {
      var n = steps.length, d = 0;
      steps.forEach(function (s, i) { if (done[i]) d++; s.classList.toggle("calm-done", !!done[i]); });
      bar.textContent = d === 0 ? "Tap the box as you finish each step — " + n + " steps, one at a time. No rush."
        : d === n ? "All " + n + " steps done — nice work. You have your proof. Next step is yours to choose, whenever you're ready."
        : "Step " + (d + 1) + " of " + n + " — " + d + " done. Nice work, keep going at your pace.";
    }
    steps.forEach(function (s, i) {
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.className = "calm-check"; cb.checked = !!done[i];
      cb.setAttribute("aria-label", "Mark step " + (i + 1) + " done");
      cb.addEventListener("change", function () {
        done[i] = cb.checked;
        try { localStorage.setItem(ckey, JSON.stringify(done)); } catch (e) {}
        render();
      });
      s.insertBefore(cb, s.firstChild);
      var title = s.querySelector("h3,h4,strong");
      if (title) title.classList.add("step-title");
    });
    render();
  }

  /* ---------- Sticky next step hides when its target is on screen ---------- */
  document.querySelectorAll("[data-calm-sticky]").forEach(function (a) {
    var target = document.querySelector(a.getAttribute("data-calm-sticky"));
    if (!target || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { a.classList.toggle("calm-hide", en.isIntersecting); });
    }, { threshold: 0.15 }).observe(target);
  });

  /* ---------- SPA pages: React re-renders wipe static HTML, so inject here ----------
     Paths: home, pricing, start, guides index + guide pages. Static card in the
     HTML still serves no-JS/crawlers; this keeps it visible after hydration. */
  var GLOSS = '<details class="calm-glossary" data-calm-glossary><summary>Words you may see — in plain English (tap to open)</summary><dl>' +
    '<div><dt>Adjuster</dt><dd>The insurance company\'s inspector. They look at the damage and write the first estimate.</dd></div>' +
    '<div><dt>Scope</dt><dd>The insurer\'s written list of what they agree to pay to fix. If it\'s not on the list, it\'s not in the check.</dd></div>' +
    '<div><dt>Supplement</dt><dd>Asking the insurer to add missed items to that list, with proof. Normal, not a fight.</dd></div>' +
    '<div><dt>RCV (replacement cost)</dt><dd>The full cost to replace your roof with a new one, at today\'s prices.</dd></div>' +
    '<div><dt>ACV (actual cash value)</dt><dd>Replacement cost minus an amount for age and wear. The smaller first number.</dd></div>' +
    '<div><dt>Depreciation / holdback</dt><dd>The age-and-wear amount held back from the first check. On many policies you get it back after the work is done and you send proof.</dd></div>' +
    '<div><dt>Deductible</dt><dd>The part you pay yourself before insurance pays. For wind/hail it is often a percentage of your home\'s insured value, not a flat dollar amount.</dd></div>' +
    '<div><dt>Declarations page</dt><dd>The summary page of your policy — coverage amounts and deductibles on one page.</dd></div>' +
    '<div><dt>Square / pitch</dt><dd>Roofers measure in "squares" (1 square = 100 sq ft of roof). "Pitch" is just how steep the roof is.</dd></div>' +
    '<div><dt>Tear-off / underlayment / flashing</dt><dd>Taking the old roof off; the water-resistant layer under the shingles; the metal that seals edges and chimneys.</dd></div>' +
    '</dl></details>';
  function stepsHtml(cur) {
    var names = [['Document', 'Photos & proof'], ['Understand', 'Reports & numbers'], ['Decide', 'Your pace'], ['Get help', 'Only if you want it']];
    return '<ol class="calm-steps" aria-label="Where you are in the process">' + names.map(function (n, i) {
      var num = i + 1;
      return '<li' + (num < cur ? ' class="done"' : '') + (num === cur ? ' aria-current="step"' : '') + '><b>' +
        (num < cur ? '✓ ' : '') + 'Step ' + num + ' of 4</b>' + n[0] + ' — ' + n[1] + '</li>';
    }).join('') + '</ol>';
  }
  var SPA = {
    '/': [1, 'About 2 minutes to start', 'Not sure where to start? Do just this one thing.',
      'You do not need to understand the whole claim today, and you do not need to choose between everything on this page. Start with step 1 — the free mini-pack or checklist — and take the rest one step at a time, at your pace. No ladder, no pressure, proof first. Maddie (bottom corner) can point you to the right next step anytime.', true],
    '/pricing/': [3, 'About 2 minutes to compare', 'Start free. Pay only if a step actually helps you.',
      'Everything free is listed first, on purpose. The paid packs are optional helpers for specific moments — like the day the adjuster (the insurer\'s inspector) visits. No bundles you have to buy, no countdown, no pressure.', true],
    '/start/': [4, 'About 2 minutes', 'You can do this — and you can stop anytime.',
      'This short form is only for if you want a person to help. Prefer to keep going on your own? The free checklist and mini-pack work just fine without it. Your answers save on this device as you type.', false],
    '/guides/': [2, 'Pick one guide — about 5 minutes each', 'You do not have to read all of this.',
      'Find the one question you have right now and read just that guide. Each one is plain English, and the words insurers use are translated as you go.', true]
  };
  var cfg = SPA[location.pathname];
  if (!cfg && /^\/guides\/[^/]+\/$/.test(location.pathname)) {
    cfg = [2, 'About 5 minutes', 'You can do this — read just the part you need.',
      'Skim the headings, take the one step that fits your situation, and stop there. Insurance words are translated in plain English below the headings and in the glossary on this page.', true];
  }
  if (cfg) {
    var tries = 0;
    var insertCalm = function () {
      if (document.querySelector('[data-calm-card]')) return true;
      var h1 = document.querySelector('h1');
      if (!h1) return false;
      var wrap = document.createElement('div');
      wrap.innerHTML = '<section class="calm-card" data-calm-card aria-label="You can do this, one step at a time">' +
        '<span class="calm-time">⏱ ' + cfg[1] + ' · no ladder · no pressure</span>' +
        '<h2>' + cfg[2] + '</h2><p>' + cfg[3] + '</p>' + stepsHtml(cfg[0]) + '</section>' + (cfg[4] ? GLOSS : '');
      var tools = location.pathname === '/' ? (document.querySelector('section[aria-label="Free homeowner tools"]') || document.querySelector('section[aria-label="Choose where to start"]')) : null;
      if (location.pathname === '/' && !tools) return false; /* never drop the card inside the hero; observer retries */
      if (tools && tools.parentNode) { while (wrap.firstChild) tools.parentNode.insertBefore(wrap.firstChild, tools); }
      else { var ref = h1; while (wrap.firstChild) { var node = wrap.firstChild; ref.parentNode.insertBefore(node, ref.nextSibling); ref = node; } }
      return true;
    };
    /* Insert immediately, then watch for React hydration wiping the static
       card and re-insert in the same frame — no layout-shift gap. */
    insertCalm();
    if ("MutationObserver" in window) {
      var mo = new MutationObserver(function () { if (!document.querySelector('[data-calm-card]')) insertCalm(); });
      mo.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { mo.disconnect(); }, 15000);
    }
    var iv2 = setInterval(function () { tries++; insertCalm(); if (tries > 20) clearInterval(iv2); }, 500);
  }

})();
