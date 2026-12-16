/* Orivaz web app — owned code, no framework, no build step. Local persistence only in this build. */
(function () {
  "use strict";
  var C = window.OrivazCore, KEY = "orivaz.web.v1", ROLE_KEY = "orivaz.web.role";
  var state = load();
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
    return JSON.parse(JSON.stringify(window.ORIVAZ_SEED));
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function role() { return localStorage.getItem(ROLE_KEY) || "homeowner"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function prop(id) { return state.properties.filter(function (p) { return p.id === id; })[0] || state.properties[0]; }
  function recordsFor(id) { return state.records.filter(function (r) { return r.propertyId === id; })
    .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }); }
  var app = document.getElementById("app");
  var sel = document.getElementById("roleSelect"); sel.value = role();
  sel.addEventListener("change", function () { localStorage.setItem(ROLE_KEY, sel.value); render(); });

  function propertyCard(p) {
    var pct = C.completeness(p, recordsFor(p.id));
    return '<div class="card"><h3>' + esc(p.address) + '</h3><p class="muted">' + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) +
      " · Built " + esc(p.yearBuilt) + " · " + esc(p.beds) + " bd / " + esc(p.baths) + " ba · " + Number(p.sqft).toLocaleString() + ' sq ft</p>' +
      '<p class="small">Builder: ' + esc(p.builder) + "<br>Plan: " + esc(p.plan) + '</p>' +
      '<p class="small"><strong>Record completeness: ' + pct + '%</strong></p><div class="progress"><i style="width:' + pct + '%"></i></div>' +
      '<p><a class="btn" href="#/property/' + esc(p.id) + '">Open history</a> <a class="btn ghost" href="#/report/' + esc(p.id) + '">Shareable report</a></p></div>';
  }
  function lightsHTML(p) {
    var lights = C.careLights(p, state.completions[p.id] || {});
    var group = function (status, title) {
      var items = lights.filter(function (l) { return l.status === status; });
      if (!items.length) return "";
      return "<h3>" + title + "</h3>" + items.map(function (l) {
        return '<div class="card"><strong>' + esc(l.label) + '</strong> <span class="chip ' + (status === "needs_attention" ? "bad" : status === "coming_up" ? "warn" : "") + '">' +
          (l.daysUntilDue < 0 ? Math.abs(l.daysUntilDue) + " days overdue" : "due in " + l.daysUntilDue + " days") + "</span>" +
          '<p class="small">' + esc(l.why) + " <span class='muted'>Skip it: " + esc(l.skip) + "</span></p>" +
          '<button class="btn" data-done="' + esc(l.key) + '" data-prop="' + esc(p.id) + '">✓ Mark done</button></div>';
      }).join("");
    };
    return group("needs_attention", "🔴 Needs attention") + group("coming_up", "🟡 Coming up (90 days)") + group("ok", "🟢 On track");
  }
  function forecastHTML(p) {
    var f = C.lifetimeForecast(p);
    return '<div class="grid"><div class="card"><div class="big">' + C.money(f.reservePerMonth) + '/mo</div><p class="muted">Suggested reserve for big systems</p></div>' +
      '<div class="card"><div class="big">' + C.money(f.expectedNext10Years) + '</div><p class="muted">Expected system replacements, next 10 years (mid-estimate)</p></div></div>' +
      "<table><tr><th>System</th><th>Age</th><th>Typical life</th><th>Years left</th><th>Replacement range</th><th>Status</th></tr>" +
      f.rows.map(function (r) { return "<tr><td>" + esc(r.label) + "</td><td>" + (r.age == null ? "—" : r.age + " yr") + "</td><td>" + (r.life || "—") +
        "</td><td>" + (r.yearsLeft == null ? "unknown" : r.yearsLeft) + "</td><td>" + (r.low ? C.money(r.low) + "–" + C.money(r.high) : "—") +
        '</td><td><span class="chip ' + (r.status === "overdue" ? "bad" : r.status === "due_soon" ? "warn" : "") + '">' + esc(r.status.replace("_", " ")) + "</span></td></tr>"; }).join("") +
      "</table><p class='small muted'>Planning estimates only — real costs vary by home and market. Add install dates to sharpen the forecast.</p>";
  }
  function timelineHTML(p) {
    var recs = recordsFor(p.id);
    if (!recs.length) return "<p>No records yet. <a href='#/add?property=" + esc(p.id) + "'>Add the first one</a>.</p>";
    return '<div class="timeline">' + recs.map(function (r) {
      return "<article><span class='chip'>" + esc(r.type) + "</span> <span class='muted small'>" + esc(r.date) + " · added by " + esc(r.by || "—") +
        (r.cost ? " · " + C.money(r.cost) : "") + "</span><h3>" + esc(r.title) + "</h3><p>" + esc(r.detail) + "</p></article>";
    }).join("") + "</div>";
  }

  var views = {
    landing: function () {
      return '<section class="hero"><p class="chip">Private pilot — unlisted</p><h1>Every home has a history.<br>Orivaz keeps it in one place.</h1>' +
        "<p>Builder handoff, warranties, repairs, permits, and documents — one permanent record that stays with the home — every fact labeled by source — and transfers to the next owner. Think of it as the home's permanent record: the way a car has a history report, a house should too.</p>" +
        '<p><a class="btn light" href="#/home">See the homeowner view</a> <a class="btn light" href="#/builder">Builder Passport</a></p></section>' +
        '<div class="grid">' +
        [["🏗️ Builders", "Hand over a digital passport at closing instead of a paper binder. First 10 closings free in the pilot, then $149/home.", "#/builder"],
         ["🏠 Homeowners", "Know your home fully: what's due, what's under warranty, and the true lifetime cost — the oil-change light for your house.", "#/home"],
         ["🤝 Realtors", "List with a source-labeled history buyers can trust. Share one report link instead of chasing paperwork.", "#/realtor"],
         ["🔧 Contractors", "Add your work and warranty to the home's permanent record, with scoped access the owner controls.", "#/contractor"]]
        .map(function (c) { return '<div class="card"><h3>' + c[0] + "</h3><p>" + c[1] + '</p><a href="' + c[2] + '">Open →</a></div>'; }).join("") + "</div>" +
        "<h2>Sample homes (fictional)</h2><div class='grid'>" + state.properties.map(propertyCard).join("") + "</div>";
    },
    home: function () {
      var p = state.properties[0];
      return "<h1>Welcome home 🏠</h1><p class='muted'>Your record, your reminders, your lifetime cost — plain English, no homework.</p>" +
        propertyCard(p) + "<h2>💡 Home Care Lights</h2>" + lightsHTML(p) +
        "<h2>💰 Lifetime Cost forecast</h2>" + forecastHTML(p) +
        '<p><a class="btn" href="#/add?property=' + esc(p.id) + '">＋ Add a record or document</a> <a class="btn ghost" href="#/transfer">Transfer when you sell</a></p>';
    },
    builder: function () {
      return "<h1>Builder dashboard 🏗️</h1><p>" + esc(C.BUILDER_PRICING.note) + " Done-for-you entry: forward the closing folder, we build the passport.</p>" +
        '<div class="grid"><div class="card"><div class="big">' + state.properties.length + '</div><p class="muted">Passports created (this device)</p></div>' +
        '<div class="card"><div class="big">' + C.money(C.builderCost(state.properties.length)) + '</div><p class="muted">Pilot cost so far</p></div>' +
        '<div class="card"><h3>Why builders do it</h3><p class="small">Callback shield (dated records settle disputes) · neglect shield (reminder logs) · your name in the buyer\'s pocket for a decade, and again at resale.</p></div></div>' +
        "<h2>Your homes</h2><div class='grid'>" + state.properties.map(propertyCard).join("") + "</div>" +
        '<h2>Create a passport</h2><form id="newProp"><div class="field"><label>Street address</label><input name="address" required placeholder="123 Example St"></div>' +
        '<div class="field"><label>City</label><input name="city" required></div><div class="field"><label>State</label><input name="state" value="TN" required></div>' +
        '<div class="field"><label>ZIP</label><input name="zip" required></div><div class="field"><label>Plan name</label><input name="plan"></div>' +
        '<div class="field"><label>Closing date</label><input name="closingDate" type="date"></div>' +
        '<button class="btn">Create passport + handoff link</button></form><div id="formMsg"></div>';
    },
    realtor: function () {
      return "<h1>Realtor view 🤝</h1><p>A source-labeled history sells confidence. Open a shareable report, send one link, answer buyer questions with records — not guesses.</p>" +
        "<div class='grid'>" + state.properties.map(function (p) {
          return '<div class="card"><h3>' + esc(p.address) + '</h3><p class="muted">' + recordsFor(p.id).length + " records · completeness " +
            C.completeness(p, recordsFor(p.id)) + '%</p><a class="btn" href="#/report/' + esc(p.id) + '">Open buyer report</a></div>'; }).join("") + "</div>" +
        "<div class='card'><h3>Access rules</h3><p class='small'>Realtors see only what the owner shares. No owner contact details, no private documents, access can be revoked anytime. See <a href='#/roles'>roles &amp; permissions</a>.</p></div>";
    },
    contractor: function () {
      var p = state.properties[0];
      return "<h1>Contractor view 🔧</h1><p>Add your completed work and warranty to the home's permanent record. Owners grant scoped, revocable access — you see the job, not their whole file.</p>" +
        propertyCard(p) + '<p><a class="btn" href="#/add?property=' + esc(p.id) + '">＋ Log completed work / warranty</a></p>' +
        "<h2>Recent work on this home</h2>" + timelineHTML(p);
    },
    property: function (id) {
      var p = prop(id);
      return "<h1>" + esc(p.address) + "</h1><p class='muted'>" + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + " · Built " + esc(p.yearBuilt) +
        " · " + esc(p.builder) + "</p>" + propertyCard(p) +
        "<h2>📜 Property history timeline</h2>" + timelineHTML(p) +
        "<h2>💰 Lifetime Cost</h2>" + forecastHTML(p) + "<h2>💡 Home Care Lights</h2>" + lightsHTML(p);
    },
    report: function (id) {
      var p = prop(id), f = C.lifetimeForecast(p);
      return '<div class="noprint notice">Shareable report — anyone with this link sees this page only. <button class="btn" id="copyLink">Copy link</button> <button class="btn ghost" onclick="window.print()">Print / save PDF</button></div>' +
        "<h1>Orivaz Home Report</h1><h2>" + esc(p.address) + ", " + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + "</h2>" +
        "<p>Built " + esc(p.yearBuilt) + " by " + esc(p.builder) + " · " + esc(p.beds) + " bd / " + esc(p.baths) + " ba · " + Number(p.sqft).toLocaleString() +
        " sq ft · Record completeness <strong>" + C.completeness(p, recordsFor(p.id)) + "%</strong></p>" +
        "<p><strong>Lifetime Cost outlook:</strong> suggested reserve " + C.money(f.reservePerMonth) + "/month; expected system replacements next 10 years ≈ " + C.money(f.expectedNext10Years) + " (planning estimate).</p>" +
        "<h2>Home history (source-labeled)</h2>" + timelineHTML(p) +
        "<p class='small muted'>Generated by Orivaz. Records are owner/builder/contractor supplied; verify material facts independently before purchase.</p>";
    },
    add: function (q) {
      var pid = (q && q.property) || state.properties[0].id;
      return "<h1>Add a record or document ＋</h1><p class='muted'>Photo of a receipt counts. Thirty seconds now saves a drawer-dig later.</p>" +
        '<form id="addRec"><div class="field"><label>Home</label><select name="propertyId">' +
        state.properties.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === pid ? " selected" : "") + ">" + esc(p.address) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>Type</label><select name="type"><option>repair</option><option>improvement</option><option>warranty</option><option>document</option><option>inspection</option><option>permit</option><option>claim</option><option>note</option></select></div>' +
        '<div class="field"><label>Title</label><input name="title" required placeholder="e.g. Roof replaced — shingle, 30-yr"></div>' +
        '<div class="field"><label>Date</label><input name="date" type="date" required></div>' +
        '<div class="field"><label>Cost ($) — optional</label><input name="cost" type="number" min="0" step="1"></div>' +
        '<div class="field"><label>Details</label><textarea name="detail" rows="3" placeholder="Who did it, warranty length, where the paperwork is…"></textarea></div>' +
        '<div class="field"><label>Attach photo / document (stored on this device in this build)</label><input name="file" type="file" accept="image/*,.pdf"></div>' +
        '<button class="btn">Save to home history</button></form><div id="formMsg"></div>';
    },
    roles: function () {
      var actions = ["view_own","view_shared","add_record","add_record_scoped","share_report","transfer","create_property","handoff","invite","request_access","upload_warranty"];
      return "<h1>Roles &amp; permissions 🔐</h1><p>The owner controls the record. Everyone else gets scoped, revocable access.</p><table><tr><th>Capability</th>" +
        Object.keys(C.ROLES).map(function (r) { return "<th>" + C.ROLES[r].label + "</th>"; }).join("") + "</tr>" +
        actions.map(function (a) { return "<tr><td>" + a.replace(/_/g, " ") + "</td>" + Object.keys(C.ROLES).map(function (r) {
          return "<td>" + (C.can(r, a) ? "✅" : "—") + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>" +
        "<p class='small muted'>Enforced in the database with row-level security when connected to Brian-owned Supabase (see db/schema.sql). This local build demonstrates the model.</p>";
    },
    transfer: function () {
      return "<h1>Transfer the record to the next owner 🔁</h1><p>The history stays with the home. Ownership moves; the past doesn't get lost.</p><ol>" +
        C.transferChecklist().map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
        '<form id="transferForm"><div class="field"><label>Home</label><select name="propertyId">' +
        state.properties.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.address) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>New owner name</label><input name="newOwner" required></div>' +
        '<div class="field"><label>New owner email</label><input name="email" type="email" required></div>' +
        '<button class="btn">Start transfer</button></form><div id="formMsg"></div>' +
        (state.transfers.length ? "<h2>Transfers started on this device</h2>" + state.transfers.map(function (t) {
          return '<div class="card">' + esc(t.address) + " → " + esc(t.newOwner) + ' <span class="chip warn">awaiting acceptance</span></div>'; }).join("") : "");
    },
    search: function () {
      return "<h1>Find a home 🔎</h1><p class='muted'>Demo lookup over sample homes on this device. Production search runs against the owned database with owner-shared visibility only.</p>" +
        '<div class="field"><label>Search address, city, ZIP, builder, or plan</label><input id="q" placeholder="e.g. Sample Creek"></div><div id="results" class="grid"></div>';
    },
    pricing: function () {
      return "<h1>Pricing</h1><p class='muted'>Pilot sells one thing: Builder Passport $149/home after first 10 free. Homeowners: your record is free for life. Demo tiers below are not for sale.</p><div class='grid'>" +
        C.PLANS.map(function (pl) { return '<div class="card">' + (pl.popular ? '<span class="chip">Most popular</span>' : "") + "<h3>" + pl.name +
          '</h3><div class="big">' + C.money(pl.price) + '</div><p class="muted">' + pl.unit + "</p><p>" + pl.blurb + "</p><ul>" +
          pl.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul><button class="btn" data-plan="' + pl.id + '">Choose ' + pl.name + "</button></div>"; }).join("") + "</div>" +
        '<div class="card"><h3>🏗️ Builder Passport</h3><p>' + esc(C.BUILDER_PRICING.note) + "</p><p class='small'>10 homes = " + C.money(C.builderCost(10)) +
        " · 25 homes = " + C.money(C.builderCost(25)) + " · 100 homes = " + C.money(C.builderCost(100)) + " · 939 paid homes ≈ $100k profit at modeled contribution (670 × $149 ≈ $100k revenue, not profit).</p>" +
        '<a class="btn" href="#/builder">Builder dashboard</a></div><div id="formMsg"></div>' +
        "<p class='small muted'>Checkout is not wired in this local build — payments go through Brian-owned Stripe directly (never a platform proxy) at launch.</p>";
    }
  };

  function bind() {
    app.querySelectorAll("[data-done]").forEach(function (b) { b.addEventListener("click", function () {
      var pid = b.getAttribute("data-prop");
      state.completions[pid] = state.completions[pid] || {};
      state.completions[pid][b.getAttribute("data-done")] = new Date().toISOString().slice(0, 10);
      save(); render();
    }); });
    var copy = document.getElementById("copyLink");
    if (copy) copy.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(location.href);
      copy.textContent = "✓ Link copied";
    });
    var add = document.getElementById("addRec");
    if (add) add.addEventListener("submit", function (e) { e.preventDefault();
      var fd = new FormData(add), rec = { id: "r" + Date.now(), propertyId: fd.get("propertyId"), type: fd.get("type"),
        title: fd.get("title"), date: fd.get("date"), cost: fd.get("cost") === "" ? 0 : Number(fd.get("cost")),
        detail: fd.get("detail") || "", by: C.ROLES[role()].label };
      var errs = C.validateRecord(rec), msg = document.getElementById("formMsg");
      if (errs.length) { msg.innerHTML = '<p class="error">' + errs.map(esc).join("<br>") + "</p>"; return; }
      var file = add.querySelector('input[name=file]').files[0];
      if (file) rec.detail += " [Attachment: " + file.name + " — stored on device in this build]";
      state.records.push(rec); save();
      location.hash = "#/property/" + rec.propertyId;
    });
    var np = document.getElementById("newProp");
    if (np) np.addEventListener("submit", function (e) { e.preventDefault();
      var fd = new FormData(np), id = "home-" + Date.now();
      state.properties.push({ id: id, address: fd.get("address"), city: fd.get("city"), state: fd.get("state"), zip: fd.get("zip"),
        builder: "Your building company", plan: fd.get("plan") || "—", yearBuilt: new Date().getFullYear(), beds: "—", baths: "—", sqft: 0,
        closingDate: fd.get("closingDate") || new Date().toISOString().slice(0, 10), ownerName: "", systems: {} });
      state.records.push({ id: "r" + Date.now(), propertyId: id, type: "document", date: fd.get("closingDate") || new Date().toISOString().slice(0, 10),
        title: "Builder Passport created", detail: "Handoff packet started. Share the report link with the buyer at closing.", cost: 0, by: "Builder" });
      save(); location.hash = "#/report/" + id;
    });
    var tf = document.getElementById("transferForm");
    if (tf) tf.addEventListener("submit", function (e) { e.preventDefault();
      var fd = new FormData(tf), p = prop(fd.get("propertyId"));
      state.transfers.push({ propertyId: p.id, address: p.address, newOwner: fd.get("newOwner"), email: fd.get("email"), at: new Date().toISOString() });
      save(); render();
      document.getElementById("formMsg").innerHTML = '<p class="notice">✓ Transfer started for ' + esc(p.address) + ". In production the new owner gets an accept link by email; here it is saved on this device.</p>";
    });
    var q = document.getElementById("q");
    if (q) { var draw = function () { document.getElementById("results").innerHTML =
        C.searchProperties(state.properties, q.value).map(propertyCard).join("") || "<p>No sample homes match.</p>"; };
      q.addEventListener("input", draw); draw(); }
    app.querySelectorAll("[data-plan]").forEach(function (b) { b.addEventListener("click", function () {
      document.getElementById("formMsg").innerHTML = '<p class="notice">✓ ' + esc(b.getAttribute("data-plan")) +
        " selected. Checkout connects to Brian-owned Stripe at launch — no payment is taken in this local build.</p>"; }); });
  }
  function render() {
    var hash = location.hash.replace(/^#/, "") || "/", parts = hash.split("?"), path = parts[0];
    var query = {}; (parts[1] || "").split("&").forEach(function (kv) { var a = kv.split("="); if (a[0]) query[a[0]] = decodeURIComponent(a[1] || ""); });
    var seg = path.split("/").filter(Boolean);
    var html;
    if (!seg.length) html = views.landing();
    else if (seg[0] === "property") html = views.property(seg[1]);
    else if (seg[0] === "report") html = views.report(seg[1]);
    else if (views[seg[0]]) html = views[seg[0]](query);
    else html = "<h1>Not found</h1><p><a href='#/'>Back home</a></p>";
    app.innerHTML = html; bind(); window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  render();
})();
