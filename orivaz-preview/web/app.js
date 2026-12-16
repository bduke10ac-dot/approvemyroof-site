/* Orivaz™ Home Passport web app — owned code, no framework, no build step. Local persistence only in this build. */
(function () {
  "use strict";
  var C = window.OrivazCore, KEY = "orivaz.web.v1", ROLE_KEY = "orivaz.web.role";
  var MODE_KEY = "orivaz.web.mode", TEXT_KEY = "orivaz.web.text", EMERG_KEY = "orivaz.web.emergency", SUCC_KEY = "orivaz.web.successor";
  function mode() { return C.modeById(localStorage.getItem(MODE_KEY) || "first"); }
  function textSize() { return localStorage.getItem(TEXT_KEY) || "standard"; }
  function setTextSize(v) { localStorage.setItem(TEXT_KEY, v);
    if (v === "standard") document.documentElement.removeAttribute("data-text");
    else document.documentElement.setAttribute("data-text", v); }
  function announce(msg) { var el = document.getElementById("status"); if (el) el.textContent = msg; }
  function emergency() { try { return JSON.parse(localStorage.getItem(EMERG_KEY)) || {}; } catch (e) { return {}; } }
  var state = load();
  function load() {
    try { var raw = localStorage.getItem(KEY);
      if (raw) { var s = JSON.parse(raw);
        if (s && Array.isArray(s.properties) && s.properties.length && Array.isArray(s.records)) {
          if (!s.completions || typeof s.completions !== "object") s.completions = {};
          if (!Array.isArray(s.transfers)) s.transfers = [];
          return s;
        } }
    } catch (e) {}
    return JSON.parse(JSON.stringify(window.ORIVAZ_SEED));
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { announce("Warning: this device could not save (storage full or blocked). Your last change may be lost."); } }
  function role() { var r = localStorage.getItem(ROLE_KEY); return C.ROLES[r] && r !== "admin" ? r : "homeowner"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function prop(id) { return state.properties.filter(function (p) { return p.id === id; })[0] || null; }
  function notFound() { return "<h1>Home not found</h1><p>That record link does not match a home on this device. <a href='#/search'>Find a home</a></p>"; }
  function recordsFor(id) { return state.records.filter(function (r) { return r.propertyId === id; })
    .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }); }
  var app = document.getElementById("app");
  var sel = document.getElementById("roleSelect"); sel.value = role();
  sel.addEventListener("change", function () { localStorage.setItem(ROLE_KEY, sel.value); render(); });

  function propertyCard(p) {
    var pct = C.completeness(p, recordsFor(p.id));
    return '<div class="card"><h3>' + esc(p.address) + '</h3><p class="muted">' + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) +
      " · Built " + esc(p.yearBuilt) + " · " + esc(p.beds) + " bedrooms, " + esc(p.baths) + " bathrooms · " + Number(p.sqft).toLocaleString() + ' square feet</p>' +
      '<p class="small">Builder: ' + esc(p.builder) + "<br>Plan: " + esc(p.plan) + '</p>' +
      '<p class="small"><strong>How complete the record is: ' + pct + '%</strong></p><div class="progress" role="progressbar" aria-label="How complete the record is" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
      '<p><a class="btn" href="#/property/' + esc(p.id) + '">Open history</a> <a class="btn ghost" href="#/report/' + esc(p.id) + '">Shareable report</a></p></div>';
  }
  function lightCard(l, p) {
    var icon = l.status === "needs_attention" ? "🔴" : l.status === "coming_up" ? "🟡" : "🟢";
    return '<div class="card"><strong>' + esc(l.label) + '</strong> <span class="chip ' +
      (l.status === "needs_attention" ? "bad" : l.status === "coming_up" ? "warn" : "") + '">' +
      '<span aria-hidden="true">' + icon + '</span> ' + C.plainStatus(l.status) + " — " + C.plainDue(l.daysUntilDue) + "</span>" +
      '<p class="small">' + esc(l.why) + " <span class='muted'>If you skip it: " + esc(l.skip) + "</span></p>" +
      '<button class="btn" data-done="' + esc(l.key) + '" data-prop="' + esc(p.id) +
      '" aria-label="Mark done: ' + esc(l.label) + '">✓ Mark done</button></div>';
  }
  function lightsHTML(p) {
    var lights = C.careLights(p, state.completions[p.id] || {});
    var m = mode().id;
    if (m === "first" || m === "simple" || m === "helper") {
      return "<p>Your next 3 jobs. That is all you need to look at.</p>" +
        C.nextThree(lights).map(function (l) { return lightCard(l, p); }).join("");
    }
    var group = function (status, title) {
      var items = lights.filter(function (l) { return l.status === status; });
      if (!items.length) return "";
      return "<h3>" + title + "</h3>" + items.map(function (l) { return lightCard(l, p); }).join("");
    };
    return group("needs_attention", "Needs attention") + group("coming_up", "Coming up in the next 3 months") + group("ok", "On track");
  }
  function fullLightsHTML(p) {
    return C.careLights(p, state.completions[p.id] || {}).map(function (l) { return lightCard(l, p); }).join("");
  }
  function modeCardHTML() {
    var m = mode();
    return '<section class="card" aria-label="Your Orivaz mode"><h2 style="margin-top:0">' + esc(m.label) + "</h2><p>" + esc(m.lead) + "</p><ol>" +
      m.steps.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" +
      '<p><a class="btn" href="#/help">Change how Orivaz works for me</a> ' +
      '<button class="btn ghost" data-read>🔊 Read this page out loud</button> ' +
      '<button class="btn ghost" data-stop-read>Stop reading</button> <a class="btn ghost" href="#/help">Emergency card</a></p></section>';
  }
  function emergencyCardHTML(editable) {
    var e = emergency();
    var rows = C.EMERGENCY_FIELDS.map(function (f) {
      var val = e[f[0]] || "";
      return editable
        ? '<div class="field"><label for="em-' + f[0] + '">' + esc(f[1]) + '</label><input id="em-' + f[0] + '" name="' + f[0] + '" value="' + esc(val) + '" placeholder="For example: basement, by the front wall"></div>'
        : "<p><strong>" + esc(f[1]) + ":</strong> " + (val ? esc(val) : "Not filled in yet. Tap Help to add it.") + "</p>";
    }).join("");
    return '<section class="card emergency" aria-label="Emergency card"><h2>Emergency card</h2>' +
      "<p>Keep this on the fridge. In an emergency, call 911 first.</p>" + rows + "</section>";
  }
  function forecastHTML(p) {
    var f = C.lifetimeForecast(p);
    return '<div class="grid"><div class="card"><div class="big">' + C.money(f.reservePerMonth) + '/mo</div><p class="muted">Money to set aside each month for big repairs</p></div>' +
      '<div class="card"><div class="big">' + C.money(f.expectedNext10Years) + '</div><p class="muted">Big parts you may need to replace in the next 10 years (best guess)</p></div></div>' +
      '<p class="small">In plain words: set aside about <strong>' + C.money(f.reservePerMonth) + ' a month</strong> so a big repair is not a shock. This is a guess to help you plan, not a bill.</p>' + '<div class="tablewrap"><table><caption>Big parts of the home: age, how long they last, and what a new one may cost</caption><tr><th scope="col">Part of the home</th><th scope="col">Age</th><th scope="col">Usually lasts</th><th scope="col">Years left</th><th scope="col">New one may cost</th><th scope="col">Status</th></tr>' +
      f.rows.map(function (r) { return "<tr><td>" + esc(r.label) + "</td><td>" + (r.age == null ? "—" : r.age + " years") + "</td><td>" + (r.life || "—") +
        "</td><td>" + (r.yearsLeft == null ? "unknown" : r.yearsLeft) + "</td><td>" + (r.low ? C.money(r.low) + "–" + C.money(r.high) : "—") +
        '</td><td><span class="chip ' + (r.status === "overdue" ? "bad" : r.status === "due_soon" ? "warn" : "") + '">' + esc(C.plainStatus(r.status)) + "</span></td></tr>"; }).join("") +
      "</table></div><p class='small muted'>These are guesses to help you plan. Real costs are different for each home. Add the date each part was put in, and the guess gets better.</p>";
  }
  function timelineHTML(p) {
    var recs = recordsFor(p.id);
    if (!recs.length) return "<p>No records yet. <a href='#/add?property=" + esc(p.id) + "'>Add the first one</a>.</p>";
    return '<ul class="timeline">' + recs.map(function (r) {
      return "<li><span class='chip'>" + esc(r.type) + "</span> <span class='muted small'>" + esc(r.date) + " · added by " + esc(r.by || "—") +
        (r.cost ? " · " + C.money(r.cost) : "") + "</span> <span class='chip'>" + esc(C.provenanceLabel(r)) + "</span>" +
        (C.warrantyStatus(r) ? " <span class='chip " + (C.warrantyStatus(r).status === "expired" ? "bad" : C.warrantyStatus(r).status === "expiring_soon" ? "warn" : "") + "'>" + esc(C.warrantyStatus(r).label) + "</span>" : "") +
        "<h3>" + esc(r.title) + "</h3><p>" + esc(r.detail) + "</p></li>";
    }).join("") + "</ul>";
  }

  function warrantyHTML(p) {
    var ws = recordsFor(p.id).filter(function (r) { return r.type === "warranty"; });
    if (!ws.length) return "<p class='muted'>No warranties recorded yet — add one so expiry never surprises you.</p>";
    return ws.map(function (r) { var w = C.warrantyStatus(r);
      return '<div class="card"><strong>' + esc(r.title) + '</strong> <span class="chip ' +
        (w.status === "expired" ? "bad" : w.status === "expiring_soon" ? "warn" : "") + '">' + esc(w.label) + "</span>" +
        '<p class="small">' + esc(r.detail) + '</p><p class="small muted">' + esc(C.provenanceLabel(r)) +
        (r.expires ? " · expires " + esc(r.expires) : "") + "</p></div>"; }).join("");
  }
  var views = {
    landing: function () {
      return '<section class="hero"><p class="chip">Private pilot — unlisted</p><h1>Every home has a history.<br>Orivaz™ Home Passport keeps it in one place.</h1>' +
        "<p>Builder handoff, warranties, repairs, permits, and documents — one owner-controlled record designed to stay with the home — every entry labeled by source — and transfer to the next owner with owner consent. The way a car has a history report, a house should too. It is not an inspection, appraisal, or seller disclosure.</p>" +
        '<p><a class="btn light" href="#/home">See the homeowner view</a> <a class="btn light" href="#/builder">Builder Handoff</a></p></section>' +
        '<div class="grid">' +
        [["🏗️ Builders", "Hand over a digital passport at closing instead of a paper binder. No seats, no new system, no data entry for your team — forward the closing folder, we build it. First 10 closings free in the pilot, then $149/home.", "#/builder"],
         ["🏠 Homeowners", "Starts filled in, not blank. See what's due, what warranty papers say, and estimated lifetime costs — core record $0 under pilot terms, print or save your report anytime, and transfer it when you sell.", "#/home"],
         ["🤝 Realtors", "List with a history that shows where each entry came from, so buyers can check it. Share one report link instead of chasing paperwork.", "#/realtor"],
         ["🔧 Contractors", "Add your work and warranty to the home's permanent record, with access the owner controls and can take away.", "#/contractor"]]
        .map(function (c) { return '<div class="card"><h3>' + c[0] + "</h3><p>" + c[1] + '</p><a href="' + c[2] + '">Open →</a></div>'; }).join("") + "</div>" +
        "<h2>Sample homes (fictional)</h2><div class='grid'>" + state.properties.map(propertyCard).join("") + "</div>";
    },
    home: function () {
      var p = state.properties[0];
      return "<h1>Welcome home</h1><p class='muted'>Your record, your reminders, and what big repairs may cost. Plain words. No homework.</p>" + modeCardHTML() +
        propertyCard(p) + "<h2>Warranties (free-fix promises)</h2>" + warrantyHTML(p) + "<h2>Jobs due for your home</h2>" + lightsHTML(p) +
        "<h2>What big repairs may cost</h2>" + forecastHTML(p) +
        '<p><a class="btn" href="#/add?property=' + esc(p.id) + '">＋ Add a record or document</a> <a class="btn ghost" href="#/transfer">Transfer when you sell</a></p>' +
        '<div class="card"><h3>Your data, your call</h3><p class="small">Export everything on this device, erase it, or make text bigger. ' +
        'Pilot promise: core record, reminders, transfer, and export are $0 under pilot terms; your record is not sold or used for ads. Export anytime so your record can survive an app shutdown.</p>' +
        '<p><button class="btn ghost" id="exportBtn">⬇ Export my data (JSON)</button> ' +
        '<button class="btn ghost" id="largeTextBtn">Aa Large text on/off</button> ' +
        '<button class="btn ghost" id="deleteBtn">Erase data on this device</button></p></div>';
    },
    builder: function () {
      return "<h1>Builder dashboard 🏗️</h1><p>" + esc(C.BUILDER_PRICING.note) + " Done-for-you entry: forward the closing folder, we build the passport.</p>" +
        '<div class="grid"><div class="card"><div class="big">' + state.properties.length + '</div><p class="muted">Passports created (this device)</p></div>' +
        '<div class="card"><div class="big">' + C.money(C.builderCost(state.properties.length)) + '</div><p class="muted">Pilot cost so far</p></div>' +
        '<div class="card"><h3>Why builders do it</h3><p class="small">Callback shield (dated records settle disputes) · neglect shield (reminder logs) · your handoff stays with the home; the owner controls access, and pro access resets at resale unless the new owner re-grants it.</p></div></div>' +
        "<h2>Your homes</h2><div class='grid'>" + state.properties.map(propertyCard).join("") + "</div>" +
        '<h2>Create a Home Passport</h2><p class="small muted">Only create a record for a home you built or are authorized to document. Do not enter alarm/lock codes, Social Security numbers, or bank logins.</p><form id="newProp"><div class="field"><label for="f-address">Street address</label><input id="f-address" name="address" required placeholder="123 Example St"></div>' +
        '<div class="field"><label for="f-city">City</label><input id="f-city" name="city" required></div><div class="field"><label for="f-state">State</label><input id="f-state" name="state" value="TN" required></div>' +
        '<div class="field"><label for="f-zip">ZIP</label><input id="f-zip" name="zip" required></div><div class="field"><label for="f-plan">Plan name</label><input id="f-plan" name="plan"></div>' +
        '<div class="field"><label for="f-closingDate">Closing date</label><input id="f-closingDate" name="closingDate" type="date"></div>' +
        '<label class="small"><input type="checkbox" required> I am authorized to create this record and entries are accurate to the best of my knowledge. Estimates are marked as estimates.</label><br><button class="btn">Create Home Passport + handoff link</button></form><div id="formMsg" role="status" aria-live="polite"></div>';
    },
    realtor: function () {
      return "<h1>Realtor view 🤝</h1><p>A history that shows where each entry came from helps buyers check facts. It does not replace the seller's legal disclosure or a buyer's inspection. Open a shareable report, send one link, answer buyer questions with records — not guesses.</p>" +
        "<div class='grid'>" + state.properties.map(function (p) {
          return '<div class="card"><h3>' + esc(p.address) + '</h3><p class="muted">' + recordsFor(p.id).length + " records · documentation completeness " +
            C.completeness(p, recordsFor(p.id)) + '%</p><a class="btn" href="#/report/' + esc(p.id) + '">Open buyer report</a></div>'; }).join("") + "</div>" +
        "<div class='card'><h3>Access rules</h3><p class='small'>Realtors see only what the owner shares. No owner contact details, no private documents, access can be revoked anytime. See <a href='#/roles'>roles &amp; permissions</a>.</p></div>";
    },
    contractor: function () {
      var p = state.properties[0];
      return "<h1>Contractor view 🔧</h1><p>Add your completed work and warranty to the home's permanent record. Owners grant access to only what you allow, which you can take away — you see the job, not their whole file.</p>" +
        propertyCard(p) + '<p><a class="btn" href="#/add?property=' + esc(p.id) + '">＋ Log completed work / warranty</a></p>' +
        "<h2>Recent work on this home</h2>" + timelineHTML(p);
    },
    property: function (id) {
      var p = prop(id); if (!p) return notFound();
      return "<h1>" + esc(p.address) + "</h1><p class='muted'>" + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + " · Built " + esc(p.yearBuilt) +
        " · " + esc(p.builder) + "</p>" + propertyCard(p) +
        "<h2>Warranties (free-fix promises)</h2>" + warrantyHTML(p) + "<h2>History of this home</h2>" + timelineHTML(p) +
        "<h2>What big repairs may cost</h2>" + forecastHTML(p) + "<h2>All jobs due for your home</h2>" + fullLightsHTML(p);
    },
    report: function (id) {
      var p = prop(id); if (!p) return notFound();
      var f = C.lifetimeForecast(p);
      return '<div class="noprint notice">Test-build report — this link has no expiry or revoke yet, so share only sample data. In the full product, anyone with a share link can view that report until it expires or the owner turns it off; downloaded copies cannot be taken back. <button class="btn" id="copyLink">Copy link</button> <button class="btn ghost" data-print="1">Print / save PDF</button></div>' +
        "<h1>Orivaz™ Home Passport — Record report</h1><h2>" + esc(p.address) + ", " + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + "</h2>" +
        "<p>Built " + esc(p.yearBuilt) + " by " + esc(p.builder) + " · " + esc(p.beds) + " bedrooms, " + esc(p.baths) + " bathrooms · " + Number(p.sqft).toLocaleString() +
        " square feet · How complete the record is: <strong>" + C.completeness(p, recordsFor(p.id))  + "%</strong> (how much is documented, not home condition)</p>" +
        "<p><strong>What big repairs may cost:</strong> set aside about " + C.money(f.reservePerMonth) + " a month. Big parts to replace in the next 10 years: about " + C.money(f.expectedNext10Years) + " (best guess, not a bill).</p>" +
        "<h2>Home history (each fact shows where it came from)</h2>" + timelineHTML(p) +
        "<p class='small muted'><strong>About this report:</strong> Compiled from information entered by the builder, homeowner, and/or professionals they authorized. Orivaz does not inspect homes or check every entry. This report is not a seller disclosure, home inspection, appraisal, title report, or insurance document, and does not replace any disclosure required by law. No entry listed means none was entered — not that nothing happened. Warranty and cost figures are planning estimates; confirm with manufacturers, contractors, and original documents before buying, selling, insuring, or repairing. Sample homes are fictional. © 2026 Orivaz™ Home Passport.</p>";
    },
    add: function (q) {
      if (!C.can(role(), "add_record") && !C.can(role(), "add_record_scoped"))
        return "<h1>Add a record</h1><p class='notice'>The " + esc(C.ROLES[role()].label) + " role cannot add records — realtors see only what the owner shares. Switch role above to demo another view.</p>";
      var pid = (q && prop(q.property)) ? q.property : state.properties[0].id;
      return "<h1>Add a record or document ＋</h1><p class='muted'>Photo of a receipt counts. Thirty seconds now saves a drawer-dig later.</p>" +
        '<form id="addRec"><div class="field"><label for="f-propertyId">Home</label><select id="f-propertyId" name="propertyId">' +
        state.properties.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === pid ? " selected" : "") + ">" + esc(p.address) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label for="f-type">Type</label><select id="f-type" name="type"><option>repair</option><option>improvement</option><option>warranty</option><option>document</option><option>inspection</option><option>permit</option><option>claim</option><option>note</option></select></div>' +
        '<div class="field"><label for="f-title">Title</label><input id="f-title" name="title" required placeholder="e.g. Roof replaced — shingle, 30-yr"></div>' +
        '<div class="field"><label for="f-date">Date</label><input id="f-date" name="date" type="date" required></div>' +
        '<div class="field"><label for="f-cost">Cost ($) — optional</label><input id="f-cost" name="cost" type="number" min="0" step="1"></div>' +
        '<div class="field"><label for="f-detail">Details</label><textarea id="f-detail" name="detail" rows="3" placeholder="Who did it, warranty length, where the paperwork is…"></textarea></div>' +
        '<div class="field"><label for="f-verification">How do we know this is true?</label><select id="f-verification" name="verification">' +
        Object.keys(C.VERIFICATION).map(function (k) { return '<option value="' + k + '">' + esc(C.VERIFICATION[k]) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label for="f-expires">Warranty end date (warranties only)</label><input id="f-expires" name="expires" type="date"></div>' +
        '<p class="notice small">Do not upload Social Security numbers, alarm or lock codes, bank logins, or travel dates. Cross them out in documents first. Only add records you have the right to share.</p>' +
        '<div class="field"><label for="f-file">Attach photo / document (stored on this device in this build)</label><input id="f-file" name="file" type="file" accept="image/*,.pdf"></div>' +
        '<button class="btn">Save to home history</button></form><div id="formMsg" role="status" aria-live="polite"></div>';
    },
    roles: function () {
      var actions = ["view_own","view_shared","add_record","add_record_scoped","share_report","transfer","create_property","handoff","invite","request_access","upload_warranty"];
      return "<h1>Roles &amp; permissions 🔐</h1><p>The owner controls the record. Everyone else gets access to only what you allow, which you can take away.</p><table><tr><th>Capability</th>" +
        Object.keys(C.ROLES).map(function (r) { return "<th>" + C.ROLES[r].label + "</th>"; }).join("") + "</tr>" +
        actions.map(function (a) { return "<tr><td>" + a.replace(/_/g, " ") + "</td>" + Object.keys(C.ROLES).map(function (r) {
          return "<td>" + (C.can(r, a) ? "✅" : "—") + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>" +
        "<p class='small muted'>In the full product the database enforces these rules. This test build shows how they work.</p>";
    },
    transfer: function () {
      if (!C.can(role(), "transfer"))
        return "<h1>Transfer the record 🔁</h1><p class='notice'>Only the homeowner can transfer the record. The " + esc(C.ROLES[role()].label) + " role cannot start a transfer.</p>";
      return "<h1>Transfer the record to the next owner 🔁</h1><p>The history stays with the home. Ownership moves; the past doesn't get lost.</p><ol>" +
        C.transferChecklist().map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
        '<form id="transferForm"><div class="field"><label for="f-propertyId">Home</label><select id="f-propertyId" name="propertyId">' +
        state.properties.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.address) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label for="f-newOwner">New owner name</label><input id="f-newOwner" name="newOwner" required></div>' +
        '<div class="field"><label for="f-email">New owner email</label><input id="f-email" name="email" type="email" required></div>' +
        '<label class="small"><input type="checkbox" required> All co-owners agree. Private, insurance, and money records do not transfer. Helper/pro access and old links reset. My access ends unless the new owner grants it.</label><br>' +
        '<button class="btn">Start transfer</button></form><div id="formMsg" role="status" aria-live="polite"></div>' +
        (state.transfers.length ? "<h2>Transfers started on this device</h2>" + state.transfers.map(function (t) {
          return '<div class="card">' + esc(t.address) + " → " + esc(t.newOwner) + ' <span class="chip warn">awaiting acceptance</span></div>'; }).join("") : "");
    },
    search: function () {
      return "<h1>Find a home 🔎</h1><p class='muted'>Demo lookup over sample homes on this device. In the full product, search only finds homes the owner chose to share.</p>" +
        '<div class="field"><label for="q">Search address, city, ZIP, builder, or plan</label><input id="q" type="search" placeholder="e.g. Sample Creek"></div><div id="results" class="grid"></div>';
    },
    help: function () {
      var m = mode(), ts = textSize(), succ = localStorage.getItem(SUCC_KEY) || "";
      var sizeBtn = function (v, label) { return '<button class="btn ghost" data-textsize="' + v + '" aria-pressed="' + (ts === v) + '">' + label + "</button>"; };
      return "<h1>Help, big text, and who can see my home</h1>" +
        '<section class="card"><h2 style="margin-top:0">Text size</h2><p>Pick the size that is easy to read. We remember your pick on this device.</p>' +
        '<div class="textsize" role="group" aria-label="Text size">' + sizeBtn("standard", "Standard text") + sizeBtn("large", "Large text") + sizeBtn("xlarge", "Extra large text") + "</div>" +
        '<p><button class="btn" data-read>🔊 Read this page out loud</button> <button class="btn ghost" data-stop-read>Stop reading</button></p></section>' +
        '<section><h2>How should Orivaz work for you?</h2><p>Pick one. You can change it any time. We never ask your age.</p><div class="modepick">' +
        C.MODES.map(function (x) { return '<button class="modecard" data-mode="' + x.id + '" aria-pressed="' + (m.id === x.id) + '"><strong>' + esc(x.label) + "</strong><br>" + esc(x.who) + "<br><span class='muted'>" + esc(x.lead) + "</span></button>"; }).join("") +
        "</div></section>" + modeCardHTML() +
        '<section class="card"><h2 style="margin-top:0">Stay safe</h2><ul>' + m.safety.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></section>" +
        '<section class="card"><h2 style="margin-top:0">Who can see my home?</h2><div class="tablewrap"><table><caption>Who can see what</caption><tr><th scope="col">Person</th><th scope="col">What they can see and do</th></tr>' +
        C.WHO_SEES.map(function (r) { return "<tr><td><strong>" + esc(r[0]) + "</strong></td><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</table></div></section>" +
        '<form id="emergForm">' + emergencyCardHTML(true) +
        '<p><button class="btn">Save emergency card</button> <button class="btn ghost" type="button" data-print="1">Print in big letters</button></p><div id="emergMsg" role="status" aria-live="polite"></div></form>' +
        '<section class="card"><h2 style="margin-top:0">Name a person for later</h2>' +
        "<p>Name one person to help with this record if you cannot. <strong>Naming them gives them no access today.</strong> This is not a will and not a power of attorney. Access starts only after papers are checked.</p>" +
        '<form id="succForm"><div class="field"><label for="succName">Their name</label><input id="succName" name="succName" value="' + esc(succ) + '" autocomplete="name"></div>' +
        '<button class="btn">Save this name on this device</button><div id="succMsg" role="status" aria-live="polite"></div></form></section>' +
        '<section class="card"><h2 style="margin-top:0">Words we use, in plain English</h2><dl class="glossary">' +
        C.GLOSSARY.map(function (g) { return "<dt>" + esc(g[0]) + "</dt><dd>" + esc(g[1]) + "</dd>"; }).join("") + "</dl></section>" +
        '<section class="card"><h2 style="margin-top:0">No phone or computer?</h2>' +
        "<p>Print this page in big letters and keep it with your house papers. A family member or helper can also read the record to you. Ask us for a printed packet at closing — it shows the same facts with the date it was printed.</p>" +
        '<p><button class="btn ghost" data-print="1">Print this help page</button></p></section>';
    },
    privacy: function () {
      return "<h1>Privacy, terms &amp; about this record</h1>" +
        "<p class='notice'><strong>Private pilot draft — not published legal terms.</strong> This test build stores sample data only on this device: no account, no upload, no tracking, nothing sold. Do not enter real home records until final privacy/terms are published and the operator, contact, and security controls are verified.</p>" +
        "<h2>Plain-English pilot rules</h2><ul>" +
        "<li>Your home record belongs to you. Orivaz™ Home Passport is custodian, not owner.</li>" +
        "<li>We do not sell personal information or use home records for advertising.</li>" +
        "<li>Sharing is owner-chosen, scoped, expiring, and revocable in the full product. Anyone holding a share link/QR can view its scope; downloaded copies cannot be taken back.</li>" +
        "<li>Builder access ends at handoff unless the owner grants warranty access. All pro/helper access and links reset on transfer unless the new owner re-grants.</li>" +
        "<li>Naming a successor gives no access today and is not a will or power of attorney. Estate/incapacity access requires verified legal authority.</li>" +
        "<li>Never enter Social Security numbers, full birth dates, bank logins, alarm/lock codes, or travel dates.</li>" +
        "<li>Entries are source-labeled (documented / reported / estimate / unknown). No entry means none was entered — not that nothing happened.</li>" +
        "<li>This record is not a seller disclosure, inspection, appraisal, title report, insurance document, or consumer report, and must not be used for credit, insurance, employment, or tenant-screening decisions.</li>" +
        "<li>Export your record anytime. Core record is $0 under pilot terms; final pricing, shutdown-notice, and deletion terms must be published before anyone is charged.</li></ul>" +
        "<p class='small muted'>Full drafts live in the project legal pack (privacy, terms, consent, successor/transfer, disclaimer). They need operator/contact placeholders resolved and counsel review at the revenue gates before public launch.</p>";
    },
    pricing: function () {
      return "<h1>Pricing</h1><p class='muted'>Pilot sells one thing: Orivaz™ Home Passport — Builder Handoff, $149/home at closing after first 10 free. Homeowners: core record, Home Care Lights, vault, export, and transfer are $0 under pilot terms. Ladder below is the Dec 14 test ladder, not for sale in the pilot.</p><div class='grid'>" +
        C.PLANS.map(function (pl) { return '<div class="card">' + (pl.popular ? '<span class="chip">Pilot anchor</span>' : "") + "<h3>" + pl.name +
          '</h3><div class="big">' + C.money(pl.price) + '</div><p class="muted">' + pl.unit + "</p><p>" + pl.blurb + "</p><ul>" +
          pl.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul></div>'; }).join("") + "</div>" +
        '<div class="card"><h3>🏗️ Builder Handoff</h3><p>' + esc(C.BUILDER_PRICING.note) + "</p><p class='small'>10 homes = " + C.money(C.builderCost(10)) +
        " · 25 homes = " + C.money(C.builderCost(25)) + " · 100 homes = " + C.money(C.builderCost(100)) + ".</p>" +
        '<a class="btn" href="#/builder">Builder dashboard</a></div><div id="formMsg" role="status" aria-live="polite"></div>' +
        "<div class='card'><h3>Why it is priced this way</h3><p class='small'>Per home, not per seat — no software for your team to run and no entry homework for the homeowner. The record starts pre-filled from closing documents, every fact labeled by source, and stays neutral: it belongs to the home, basic transfer is free at resale, and can be printed or saved as a PDF anytime. Export is always available so your record can survive an app shutdown; final shutdown-notice terms come with the published terms before anyone is charged.</p></div>" +
        "<p class='small muted'>Checkout is not wired in this local build — payments are handled directly at launch.</p>";
    }
  };

  function bind() {
    app.querySelectorAll("[data-print]").forEach(function (b) {
      b.addEventListener("click", function () { window.print(); }); });
    app.querySelectorAll("[data-mode]").forEach(function (b) { b.addEventListener("click", function () {
      localStorage.setItem(MODE_KEY, b.getAttribute("data-mode"));
      if (b.getAttribute("data-mode") === "simple" && textSize() === "standard") setTextSize("large");
      announce("Mode saved: " + mode().label); render();
    }); });
    app.querySelectorAll("[data-textsize]").forEach(function (b) { b.addEventListener("click", function () {
      setTextSize(b.getAttribute("data-textsize")); announce("Text size saved."); render();
    }); });
    app.querySelectorAll("[data-read]").forEach(function (b) { b.addEventListener("click", function () {
      if (!("speechSynthesis" in window)) { announce("Reading out loud is not available on this device."); return; }
      speechSynthesis.cancel();
      var text = app.innerText.replace(/\s+/g, " ").slice(0, 4000);
      var u = new SpeechSynthesisUtterance(text); u.rate = 0.95; speechSynthesis.speak(u);
    }); });
    app.querySelectorAll("[data-stop-read]").forEach(function (b) { b.addEventListener("click", function () {
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    }); });
    var ef = document.getElementById("emergForm");
    if (ef) ef.addEventListener("submit", function (e) { e.preventDefault();
      var fd = new FormData(ef), out = {};
      C.EMERGENCY_FIELDS.forEach(function (f) { out[f[0]] = fd.get(f[0]) || ""; });
      localStorage.setItem(EMERG_KEY, JSON.stringify(out));
      document.getElementById("emergMsg").innerHTML = '<p class="notice">✓ Emergency card saved on this device. Print it and keep it on the fridge.</p>';
      announce("Emergency card saved.");
    });
    var sf = document.getElementById("succForm");
    if (sf) sf.addEventListener("submit", function (e) { e.preventDefault();
      localStorage.setItem(SUCC_KEY, new FormData(sf).get("succName") || "");
      document.getElementById("succMsg").innerHTML = '<p class="notice">✓ Name saved on this device. They have no access today.</p>';
    });
    app.querySelectorAll("[data-done]").forEach(function (b) { b.addEventListener("click", function () {
      if (role() !== "homeowner") { b.textContent = "Homeowner only"; return; }
      var pid = b.getAttribute("data-prop");
      state.completions[pid] = state.completions[pid] || {};
      state.completions[pid][b.getAttribute("data-done")] = new Date().toISOString().slice(0, 10);
      save(); render();
    }); });
    var ex = document.getElementById("exportBtn");
    if (ex) ex.addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = "orivaz-export.json"; a.click(); URL.revokeObjectURL(a.href); });
    var del = document.getElementById("deleteBtn");
    if (del) del.addEventListener("click", function () {
      if (!confirm("Erase all Orivaz data stored on this device? Export first if you want a copy.")) return;
      localStorage.removeItem(KEY); state = JSON.parse(JSON.stringify(window.ORIVAZ_SEED)); render(); });
    var lt = document.getElementById("largeTextBtn");
    if (lt) { lt.setAttribute("aria-pressed", textSize() !== "standard");
      lt.addEventListener("click", function () {
        setTextSize(textSize() === "standard" ? "large" : "standard");
        announce(textSize() === "standard" ? "Standard text." : "Large text on."); render(); }); }
    var copy = document.getElementById("copyLink");
    if (copy) copy.addEventListener("click", function () {
      if (!navigator.clipboard) { copy.textContent = "Copy the address bar link"; return; }
      navigator.clipboard.writeText(location.href).then(
        function () { copy.textContent = "✓ Link copied"; },
        function () { copy.textContent = "Copy blocked — use the address bar"; });
    });
    var add = document.getElementById("addRec");
    if (add) add.addEventListener("submit", function (e) { e.preventDefault();
      var fd = new FormData(add), rec = { id: "r" + Date.now(), propertyId: fd.get("propertyId"), type: fd.get("type"),
        title: fd.get("title"), date: fd.get("date"), cost: fd.get("cost") === "" ? 0 : Number(fd.get("cost")),
        detail: fd.get("detail") || "", by: C.ROLES[role()].label, verification: fd.get("verification") || "self_reported",
        expires: fd.get("expires") || undefined };
      var errs = C.validateRecord(rec), msg = document.getElementById("formMsg");
      if (errs.length) { msg.innerHTML = '<p class="error" role="alert">' + errs.map(esc).join("<br>") + "</p>"; return; }
      var file = add.querySelector('input[name=file]').files[0];
      if (file) rec.detail += " [Attachment: " + file.name + " — stored on device in this build]";
      state.records.push(rec); save();
      location.hash = "#/property/" + rec.propertyId;
    });
    var np = document.getElementById("newProp");
    if (np) np.addEventListener("submit", function (e) { e.preventDefault();
      var fd = new FormData(np), id = "home-" + Date.now(), msg = document.getElementById("formMsg");
      if (!C.can(role(), "create_property")) { msg.innerHTML = '<p class="error">Only the Builder role can create a passport. Switch role above.</p>'; return; }
      var addr = String(fd.get("address") || "").trim(), zip = String(fd.get("zip") || "").trim();
      if (!addr || !String(fd.get("city") || "").trim() || !/^\d{5}(-\d{4})?$/.test(zip)) {
        msg.innerHTML = '<p class="error">Enter address, city, and a 5-digit ZIP.</p>'; return; }
      if (state.properties.some(function (p) { return p.address.toLowerCase() === addr.toLowerCase() && String(p.zip) === zip; })) {
        msg.innerHTML = '<p class="error">A passport for that address + ZIP already exists on this device.</p>'; return; }
      state.properties.push({ id: id, address: fd.get("address"), city: fd.get("city"), state: fd.get("state"), zip: fd.get("zip"),
        builder: "Your building company", plan: fd.get("plan") || "—", yearBuilt: new Date().getFullYear(), beds: "—", baths: "—", sqft: 0,
        closingDate: fd.get("closingDate") || new Date().toISOString().slice(0, 10), ownerName: "", systems: {} });
      state.records.push({ id: "r" + Date.now(), propertyId: id, type: "document", date: fd.get("closingDate") || new Date().toISOString().slice(0, 10),
        title: "Orivaz Home Passport created", detail: "Handoff packet started. Share the report link with the buyer at closing.", cost: 0, by: "Builder" });
      save(); location.hash = "#/report/" + id;
    });
    var tf = document.getElementById("transferForm");
    if (tf) tf.addEventListener("submit", function (e) { e.preventDefault();
      var fd = new FormData(tf), p = prop(fd.get("propertyId")), tmsg = document.getElementById("formMsg");
      if (!p) { tmsg.innerHTML = '<p class="error">Pick a home first.</p>'; return; }
      var email = String(fd.get("email") || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { tmsg.innerHTML = '<p class="error">Enter a valid new-owner email.</p>'; return; }
      if (state.transfers.some(function (t) { return t.propertyId === p.id && String(t.email).toLowerCase() === email; })) {
        tmsg.innerHTML = '<p class="error">A transfer to that email is already awaiting acceptance for this home.</p>'; return; }
      state.transfers.push({ propertyId: p.id, address: p.address, newOwner: fd.get("newOwner"), email: fd.get("email"), at: new Date().toISOString() });
      save(); render();
      document.getElementById("formMsg").innerHTML = '<p class="notice">✓ Transfer started for ' + esc(p.address) + ". In production the new owner gets an accept link by email; here it is saved on this device.</p>";
    });
    var q = document.getElementById("q");
    if (q) { var draw = function () { document.getElementById("results").innerHTML =
        C.searchProperties(state.properties, q.value).map(propertyCard).join("") || "<p>No sample homes match.</p>"; };
      q.addEventListener("input", draw); draw(); }
  }
  function render() {
    var hash = location.hash.replace(/^#/, "") || "/", parts = hash.split("?"), path = parts[0];
    var query = {}; (parts[1] || "").split("&").forEach(function (kv) { var a = kv.split("=");
      if (a[0]) { try { query[a[0]] = decodeURIComponent(a[1] || ""); } catch (e) { query[a[0]] = a[1] || ""; } } });
    var seg = path.split("/").filter(Boolean);
    var html;
    if (!seg.length) html = views.landing();
    else if (seg[0] === "property") html = views.property(seg[1]);
    else if (seg[0] === "report") html = views.report(seg[1]);
    else if (views[seg[0]]) html = views[seg[0]](query);
    else html = "<h1>Not found</h1><p><a href='#/'>Back home</a></p>";
    app.innerHTML = html; bind(); window.scrollTo(0, 0);
    document.querySelectorAll("#mainnav a").forEach(function (a) {
      if (a.getAttribute("href") === "#" + path) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }
  try { if (localStorage.getItem("orivaz.web.largetext") && !localStorage.getItem(TEXT_KEY)) setTextSize("large"); else setTextSize(textSize()); } catch (e) {}
  window.addEventListener("hashchange", render);
  render();
})();
