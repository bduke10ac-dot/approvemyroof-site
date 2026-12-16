/*
 * Orivaz homeowner-core views — owned vanilla JS, zero dependencies.
 * Cluster 02 of the fidelity rebuild: 15 homeowner pages re-created
 * from the source pages' visible structure, copy, states, and actions.
 * Every render fn is pure: data in, escaped HTML string out. Interactive
 * elements carry data-action / data-* hooks for the shell to wire to the
 * owned backend; nothing here fetches, sends, or stores anything.
 * Sample data is fictional and every view labels it as sample by default.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OrivazHomeownerCore = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  /* ---------------- escaping & formatting ---------------- */
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function safeHref(v) {
    var s = String(v == null ? "#" : v).trim();
    if (/^(https?:\/\/|\/|#|\.\/|\.\.\/)/i.test(s)) return esc(s);
    return "#";
  }
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n.toLocaleString("en-US") : "—";
  }
  function money(v) {
    var n = Number(v);
    return isFinite(n) ? "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 }) : "—";
  }
  function moneyCents(c) { return c == null ? "—" : money(Number(c) / 100); }
  function fmtDate(v) {
    if (!v) return "—";
    var d = new Date(v);
    if (isNaN(d)) return esc(v);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  function titleCase(s) {
    return String(s == null ? "" : s).replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function propHref(id, suffix) { return "/property/" + encodeURIComponent(String(id || "sample-home")) + (suffix || ""); }

  function sampleBanner(data) {
    if (data && data.sample === false) return "";
    return '<p class="sample-banner" role="note"><strong>Sample data.</strong> ' +
      "This is a fictional demo home record used to showcase Orivaz — data is illustrative, not a real property or person.</p>";
  }
  function page(data, titleId, inner) {
    return '<main class="orivaz-page" aria-labelledby="' + esc(titleId) + '">' +
      sampleBanner(data) + inner + "</main>";
  }
  function backLink(href, label) {
    return '<p><a class="back-link" href="' + safeHref(href) + '"><span aria-hidden="true">←</span> ' + esc(label) + "</a></p>";
  }
  function emptyState(msg) { return '<p class="empty" role="status">' + esc(msg) + "</p>"; }
  function loadingState(msg) { return '<p class="loading" role="status" aria-live="polite">' + esc(msg || "Loading…") + "</p>"; }
  function badge(text, kind) {
    return '<span class="badge' + (kind ? " badge-" + esc(kind) : "") + '">' + esc(text) + "</span>";
  }
  function progress(label, pct) {
    var p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    return '<div class="progress-wrap"><div class="progress-head"><span>' + esc(label) +
      '</span><span>' + p + '%</span></div><div class="progress" role="progressbar" aria-label="' +
      esc(label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p +
      '"><span style="width:' + p + '%"></span></div></div>';
  }
  function field(label, value) {
    return '<div class="field"><dt>' + esc(label) + "</dt><dd>" + esc(value == null || value === "" ? "—" : value) + "</dd></div>";
  }

  /* ---------------- sample fixture (fictional) ---------------- */
  var SAMPLE_PROPERTY = {
    id: "sample-home", address_line: "123 Sample Oak Lane", city: "Sampletown",
    state: "TN", zip: "37000", year_built: 2010, square_feet: 2450,
    bedrooms: 4, bathrooms: 3, property_type: "Single Family",
    latitude: null, longitude: null, claimed_by: "sample-owner"
  };
  var SAMPLE_RECORDS = [
    { id: "r1", category: "roof", title: "Roof replacement — architectural shingle", description: "Full tear-off and re-roof.", performed_by: "Sample Roofing Co.", cost: 14800, performed_at: "2023-05-17", verified: true },
    { id: "r2", category: "hvac", title: "HVAC system replaced", description: "3-ton heat pump installed.", performed_by: "Sample Comfort LLC", cost: 9200, performed_at: "2022-09-02", verified: true },
    { id: "r3", category: "permit", title: "Deck permit finaled", description: "Rear deck addition.", performed_by: "Sample Builders", cost: 6400, performed_at: "2021-06-11", verified: false },
    { id: "r4", category: "inspection", title: "Annual home inspection", description: "No major findings.", performed_by: "Sample Inspections", cost: 350, performed_at: "2025-03-04", verified: true },
    { id: "r5", category: "warranty", title: "Water heater warranty registered", description: "6-year tank warranty.", performed_by: "Sample Plumbing", cost: 0, performed_at: "2024-01-19", verified: false },
    { id: "r6", category: "maintenance", title: "Gutter cleaning & tune-up", description: "Seasonal service.", performed_by: "Sample Home Care", cost: 240, performed_at: "2025-10-08", verified: false }
  ];
  var SAMPLE = {
    property: SAMPLE_PROPERTY, records: SAMPLE_RECORDS,
    claimed: [Object.assign({}, SAMPLE_PROPERTY, { total: 6, verified: 3 })],
    contributed: [{ id: "sample-home-2", address_line: "45 Example Creek Drive", city: "Sampletown", state: "TN", zip: "37000", total: 2, verified: 1 }]
  };

  /* ================= 1. HomeownerDashboard (/dashboard) ================= */
  function dashboardSection(title, empty, items, opts) {
    opts = opts || {};
    if (!items.length && !empty) return "";
    var body;
    if (!items.length) {
      body = '<div class="empty-card"><p aria-hidden="true">⌂</p><p>' + esc(empty) + "</p></div>";
    } else {
      body = '<ul class="card-grid">' + items.map(function (p) {
        var actions =
          '<details class="actions-menu"><summary aria-label="Property actions for ' + esc(p.address_line) + '">⋮</summary><ul>' +
          '<li><a href="' + safeHref(propHref(p.id, "/health-score")) + '">Health score</a></li>' +
          '<li><a href="' + safeHref(propHref(p.id, "/opportunities")) + '">Opportunities</a></li>' +
          (opts.deletable
            ? '<li><button type="button" class="danger" data-action="request-remove-property" data-property-id="' + esc(p.id) + '">Remove property</button></li>'
            : "") +
          "</ul></details>";
        return '<li class="card property-card">' + actions +
          '<a class="property-link" href="' + safeHref(propHref(p.id)) + '">' +
          '<span class="property-head"><span><strong>' + esc(p.address_line) + "</strong><br>" +
          '<span class="muted">' + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + "</span></span>" +
          (opts.accentBadge ? badge(opts.accentBadge, "outline") : "") + "</span>" +
          '<span class="property-counts"><span class="muted">' + num(p.total || 0) + " records</span>" +
          '<span class="verified">✓ ' + num(p.verified || 0) + " verified</span></span></a></li>";
      }).join("") + "</ul>";
    }
    return '<section aria-label="' + esc(title) + '"><h2>' + esc(title) + "</h2>" + body + "</section>";
  }

  function renderHomeownerDashboard(data) {
    data = data || {};
    var claimed = arr(data.claimed), contributed = arr(data.contributed);
    var confirm = "";
    if (data.pendingDelete) {
      confirm =
        '<section class="confirm-dialog" role="alertdialog" aria-modal="false" aria-labelledby="remove-title" aria-describedby="remove-desc">' +
        '<h2 id="remove-title">Remove this property?</h2>' +
        '<p id="remove-desc">Are you sure you want to remove <strong>' + esc(data.pendingDelete.address_line) +
        "</strong>? This will permanently delete its records, documents, warranties, reports, maintenance history, and uploaded files. This cannot be undone.</p>" +
        '<div class="button-row"><button type="button" data-action="cancel-remove-property"' +
        (data.deleting ? " disabled" : "") + ">Cancel</button>" +
        '<button type="button" class="danger" data-action="confirm-remove-property" data-property-id="' +
        esc(data.pendingDelete.id) + '"' + (data.deleting ? " disabled" : "") + ">" +
        (data.deleting ? "Removing…" : "Delete permanently") + "</button></div></section>";
    }
    return page(data, "dashboard-title",
      '<header class="page-head"><div><p class="eyebrow">' + esc(data.role || "homeowner") + " dashboard</p>" +
      '<h1 id="dashboard-title">Your homes</h1></div>' +
      '<a class="button" href="/search"><span aria-hidden="true">+</span> Add or find a property</a></header>' +
      dashboardSection("Claimed properties",
        "You haven't claimed a home yet. Search for your address to get started.",
        claimed, { accentBadge: "Owner", deletable: true }) +
      dashboardSection("Properties you've contributed to", "", contributed, {}) +
      confirm);
  }

  /* ================= 2. PropertyView (/property/:id, /r/:token) ================= */
  var PROPERTY_TABS = [
    ["Overview", ""], ["Timeline", "/timeline"], ["Documents", "/vault"],
    ["Systems", "/systems"], ["Warranties", "/warranties"], ["Maintenance", "/maintenance"],
    ["Insurance", "/insurance"], ["Contractors", "/contractors"],
    ["Report", "/buyer-report"], ["AI Assistant", "/ask"]
  ];
  var INTELLIGENCE_GROUPS = [
    ["Dashboard", [["Map", "/intel-map"], ["Health", "/health"], ["Confidence", "/confidence"], ["Timeline", "/timeline"], ["Systems", "/systems"]]],
    ["AI & Reports", [["AI Advisor", "/ask"], ["Buyer Report", "/buyer-report"], ["Annual Report", "/annual-report"], ["Reports", "/reports"]]],
    ["Risk", [["Risk Score", "/risk"], ["Hazards", "/hazards"], ["Crime", "/crime"], ["Weather", "/weather"]]],
    ["Insurance & Value", [["Insurance Review", "/insurance"], ["Insurance Readiness", "/insurance-readiness"], ["Value Protection", "/value-protection"], ["ROI Calculator", "/roi"]]],
    ["Maintenance", [["Maintenance Center", "/maintenance"], ["Reminders", "/reminders"], ["Forecast", "/forecast"], ["Deferred", "/deferred"]]],
    ["Market & Neighborhood", [["Neighborhood", "/neighborhood"], ["Regional Education", "/regional"], ["Marketplace", "/marketplace"], ["Boundary", "/boundary"]]],
    ["Ownership & Trust", [["Home Passport", "/passport"], ["Contractor Scores", "/contractors"], ["Certified™", "/certification"], ["Engagement", "/engagement"]]],
    ["Lifecycle & Tools", [["Digital Twin", "/twin"], ["Negotiation AI", "/negotiate"], ["Estate Planning", "/estate"], ["Permit Portal", "/gov"], ["Disaster Vault", "/vault-dr"], ["Emergency Mode", "/emergency"], ["Document Vault", "/vault"], ["Projects", "/projects"]]]
  ];
  var REPORT_TYPES = {
    buyer: "Buyer's Due-Diligence Report", seller: "Seller's Disclosure Report",
    insurance: "Insurance Underwriting Report", roof: "Roof Condition Report",
    maintenance: "Maintenance Plan"
  };

  function renderPropertyView(data) {
    data = data || {};
    if (data.state === "loading") return page(data, "pv-title", '<h1 id="pv-title">Property report</h1>' + loadingState("Loading report…"));
    var p = data.property;
    if (!p) return page(data, "pv-title", '<h1 id="pv-title">Property not found.</h1><p><a class="button" href="/search">Back to search</a></p>');
    var records = arr(data.records), attachments = arr(data.attachments);
    var shared = !!data.shared, canEdit = !!data.canEdit && !shared;
    var verifiedCount = records.filter(function (r) { return r.verified; }).length;
    var totalSpent = records.reduce(function (s, r) { return s + (Number(r.cost) || 0); }, 0);
    var health = data.health || { score: null, label: "Not computed yet" };
    var risks = arr(data.risks);

    var actions = '<div class="button-row" role="group" aria-label="Report actions">' +
      '<button type="button" data-action="print">Print</button>' +
      '<button type="button" data-action="download-pdf">Download PDF</button>' +
      (data.canShare && !shared ? '<button type="button" data-action="create-share-link">Share</button>' : "") +
      (canEdit ? '<details class="actions-menu"><summary>AI reports</summary><ul aria-label="Generate AI report">' +
        Object.keys(REPORT_TYPES).map(function (k) {
          return '<li><a href="' + safeHref(propHref(p.id, "/report/" + k)) + '">' + esc(REPORT_TYPES[k]) + "</a></li>";
        }).join("") + "</ul></details>" : "") +
      (canEdit && !p.claimed_by ? '<button type="button" data-action="claim-home">Claim home</button>' : "") +
      (canEdit ? '<button type="button" data-action="add-record">Add record</button>' : "") + "</div>";

    var tabs = shared ? "" :
      '<nav class="property-tabs" aria-label="Property sections"><ul>' +
      PROPERTY_TABS.map(function (t, i) {
        return '<li><a href="' + safeHref(propHref(p.id, t[1])) + '"' +
          (i === 0 ? ' aria-current="page" class="active"' : "") + ">" + esc(t[0]) + "</a></li>";
      }).join("") + "</ul></nav>";

    var hero = '<section class="report-hero" aria-label="Property summary">' +
      '<p class="eyebrow">✓ Orivaz Property Report</p><h1 id="pv-title">' + esc(p.address_line) + "</h1>" +
      '<p>' + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + "</p>" +
      '<dl class="stat-strip">' +
      field("Year built", p.year_built == null ? "—" : p.year_built) +
      field("Square feet", p.square_feet == null ? "—" : num(p.square_feet)) +
      field("Beds / Baths", (p.bedrooms == null ? "—" : p.bedrooms) + " / " + (p.bathrooms == null ? "—" : p.bathrooms)) +
      field("Type", p.property_type || "—") + "</dl></section>";

    var map = '<figure class="map-placeholder"><figcaption>Map — ' +
      esc(p.address_line + ", " + p.city + ", " + p.state + " " + p.zip) +
      (p.latitude != null && p.longitude != null
        ? " (" + esc(p.latitude) + ", " + esc(p.longitude) + ")"
        : " (coordinates not on file; map renders in the shell once geocoded)") +
      '</figcaption><div class="map-canvas" role="img" aria-label="Map location for ' +
      esc(p.address_line) + '">⌖</div></figure>';

    var healthRisk = '<div class="card-grid two">' +
      '<section class="card" aria-label="Home health score"><h2>Home Health Score</h2>' +
      (health.score == null ? '<p class="muted">' + esc(health.label) + "</p>"
        : '<p class="big-score">' + num(health.score) + '<span class="muted"> / 100</span></p><p>' + esc(health.label) + "</p>") +
      "</section>" +
      '<section class="card" aria-label="Risk badges"><h2>Risk</h2>' +
      (risks.length ? '<ul class="badge-list">' + risks.map(function (r) {
        return "<li>" + badge(r.label + ": " + r.level, r.level) + "</li>";
      }).join("") + "</ul>" : '<p class="muted">No risk badges computed yet.</p>') +
      "</section></div>";

    var summary = '<dl class="stat-strip three">' +
      field("Total records", records.length) + field("Verified", verifiedCount) +
      field("Documented spend", money(totalSpent)) + "</dl>";

    var timeline = '<section class="card" aria-label="Home timeline"><h2>Timeline</h2>' +
      (records.length ? '<ol class="timeline">' + records.map(function (r) {
        var att = attachments.filter(function (a) { return a.record_id === r.id; }).length;
        return "<li><p class=\"muted\">" + fmtDate(r.performed_at || r.created_at) + " · " + esc(titleCase(r.category)) + "</p>" +
          "<h3>" + esc(r.title) + (r.verified ? ' <span class="verified" aria-label="Verified record">✓</span>' : "") + "</h3>" +
          (r.description ? "<p>" + esc(r.description) + "</p>" : "") +
          '<p class="muted">' + [r.performed_by, r.cost ? money(r.cost) : "", att ? att + " attachment" + (att === 1 ? "" : "s") : ""]
            .filter(Boolean).map(esc).join(" · ") + "</p>" +
          (data.canVerify && !shared
            ? '<button type="button" data-action="toggle-verify" data-record-id="' + esc(r.id) + '">' +
              (r.verified ? "Unverify" : "Verify") + "</button>" : "") + "</li>";
      }).join("") + "</ol>" : emptyState("No records yet.")) + "</section>";

    var envRegional =
      '<section class="card" aria-label="Environmental"><h2>Environmental</h2><p class="muted">' +
      esc(data.environmental || "Flood, storm, and environmental history for this property appears here once sourced.") + "</p></section>" +
      '<section class="card" aria-label="Regional and systems"><h2>Regional &amp; Systems</h2><p class="muted">' +
      esc(data.regional || "Region-specific guidance (termite, humidity, storm prep) for " + (p.state || "this state") + " appears here.") + "</p></section>";

    var trust = shared ? "" :
      '<section class="card" aria-label="Property trust platform"><h2>Property Trust Platform</h2>' +
      '<ul class="card-grid">' + ["Ownership Passport", "Certification", "Warranty Passport", "Verified Contractors"].map(function (t) {
        return '<li class="card"><h3>' + esc(t) + '</h3><p class="muted">Trust records for this home.</p></li>';
      }).join("") + "</ul></section>";

    var hub = shared ? "" :
      '<section class="card" aria-label="Property Intelligence"><h2>Property Intelligence</h2>' +
      '<p class="muted">Complete operating system for this home.</p>' +
      INTELLIGENCE_GROUPS.map(function (g) {
        return '<h3 class="eyebrow">' + esc(g[0]) + '</h3><ul class="chip-list">' +
          g[1].map(function (it) {
            return '<li><a class="chip" href="' + safeHref(propHref(p.id, it[1])) + '">' + esc(it[0]) + "</a></li>";
          }).join("") + "</ul>";
      }).join("") + "</section>";

    var assistant = (!shared && data.signedIn)
      ? '<section class="card" aria-label="AI Assistant"><h2>AI Assistant</h2>' +
        '<form data-action-form="ask-property-ai"><label for="pv-ask">Ask about this home</label>' +
        '<input id="pv-ask" name="question" type="text" autocomplete="off" placeholder="e.g. When was the roof replaced?">' +
        '<button type="submit">Ask</button></form>' +
        '<p class="muted">Answers are generated from this home\'s records; verify with a licensed professional.</p></section>'
      : "";

    var docs = attachments.length
      ? '<section class="card" aria-label="Documents and photos"><h2>Documents &amp; photos</h2><ul class="attachment-grid">' +
        attachments.map(function (a) {
          var isImg = String(a.file_type || "").indexOf("image/") === 0;
          return '<li><a href="' + safeHref(a.file_url) + '" target="_blank" rel="noreferrer">' +
            (isImg ? '<img src="' + safeHref(a.file_url) + '" alt="' + esc(a.file_name) + '" loading="lazy">'
                   : '<span aria-hidden="true">▤</span> ' + esc(a.file_name)) + "</a></li>";
        }).join("") + "</ul></section>"
      : "";

    return page(data, "pv-title",
      '<div class="page-head">' + backLink("/search", "Back to search") + actions + "</div>" +
      tabs + '<div id="report-printable">' + hero + map + healthRisk + summary + timeline +
      envRegional + trust + hub + assistant + docs +
      '<p class="muted center">Generated by Orivaz Property Report on ' + fmtDate(data.generatedAt || new Date().toISOString()) + "</p></div>");
  }

  /* ================= 3. PropertyVault (/property/:id/vault) ================= */
  function renderPropertyVault(data) {
    data = data || {};
    var docs = arr(data.documents);
    var body = data.state === "loading" ? loadingState()
      : !docs.length ? emptyState("No documents yet.")
      : '<ul class="doc-list">' + docs.map(function (d) {
          return '<li class="card doc-row"><span aria-hidden="true">▤</span><div>' +
            "<strong>" + esc(d.title) + "</strong>" +
            (d.description ? "<p>" + esc(d.description) + "</p>" : "") +
            '<p class="muted">' + esc(titleCase(d.doc_type)) + " · " + esc(titleCase(d.source)) +
            " · " + fmtDate(d.created_at) + "</p></div>" +
            (d.url ? '<a href="' + safeHref(d.url) + '" target="_blank" rel="noreferrer">Open<span class="sr-only"> ' + esc(d.title) + "</span></a>" : "") +
            "</li>";
        }).join("") + "</ul>";
    return page(data, "vault-title",
      backLink(propHref(data.propertyId), "Back to property") +
      '<h1 id="vault-title">Document Vault</h1><p class="muted">All documents tied to this property.</p>' + body);
  }

  /* ================= 4. PropertyProjects (/property/:id/projects) ================= */
  function renderPropertyProjects(data) {
    data = data || {};
    var projects = arr(data.projects), milestones = arr(data.milestones);
    var body = !projects.length ? emptyState("No projects yet.")
      : projects.map(function (p) {
          var ms = milestones.filter(function (m) { return m.project_id === p.id; });
          return '<article class="card"><header class="page-head"><div><h2>⚒ ' + esc(p.title) + "</h2>" +
            (p.description ? '<p class="muted">' + esc(p.description) + "</p>" : "") + "</div>" +
            badge(titleCase(p.status), "muted") + "</header>" +
            '<dl class="stat-strip three">' + field("Type", titleCase(p.project_type)) +
            field("Target", p.target_completion_date ? fmtDate(p.target_completion_date) : "—") +
            field("Budget", moneyCents(p.budget_cents)) + "</dl>" +
            (ms.length ? '<h3>Milestones</h3><ul class="milestones">' + ms.map(function (m) {
              var done = m.status === "completed";
              return '<li><span aria-hidden="true">' + (done ? "✓" : "○") + "</span> " + esc(m.title) +
                '<span class="sr-only"> (' + (done ? "completed" : esc(titleCase(m.status))) + ")</span>" +
                (m.due_date ? ' <span class="muted">· due ' + fmtDate(m.due_date) + "</span>" : "") + "</li>";
            }).join("") + "</ul>" : "") + "</article>";
        }).join("");
    return page(data, "projects-title",
      backLink(propHref(data.propertyId), "Back to property") +
      '<h1 id="projects-title">Projects</h1>' + body);
  }

  /* ================= 5. PropertyTimeline (/property/:id/timeline) ================= */
  var TIMELINE_CATEGORIES = ["Built", "Sale", "Permit", "Inspection", "Remodel", "Repair",
    "Maintenance", "Insurance Claim", "Roof Replacement", "HVAC Replacement", "Plumbing",
    "Electrical", "Solar", "Appliance", "Storm Event", "Realtor Note", "Contractor Note",
    "Builder Warranty", "Other"];

  function renderPropertyTimeline(data) {
    data = data || {};
    var events = arr(data.events).slice().sort(function (a, b) {
      return String(b.occurred_at || "").localeCompare(String(a.occurred_at || ""));
    });
    var form = data.signedIn
      ? '<details class="card"><summary class="button">+ Add event</summary>' +
        '<form data-action-form="add-timeline-event"><h2>Add timeline event</h2>' +
        '<label for="tl-date">Date</label><input id="tl-date" name="occurred_at" type="date" required>' +
        '<label for="tl-category">Category</label><select id="tl-category" name="category">' +
        TIMELINE_CATEGORIES.map(function (c) {
          return '<option value="' + esc(c) + '"' + (c === "Maintenance" ? " selected" : "") + ">" + esc(c) + "</option>";
        }).join("") + "</select>" +
        '<label for="tl-title">Title</label><input id="tl-title" name="title" type="text" required>' +
        '<label for="tl-desc">Description</label><textarea id="tl-desc" name="description" rows="3"></textarea>' +
        '<label for="tl-contractor">Contractor</label><input id="tl-contractor" name="contractor_name" type="text">' +
        '<label for="tl-cost">Cost ($)</label><input id="tl-cost" name="cost" type="number" min="0" step="0.01">' +
        '<button type="submit">Add event</button></form></details>'
      : "";
    var list = !events.length ? emptyState("No events yet.")
      : '<ol class="timeline">' + events.map(function (e) {
          return '<li class="card"><p>' + badge(e.category, "outline") +
            ' <time class="muted" datetime="' + esc(String(e.occurred_at || "").slice(0, 10)) + '">' +
            fmtDate(e.occurred_at) + "</time></p>" +
            "<h2>" + esc(e.title) + (e.verified ? ' <span class="verified" aria-label="Verified event">✓</span>' : "") + "</h2>" +
            (e.description ? "<p>" + esc(e.description) + "</p>" : "") +
            ((e.contractor_name || e.cost_cents)
              ? '<p class="muted">' + [e.contractor_name, e.cost_cents ? moneyCents(e.cost_cents) : ""]
                  .filter(Boolean).map(esc).join(" · ") + "</p>" : "") + "</li>";
        }).join("") + "</ol>";
    return page(data, "timeline-title",
      backLink(propHref(data.propertyId), "Back to property") +
      '<header class="page-head"><div><h1 id="timeline-title">Property Timeline</h1>' +
      '<p class="muted">Every chapter in this home\'s history.</p></div></header>' + form + list);
  }

  /* ============ 6. PropertyHomeHistory (/properties/:id/home-history) ============ */
  function professionalCard(pro, flags) {
    if (!pro) return '<aside class="card pro-card"><h3>Verified professional</h3><p class="muted">No linked professional on file.</p></aside>';
    var open = arr(flags).filter(function (f) { return !f.resolved; });
    return '<aside class="card pro-card" aria-label="Verified professional"><h3>' +
      esc(pro.professional_name || pro.company_name || "Professional") + "</h3>" +
      (pro.company_name && pro.professional_name ? '<p class="muted">' + esc(pro.company_name) + "</p>" : "") +
      '<dl>' + field("License", pro.license_status_today || pro.license_status || "—") +
      field("Badge", pro.professional_badge_today || pro.badge || "—") +
      field("Insurance", pro.insurance_status_today || "—") + "</dl>" +
      (open.length ? '<p class="warning" role="alert">⚠ ' + open.length + " unresolved fraud flag" +
        (open.length === 1 ? "" : "s") + ": " + open.map(function (f) { return esc(f.reason || f.flag_type || "flag"); }).join("; ") + "</p>" : "") +
      "</aside>";
  }

  function renderPropertyHomeHistory(data) {
    data = data || {};
    if (data.state === "loading")
      return page(data, "hh-title", '<h1 id="hh-title">Home History</h1>' + loadingState("Loading home history…"));
    var p = data.property;
    if (!p) return page(data, "hh-title", '<h1 id="hh-title">Property not found.</h1><p><a href="/">Go home</a></p>');
    var permits = arr(data.permits), work = arr(data.workRows);
    var permitsHtml = '<section aria-label="Permits"><h2>▤ Permits (' + permits.length + ")</h2>" +
      (!permits.length ? emptyState("No permits on file.")
        : permits.map(function (permit) {
            var pro = permit.professional || null;
            var mismatch = pro && permit.applicant_name && pro.professional_name &&
              String(permit.applicant_name).trim().toLowerCase() !== String(pro.professional_name).trim().toLowerCase();
            return '<article class="card split"><div><p class="eyebrow">' + esc(permit.permit_type || "") +
              " · " + esc(permit.permit_number || "") + "</p><h3>" + esc(permit.description || "Permit") + "</h3>" +
              '<dl class="stat-strip two">' + field("Status", titleCase(permit.status || "—")) +
              field("Valuation", permit.valuation != null ? money(permit.valuation) : "—") +
              field("Issued", permit.issued_date || "—") + field("Finaled", permit.finaled_date || "—") + "</dl>" +
              (permit.applicant_name
                ? '<p class="' + (mismatch ? "warning" : "muted") + '"' + (mismatch ? ' role="alert"' : "") +
                  "><strong>Applicant on permit:</strong> " + esc(permit.applicant_name) +
                  (mismatch ? "<br>⚠ Doesn't match linked professional (" + esc(pro.professional_name) + ")" : "") + "</p>"
                : "") + "</div>" + professionalCard(pro, permit.flags) + "</article>";
          }).join("")) + "</section>";

    function workCard(w) {
      return '<article class="card split' + (w.risk_note ? " risk" : "") + '"><div>' +
        '<p class="eyebrow">' + esc(w.work_date || "—") + (w.permit_number ? " · Permit " + esc(w.permit_number) : "") + "</p>" +
        "<h3>" + esc(w.work_performed) + "</h3>" +
        '<dl class="stat-strip two">' +
        field("License at time of work", titleCase(w.license_status_at_time || "—")) +
        field("License today", titleCase(w.license_status_today || "—")) +
        field("Verified at time", w.license_verified ? "Yes" : "No") +
        field("Insurance at time", w.insurance_verified_at_time ? "Yes" : "No") + "</dl>" +
        (w.risk_note ? '<p class="warning" role="alert">⚠ ' + esc(w.risk_note) + "</p>" : "") +
        (w.source_url ? '<p><a href="' + safeHref(w.source_url) + '" target="_blank" rel="noreferrer">Source</a></p>' : "") +
        "</div>" + professionalCard(w.professional || null, w.flags) + "</article>";
    }
    var sortedWork = work.slice().sort(function (a, b) {
      return String(b.work_date || "").localeCompare(String(a.work_date || ""));
    });
    var workHtml = '<section aria-label="Work performed"><h2>⚒ Work performed (' + work.length + ")</h2>" +
      (!work.length ? emptyState("No recorded work history.")
        : data.isPro ? sortedWork.map(workCard).join("")
        : '<div class="paywall"><h3>Full work history is a Pro feature</h3>' +
          "<p>See every recorded job at this address, with then-vs-now contractor verification, fraud flags, and source links.</p>" +
          '<div class="teaser" aria-hidden="true">' + (sortedWork[0]
            ? '<article class="card"><p class="eyebrow">' + esc(sortedWork[0].work_date || "—") + "</p><h4>" +
              esc(sortedWork[0].work_performed) + '</h4><div class="teaser-blur"></div></article>' : "") + "</div>" +
          '<p><a class="button" href="/pricing">Unlock with Pro</a> ' +
          '<a href="/auth">Sign in to unlock</a></p></div>') + "</section>";

    return page(data, "hh-title",
      '<header><p class="muted">⌖ Home History</p><h1 id="hh-title">' +
      esc(p.full_address || p.address_line) + "</h1>" +
      '<p class="muted">Every permit and recorded work item at this property, with the contractor\'s verification status — both at the time of work and today.</p></header>' +
      permitsHtml + workHtml);
  }

  /* ================= 7. PropertySystems (/property/:id/systems) ================= */
  function warrantyStatus(expires, now) {
    if (!expires) return { key: "unknown", label: "No warranty data" };
    var d = new Date(expires), t = now ? new Date(now) : new Date();
    if (isNaN(d)) return { key: "unknown", label: "No warranty data" };
    if (d < t) return { key: "expired", label: "Expired" };
    if (d < new Date(t.getTime() + 90 * 86400000)) return { key: "soon", label: "Expires soon" };
    return { key: "active", label: "Warranty active" };
  }

  function renderPropertySystems(data) {
    data = data || {};
    var sections = arr(data.sections);
    var body = data.state === "loading" ? loadingState("Loading systems…")
      : !sections.length
        ? '<section class="card center"><p aria-hidden="true">⚒</p>' +
          "<p>No systems have been documented for this property yet.</p>" +
          '<p class="muted">A builder or homeowner can add systems from the Home Health page.</p>' +
          '<p><a class="button" href="' + safeHref(propHref(data.propertyId, "/health")) + '">Open Home Health</a></p></section>'
        : '<ul class="card-grid three">' + sections.map(function (s) {
            var st = warrantyStatus(s.warranty_expires, data.now);
            return '<li class="card"><header class="page-head"><h2>' + esc(s.section) + "</h2>" +
              badge(st.label, st.key) + "</header><dl>" +
              field("Installed", s.install_date ? fmtDate(s.install_date) : "—") +
              field("Contractor", s.contractor_name || "—") +
              field("Warranty exp.", s.warranty_expires ? fmtDate(s.warranty_expires) : "—") +
              field("Expected life", s.lifespan_years ? s.lifespan_years + " yrs" : "—") + "</dl>" +
              (s.notes ? '<p class="muted">' + esc(s.notes) + "</p>" : "") + "</li>";
          }).join("") + "</ul>";
    return page(data, "systems-title",
      backLink(propHref(data.propertyId), "Back to property") +
      '<header class="page-head"><div><h1 id="systems-title">⚒ Property Systems</h1>' +
      '<p class="muted">' + esc(data.address || "Every system in this home — install dates, warranties, and service history.") + "</p></div>" +
      '<div class="button-row"><a class="button secondary" href="' + safeHref(propHref(data.propertyId, "/warranties")) + '">View warranties</a>' +
      '<a class="button" href="' + safeHref(propHref(data.propertyId, "/maintenance")) + '">Schedule service</a></div></header>' + body);
  }

  /* ================= 8. DigitalTwin (/property/:id/twin) ================= */
  var ROOM_TYPES = ["bedroom", "bathroom", "kitchen", "living", "dining", "office",
    "garage", "basement", "attic", "laundry", "outdoor", "other"];
  var ROOM_CONDITIONS = ["excellent", "good", "fair", "poor"];

  function renderDigitalTwin(data) {
    data = data || {};
    var rooms = arr(data.rooms);
    var totalSqft = rooms.reduce(function (s, r) { return s + (Number(r.square_feet) || 0); }, 0);
    var form = '<section class="card" aria-label="Add room"><h2>Add room</h2>' +
      '<form data-action-form="add-room">' +
      '<label for="dt-name">Name</label><input id="dt-name" name="room_name" type="text" placeholder="Master bedroom" required>' +
      '<label for="dt-type">Type</label><select id="dt-type" name="room_type">' +
      ROOM_TYPES.map(function (t) { return '<option value="' + t + '">' + t + "</option>"; }).join("") + "</select>" +
      '<label for="dt-floor">Floor</label><input id="dt-floor" name="floor" type="text" value="1">' +
      '<label for="dt-sqft">Square feet</label><input id="dt-sqft" name="square_feet" type="number" min="0" value="150">' +
      '<label for="dt-condition">Condition</label><select id="dt-condition" name="condition">' +
      ROOM_CONDITIONS.map(function (t) {
        return '<option value="' + t + '"' + (t === "good" ? " selected" : "") + ">" + t + "</option>";
      }).join("") + "</select>" +
      '<label for="dt-photo">Photo URL</label><input id="dt-photo" name="photo_url" type="url">' +
      '<label for="dt-notes">Notes / features</label><input id="dt-notes" name="notes" type="text">' +
      '<button type="submit">+ Add room</button></form></section>';
    var body = data.state === "loading" ? loadingState()
      : !rooms.length ? '<section class="card center">' + emptyState("No rooms documented yet.") + "</section>"
      : '<ul class="card-grid three">' + rooms.map(function (r) {
          return '<li class="card room-card">' +
            (r.photo_url ? '<img src="' + safeHref(r.photo_url) + '" alt="' + esc(r.room_name) + '" loading="lazy">' : "") +
            '<header class="page-head"><div><h2>' + esc(r.room_name) + '</h2><p class="muted">' +
            esc(r.room_type || "—") + " · floor " + esc(r.floor == null ? "—" : r.floor) + "</p></div>" +
            '<button type="button" data-action="remove-room" data-room-id="' + esc(r.id) +
            '" aria-label="Remove ' + esc(r.room_name) + '">🗑</button></header>' +
            '<p><span class="muted">' + (r.square_feet == null ? "—" : num(r.square_feet)) + " sq ft</span> " +
            badge(r.condition || "—", r.condition || "unknown") + "</p>" +
            (r.notes ? '<p class="muted">' + esc(r.notes) + "</p>" : "") + "</li>";
        }).join("") + "</ul>";
    return page(data, "twin-title",
      backLink(propHref(data.propertyId), "Back to property") +
      '<h1 id="twin-title">▦ Digital Twin</h1>' +
      '<p class="muted">A room-by-room map of your home with condition, features, and photos.</p>' +
      '<section class="card page-head" aria-label="Twin summary"><p><strong>⌂ ' + rooms.length +
      ' rooms</strong></p><p class="muted">' + num(totalSqft) + " sq ft documented</p></section>" +
      form + body);
  }

  /* ============ 9. PropertyBoundary (/property/:id/boundary) ============ */
  var LAYER_GROUPS = [
    ["Property", [["parcel", "Parcel boundary"], ["footprint", "Home footprint"], ["lines", "Property lines"], ["labels", "Dimension labels"]]],
    ["Government GIS", [["aerial", "Aerial photography"], ["satellite", "Satellite view"], ["terrain", "Terrain / contours"]]],
    ["Zoning", [["zoning", "Current zoning"], ["future", "Future land use"], ["overlay", "Overlay districts"]]],
    ["FEMA", [["flood", "Flood zones"], ["floodway", "Floodway"]]],
    ["Environmental", [["wetlands", "Wetlands"], ["soils", "Soil types"], ["drainage", "Drainage"]]],
    ["Utilities", [["water_e", "Water easements"], ["sewer_e", "Sewer easements"], ["electric_e", "Electric easements"], ["gas_e", "Gas easements"]]]
  ];
  var BOUNDARY_TABS = [["boundary", "Boundary & legal"], ["easements", "Easements"],
    ["surveys", "Surveys"], ["plat", "Plat map"], ["ai", "AI intelligence"],
    ["topography", "Topography"], ["satellite", "Satellite history"],
    ["timeline", "Timeline"], ["confidence", "Confidence score"]];

  function renderPropertyBoundary(data) {
    data = data || {};
    if (data.state === "loading")
      return page(data, "boundary-title", '<h1 id="boundary-title">Property Boundary &amp; Land Intelligence</h1>' + loadingState("Loading property…"));
    var p = data.property;
    if (!p) return page(data, "boundary-title", '<h1 id="boundary-title">Property not found.</h1><p><a class="button" href="/search">Back to search</a></p>');
    var b = data.boundary || {};
    var active = data.activeLayers || { parcel: true, footprint: true, lines: true, labels: true, aerial: true };
    var easements = arr(data.easements), surveys = arr(data.surveys);
    var observations = arr(data.observations), satellite = arr(data.satelliteHistory);
    var timeline = arr(data.timeline), checks = arr(data.confidenceChecks);
    var pct = checks.length ? Math.round(checks.filter(function (c) { return c.on; }).length / checks.length * 100) : 0;
    var tab = data.activeTab || "boundary";

    var strip = '<dl class="stat-strip five">' +
      field("Parcel #", b.parcel_number) +
      field("Lot size", b.lot_size_sqft != null ? num(b.lot_size_sqft) + " sqft" : "—") +
      field("Acreage", b.acreage != null ? b.acreage + " ac" : "—") +
      field("Zoning", String(b.zoning || "—").split(" ")[0]) +
      field("Flood zone", String(b.flood_zone || "—").split(" ")[0]) + "</dl>";

    var layers = '<section class="card" aria-label="Map layers"><h2>▦ Map layers</h2>' +
      LAYER_GROUPS.map(function (g) {
        return '<fieldset><legend>' + esc(g[0]) + "</legend>" + g[1].map(function (l) {
          var id = "layer-" + l[0];
          return '<div><input type="checkbox" id="' + id + '" data-action-change="toggle-layer" data-layer="' +
            esc(l[0]) + '"' + (active[l[0]] ? " checked" : "") + '><label for="' + id + '">' + esc(l[1]) + "</label></div>";
        }).join("") + "</fieldset>";
      }).join("") + "</section>";

    /* Owned SVG parcel diagram — no external map tiles or libraries. */
    var svgLayers = "";
    if (active.parcel) svgLayers += '<rect x="60" y="40" width="280" height="220" fill="rgba(250,204,21,.12)" stroke="#ca8a04" stroke-width="3"><title>Parcel ' + esc(b.parcel_number || "") + "</title></rect>";
    if (active.lines) svgLayers += '<rect x="60" y="40" width="280" height="220" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"/>';
    if (active.footprint) svgLayers += '<rect x="150" y="100" width="110" height="90" fill="rgba(59,130,246,.35)" stroke="#2563eb" stroke-width="2"><title>Home footprint</title></rect>';
    if (active.electric_e || active.water_e || active.sewer_e || active.gas_e)
      svgLayers += '<rect x="60" y="228" width="280" height="32" fill="rgba(168,85,247,.3)" stroke="#9333ea"><title>Utility easement — 10 ft</title></rect>';
    if (active.labels) svgLayers += '<text x="200" y="32" text-anchor="middle">' + esc(String(b.lot_dimensions || "").split("x")[0].trim()) +
      '</text><text x="352" y="155">' + esc(String(b.lot_dimensions || "").split("x")[1] ? String(b.lot_dimensions).split("x")[1].trim() : "") + "</text>";
    var map = '<figure class="card boundary-map"><figcaption>' +
      '<span class="badge">📐 Measure</span> <span class="badge">⛶ Full screen</span> ' +
      '<span class="muted">Parcel diagram for ' + esc(p.address_line) + " (sample geometry)</span></figcaption>" +
      '<svg viewBox="0 0 400 300" role="img" aria-label="Parcel boundary diagram, ' +
      esc(b.lot_dimensions || "dimensions unknown") + ', ' + esc(b.acreage != null ? b.acreage + " acres" : "") + '">' +
      '<rect x="0" y="0" width="400" height="300" fill="#e7f0e4"/>' + svgLayers +
      '<circle cx="205" cy="145" r="5" fill="#111"/><text x="205" y="90" text-anchor="middle">' + esc(p.address_line) + "</text></svg></figure>";

    var panels = {
      boundary: '<dl class="stat-strip two">' +
        field("Parcel number", b.parcel_number) + field("Lot dimensions", b.lot_dimensions) +
        field("Acreage", b.acreage != null ? b.acreage + " ac" : "—") +
        field("Lot size", b.lot_size_sqft != null ? num(b.lot_size_sqft) + " sqft" : "—") +
        field("Zoning", b.zoning) + field("Future land use", b.future_land_use) +
        field("Overlay districts", arr(b.overlay_districts).join(", ") || "—") +
        field("Property class", b.property_classification) +
        field("FEMA flood zone", b.flood_zone) +
        field("Land / improvement value",
          b.land_value != null ? money(b.land_value) + " / " + money(b.improvement_value) : "—") +
        '</dl><h3>Legal description</h3><p class="legal">' + esc(b.legal_description || "—") + "</p>",
      easements: easements.length
        ? '<table><caption>Recorded easements</caption><thead><tr>' +
          ["Type", "Width", "Location", "Recorded", "Restrictions"].map(function (h) {
            return '<th scope="col">' + h + "</th>";
          }).join("") + "</tr></thead><tbody>" + easements.map(function (e) {
            return '<tr><th scope="row">' + esc(e.type) + "</th><td>" + esc(e.width) + "</td><td>" +
              esc(e.side) + "</td><td>" + esc(e.doc) + "</td><td>" + esc(e.restrictions) + "</td></tr>";
          }).join("") + "</tbody></table>"
        : emptyState("No easements on file."),
      surveys: '<div class="page-head"><h3>Recorded surveys</h3>' +
        '<button type="button" data-action="upload-survey">Upload survey</button></div>' +
        (surveys.length ? '<ul>' + surveys.map(function (s) {
          return '<li class="card page-head"><div><strong>' + esc(s.type) + '</strong><p class="muted">' +
            esc(s.surveyor) + " • " + esc(s.license) + " • Recorded " + fmtDate(s.date) + "</p></div>" +
            '<button type="button" data-action="view-survey-pdf" data-survey="' + esc(s.type) + '">View PDF</button></li>';
        }).join("") + "</ul>" : emptyState("No surveys on file.")),
      plat: '<div class="split"><div class="plat-thumb" role="img" aria-label="Plat thumbnail">Plat thumbnail</div><div>' +
        "<h3>" + esc((data.plat && data.plat.name) || "Sample Meadows, Phase 2") + "</h3>" +
        '<p class="muted">' + esc((data.plat && data.plat.record) || "Plat Book 88, Page 142 • Recorded June 1, 2008") + "</p>" +
        "<p>Original lot layout, dimensions, easements, drainage, and street dedications recorded with the county.</p>" +
        '<button type="button" data-action="view-plat">View recorded plat</button></div></div>',
      ai: "<h3>✓ AI boundary intelligence</h3>" +
        (observations.length ? '<ul>' + observations.map(function (o) {
          var icon = o.severity === "warning" ? "⚠" : o.severity === "ok" ? "✓" : "ℹ";
          return '<li class="card"><p><span aria-hidden="true">' + icon + "</span> <strong>" + esc(o.feature) +
            '</strong> <span class="sr-only">(' + esc(o.severity) + ')</span></p><p class="muted">' + esc(o.observation) + "</p></li>";
        }).join("") + "</ul>" : emptyState("No AI observations yet.")) +
        '<p class="muted">AI observations compare aerial imagery to public parcel boundaries. Informational only — not a substitute for a licensed land survey.</p>',
      topography: '<dl class="stat-strip two">' +
        field("Elevation", (data.topography && data.topography.elevation) || "312 ft") +
        field("Slope", (data.topography && data.topography.slope) || "3% (gentle)") +
        field("Drainage direction", (data.topography && data.topography.drainage) || "Northeast → Southwest") +
        field("High / low points", (data.topography && data.topography.highLow) || "NE corner / SW corner") +
        '</dl><p>⛰ Useful for roofing, drainage planning, foundation evaluation, landscaping, and retaining walls.</p>',
      satellite: "<h3>🛰 Historical aerial timeline</h3>" +
        (satellite.length ? '<ol class="timeline">' + satellite.map(function (s) {
          return "<li><strong>" + esc(s.year) + '</strong><p class="muted">' + esc(s.note) + "</p></li>";
        }).join("") + "</ol>" : emptyState("No aerial history yet.")),
      timeline: timeline.length ? '<ol class="timeline">' + timeline.map(function (t) {
          return "<li><strong>" + esc(t.title) + '</strong><p class="muted">' + fmtDate(t.date) + " • " + esc(t.source) + "</p></li>";
        }).join("") + "</ol>" : emptyState("No boundary timeline yet."),
      confidence: "<h3>Property Confidence Score</h3>" +
        '<p class="big-score">' + pct + "%</p>" + progress("Property Confidence Score", pct) +
        '<ul class="card-grid two">' + checks.map(function (c) {
          return '<li class="card"><span aria-hidden="true">' + (c.on ? "●" : "○") + "</span> " + esc(c.label) +
            '<span class="sr-only"> (' + (c.on ? "verified" : "missing") + ")</span></li>";
        }).join("") + "</ul>" +
        '<p class="muted">Higher confidence means more verified public records and documentation back this property\'s digital history — useful for buyers, insurers, lenders, and contractors.</p>'
    };

    var tabs = '<div class="tabs"><div role="tablist" aria-label="Boundary sections">' +
      BOUNDARY_TABS.map(function (t) {
        return '<button type="button" role="tab" id="tab-' + t[0] + '" aria-controls="panel-' + t[0] +
          '" aria-selected="' + (tab === t[0]) + '" data-action="boundary-tab" data-tab="' + t[0] + '">' + esc(t[1]) + "</button>";
      }).join("") + "</div>" +
      BOUNDARY_TABS.map(function (t) {
        return '<section role="tabpanel" id="panel-' + t[0] + '" aria-labelledby="tab-' + t[0] + '"' +
          (tab === t[0] ? "" : " hidden") + ' class="card">' + panels[t[0]] + "</section>";
      }).join("") + "</div>";

    return page(data, "boundary-title",
      '<header class="page-head"><div>' + backLink(propHref(p.id), "Back to property") +
      '<h1 id="boundary-title">⌖ Property Boundary &amp; Land Intelligence</h1>' +
      '<p class="muted">' + esc(p.address_line) + ", " + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + "</p></div>" +
      '<div class="button-row"><button type="button" data-action="print">Property report</button>' +
      '<button type="button" data-action="share-link">Share</button></div></header>' +
      strip + '<div class="split boundary-layout">' + layers + map + "</div>" + tabs);
  }

  /* ============ 10. HomeEngagement (/property/:id/engagement) ============ */
  var HOME_SECTIONS = [
    { key: "roof", label: "Roof", categories: ["roof"] },
    { key: "hvac", label: "HVAC", categories: ["hvac"] },
    { key: "electrical", label: "Electrical", categories: ["electrical"] },
    { key: "plumbing", label: "Plumbing", categories: ["plumbing"] },
    { key: "foundation", label: "Foundation", categories: ["foundation"] },
    { key: "windows", label: "Windows", categories: ["renovation", "other"], match: /window/i },
    { key: "appliances", label: "Appliances", categories: ["maintenance", "warranty", "other"], match: /appliance|fridge|washer|dryer|dishwasher|oven/i },
    { key: "permits", label: "Permits", categories: ["permit"] },
    { key: "inspections", label: "Inspections", categories: ["inspection"] },
    { key: "warranties", label: "Warranties", categories: ["warranty"] },
    { key: "landscaping", label: "Landscaping", categories: ["landscaping"] },
    { key: "claims", label: "Insurance claims", categories: ["claim"] }
  ];

  /* Port of the source homeScore logic (same weights, points, achievements). */
  function computeHomeScore(records) {
    records = arr(records);
    var total = records.length;
    var verified = records.filter(function (r) { return r.verified; }).length;
    var sections = HOME_SECTIONS.map(function (s) {
      var matching = records.filter(function (r) {
        var cat = String(r.category || "").toLowerCase();
        if (s.categories.indexOf(cat) === -1) return false;
        return s.match ? s.match.test(r.title || "") : true;
      });
      var v = matching.filter(function (r) { return r.verified; }).length;
      return { key: s.key, label: s.label, count: matching.length, verifiedCount: v,
               completion: matching.length ? (v > 0 ? 100 : 50) : 0 };
    });
    var completion = Math.round(sections.reduce(function (a, s) { return a + s.completion; }, 0) / sections.length);
    var verifyRatio = total ? verified / total : 0;
    var score = Math.min(100, Math.round(completion * 0.6 + verifyRatio * 100 * 0.25 + Math.min(15, total)));
    var missing = sections.filter(function (s) { return s.completion < 100; })
      .map(function (s) { return { key: s.key, label: s.label }; });
    var improvement = { renovation: 1, roof: 1, hvac: 1, electrical: 1, plumbing: 1, windows: 1, solar: 1, landscaping: 1, construction: 1 };
    var totalInvestment = records.filter(function (r) { return improvement[String(r.category || "").toLowerCase()]; })
      .reduce(function (a, r) { return a + (Number(r.cost) || 0); }, 0);
    var pointsPer = { permit: 100, inspection: 150, warranty: 100, maintenance: 40, renovation: 250,
      repair: 75, roof: 250, hvac: 200, electrical: 200, plumbing: 200, claim: 125, landscaping: 50, other: 25 };
    var points = records.reduce(function (a, r) {
      return a + (pointsPer[String(r.category || "other").toLowerCase()] || 25) +
        (r.verified ? 50 : 0) + ((r.attachmentsCount || 0) > 0 ? 25 : 0);
    }, 0);
    function has(cat, ver) { return records.some(function (r) { return r.category === cat && (!ver || r.verified); }); }
    var achievements = [
      { id: "first_upload", label: "First Upload", description: "Add your first record", earned: total >= 1 },
      { id: "warranty_protector", label: "Warranty Protector", description: "Document a warranty", earned: has("warranty") },
      { id: "roof_verified", label: "Roof Verified", description: "Verified roof record on file", earned: has("roof", true) },
      { id: "maintenance_master", label: "Maintenance Master", description: "Log 5+ maintenance records",
        earned: records.filter(function (r) { return r.category === "maintenance"; }).length >= 5 },
      { id: "storm_ready", label: "Storm Ready", description: "Document an insurance claim or storm event", earned: has("claim") },
      { id: "insurance_ready", label: "Insurance Ready", description: "Have inspection + warranty + permit on file",
        earned: ["inspection", "warranty", "permit"].every(function (c) { return has(c); }) },
      { id: "master_homeowner", label: "Master Homeowner", description: "Reach a Verified Home Score of 90+", earned: score >= 90 }
    ];
    var estimatedScoreAfter = Math.min(100,
      Math.round(100 * 0.6 + 0.9 * 100 * 0.25 + Math.min(15, total + missing.length)));
    return { score: score, completion: completion, totalRecords: total, verifiedRecords: verified,
             sections: sections, missing: missing, totalInvestment: totalInvestment, points: points,
             achievements: achievements, estimatedScoreAfter: estimatedScoreAfter };
  }

  function renderHomeEngagement(data) {
    data = data || {};
    if (data.state === "loading")
      return page(data, "engagement-title", '<h1 id="engagement-title">Home Engagement</h1>' + loadingState("Loading your home score…"));
    var p = data.property;
    if (!p) return page(data, "engagement-title", '<h1 id="engagement-title">Property not found.</h1>');
    var r = data.result || computeHomeScore(data.records);
    var label = r.score >= 90 ? "Excellent" : r.score >= 75 ? "Strong" : r.score >= 50 ? "Building" : "Just starting";
    var rewardRows = [["Permit", 100], ["Invoice", 50], ["Inspection report", 150], ["Warranty", 100],
      ["Maintenance record", 40], ["Project photos", 25], ["Verified contractor project", 250], ["Annual inspection", 500]];
    return page(data, "engagement-title",
      '<header class="page-head"><div>' + backLink(propHref(p.id), "Back to property") +
      '<h1 id="engagement-title">Home Engagement</h1><p class="muted">⌖ ' +
      esc(p.address_line) + ", " + esc(p.city) + ", " + esc(p.state) + "</p></div>" +
      '<a class="button" href="' + safeHref(propHref(p.id)) + '">Add a record</a></header>' +
      '<section class="card split" aria-label="Verified Home Score"><div class="score-hero">' +
      '<p class="eyebrow">Verified Home Score</p><p class="big-score">' + r.score + "</p><p>" + label +
      '</p><p class="muted">out of 100</p></div><div>' +
      progress("Documentation completion", r.completion) +
      '<dl class="stat-strip four">' + field("Records", r.totalRecords) + field("Verified", r.verifiedRecords) +
      field("Points", num(r.points)) + field("Documented spend", money(r.totalInvestment)) + "</dl>" +
      (r.missing.length ? '<p>Complete your record to reach <strong>' + r.estimatedScoreAfter + "</strong> " +
        badge("+" + (r.estimatedScoreAfter - r.score) + " pts", "outline") + "</p>" +
        '<p class="muted">' + r.missing.length + " sections still need documentation.</p>" : "") +
      "</div></section>" +
      '<section class="card" aria-label="Home progress tracker"><h2>Home progress tracker</h2>' +
      '<p class="muted">Every section you document strengthens your home\'s verified history.</p>' +
      '<ul class="card-grid three">' + r.sections.map(function (s) {
        return '<li class="card"><p><strong>' + esc(s.label) + '</strong> <span class="muted">' +
          s.count + " " + (s.count === 1 ? "record" : "records") + "</span></p>" +
          progress(s.label + " completion", s.completion) +
          '<p class="muted">' + (s.completion === 100 ? "Verified" : s.completion === 50 ? "Documented" : "Missing") + "</p></li>";
      }).join("") + "</ul></section>" +
      (r.missing.length
        ? '<section class="card warning-card" aria-label="Missing documentation"><h2>Missing documentation</h2>' +
          '<p class="muted">Comparable verified homes average <strong>92%</strong>. Closing these gaps increases buyer confidence and verified value.</p>' +
          '<ul class="chip-list">' + r.missing.map(function (m) {
            return '<li>' + badge(m.label, "outline") + "</li>";
          }).join("") + '</ul><p><a class="button" href="' + safeHref(propHref(p.id)) + '">Add missing records →</a></p></section>'
        : "") +
      '<section class="card" aria-label="Achievements"><h2>Achievements</h2>' +
      '<p class="muted">Earn badges as you build out your home\'s verified history.</p>' +
      '<ul class="card-grid three">' + r.achievements.map(function (a) {
        return '<li class="card' + (a.earned ? " earned" : " unearned") + '"><p><strong>' + esc(a.label) + "</strong> " +
          (a.earned ? badge("Earned", "active") : "") + '</p><p class="muted">' + esc(a.description) + "</p></li>";
      }).join("") + "</ul></section>" +
      '<section class="card" aria-label="Orivaz Rewards"><h2>Orivaz Rewards</h2>' +
      '<p class="muted">Points earned for each documented action. Redeem with partners for contractor discounts, warranties, inspections, and more.</p>' +
      '<p><span class="big-score">' + num(r.points) + '</span> <span class="muted">points earned</span></p>' +
      '<table><caption>Points by documented action</caption><tbody>' + rewardRows.map(function (row) {
        return '<tr><th scope="row">' + esc(row[0]) + "</th><td>+" + row[1] + "</td></tr>";
      }).join("") + "</tbody></table></section>");
  }

  /* ================= 11. MyReports (/my-reports) ================= */
  function renderMyReports(data) {
    data = data || {};
    var rows = arr(data.reports);
    var body = data.state === "loading" ? loadingState()
      : !rows.length
        ? '<section class="card center"><p class="muted">No reports yet.</p>' +
          '<p><a class="button" href="/">Run your first report</a></p></section>'
        : '<ul class="report-list">' + rows.map(function (r) {
            return '<li><a class="card report-row" href="/report/' + encodeURIComponent(String(r.id)) + '">' +
              '<span class="score-circle" aria-label="Living Outlook score ' +
              esc(r.score == null ? "not scored" : r.score) + '">' + esc(r.score == null ? "—" : r.score) + "</span>" +
              "<span><strong>" + esc(r.address_normalized || r.address_raw) + '</strong><br><span class="muted">⌖ ' +
              fmtDate(r.created_at) + " · " + esc(r.status) + '</span></span><span aria-hidden="true">→</span></a></li>';
          }).join("") + "</ul>";
    return page(data, "my-reports-title",
      '<h1 id="my-reports-title">My reports</h1><p class="muted">Every address you\'ve researched, in one place.</p>' + body);
  }

  /* ================= 12. ReportExports (/property/:id/reports) ================= */
  var EXPORT_REPORTS = [
    ["homeowner", "Homeowner Report", "Complete snapshot for the owner"],
    ["full", "Full Orivaz Property Report", "Comprehensive property record"],
    ["buyer", "Buyer Confidence Report", "Built for prospective buyers"],
    ["seller", "Seller Listing Packet", "Showcase your home's history"],
    ["realtor", "Realtor Listing Readiness", "Pre-listing checklist + summary"],
    ["insurance_claim", "Insurance Report", "Photos, timelines, contractors"],
    ["disaster", "Disaster Recovery Packet", "Everything an adjuster needs"],
    ["contractor", "Contractor Report", "Verified work history"],
    ["maintenance", "Maintenance History Report", "Service log over time"],
    ["permit", "Permit Compliance Report", "Permits and inspections"],
    ["inspector", "Inspector Report", "Findings, recommendations, photos"],
    ["builder", "Builder Report", "Handoff package for new builds"],
    ["investor", "Investor Portfolio Report", "Asset-by-asset rollup"],
    ["value", "Property Value Protection", "What's protecting/lowering value"],
    ["passport", "Ownership Passport PDF", "Lifelong, transferable record"]
  ];

  function renderReportExports(data) {
    data = data || {};
    return page(data, "exports-title",
      backLink(propHref(data.propertyId), "Back to property") +
      '<h1 id="exports-title">Report Exports</h1><p class="muted">Professional PDF reports for any audience.</p>' +
      (data.status ? '<p role="status" aria-live="polite">' + esc(data.status) + "</p>" : "") +
      '<ul class="card-grid three">' + EXPORT_REPORTS.map(function (r) {
        var busy = data.busyKey === r[0];
        return '<li class="card"><h2>▤ ' + esc(r[1]) + '</h2><p class="muted">' + esc(r[2]) + "</p>" +
          '<button type="button" data-action="generate-export" data-template="' + esc(r[0]) +
          '" data-title="' + esc(r[1]) + '"' + (busy ? " disabled" : "") + ">" +
          (busy ? "Generating…" : "⬇ Generate") + "</button></li>";
      }).join("") + "</ul>");
  }

  /* ============ 13. PropertyReport (/property/:id/report/:type) ============ */
  function riskCard(r, truncate) {
    return '<article class="card"><header class="page-head"><h3>' + esc(r.name) + "</h3>" +
      badge(r.severity, r.severity) + '</header><p class="muted">' +
      esc(truncate ? String(r.detail || "").slice(0, 80) + "…" : r.detail) + "</p></article>";
  }

  function renderPropertyReport(data) {
    data = data || {};
    if (data.state === "loading")
      return page(data, "report-title", '<h1 id="report-title">Property report</h1>' + loadingState());
    if (data.signedIn === false)
      return page(data, "report-title", '<h1 id="report-title">Sign in required</h1><p><a class="button" href="/auth">Sign in</a></p>');
    var p = data.property, type = data.type;
    if (!p || !REPORT_TYPES[type])
      return page(data, "report-title", '<h1 id="report-title">Report not found.</h1><p><a class="button" href="/search">Back</a></p>');
    var payload = data.report && data.report.payload;
    var head = '<div class="page-head">' + backLink(propHref(p.id), "Back to property") +
      '<div class="button-row" role="group" aria-label="Report actions">' +
      '<button type="button" data-action="regenerate-report"' + (data.generating ? " disabled" : "") + ">↻ Regenerate</button>" +
      '<button type="button" data-action="print">Print</button>' +
      '<button type="button" data-action="download-pdf">Download PDF</button></div></div>' +
      '<section class="report-hero"><p class="eyebrow">✓ ' + esc(REPORT_TYPES[type]) + "</p>" +
      '<h1 id="report-title">' + esc((payload && payload.title) || p.address_line) + "</h1>" +
      "<p>⌖ " + esc(p.address_line) + ", " + esc(p.city) + ", " + esc(p.state) + " " + esc(p.zip) + "</p></section>";

    if (!payload) {
      return page(data, "report-title", head +
        (data.generating
          ? '<section class="card center" role="status" aria-live="polite"><p aria-hidden="true">↻</p><p>Generating AI report…</p></section>'
          : emptyState("No report generated yet.")));
    }
    var risks = arr(payload.risks), systems = arr(payload.systems);
    var gated = data.isPro
      ? '<section class="card" aria-label="Risks"><h2>Risks</h2>' + risks.map(function (r) { return riskCard(r, false); }).join("") + "</section>" +
        '<section class="card" aria-label="System breakdown"><h2>System breakdown</h2><ul class="card-grid two">' +
        systems.map(function (s) {
          return '<li class="card"><p class="eyebrow">' + esc(s.name) + "</p><p><strong>" + esc(s.status) +
            '</strong></p><p class="muted">' + esc(s.notes) + "</p></li>";
        }).join("") + "</ul></section>" +
        '<section class="card" aria-label="Recommendations"><h2>Recommendations</h2><ul>' +
        arr(payload.recommendations).map(function (r) { return "<li>⚠ " + esc(r) + "</li>"; }).join("") + "</ul></section>"
      : '<div class="paywall"><h2>Full risk &amp; recommendation report is Pro</h2>' +
        "<p>Unlock the full risk breakdown, system-by-system analysis, and prioritized recommendations.</p>" +
        '<section aria-label="Risks preview"><h3>Risks</h3>' +
        (risks[0] ? riskCard(risks[0], true) : emptyState("No risks identified.")) + "</section>" +
        '<p><a class="button" href="/pricing">Unlock with Pro</a> <a href="/auth">Sign in to unlock</a></p></div>';

    return page(data, "report-title", head + '<div id="report-printable">' +
      '<section class="card" aria-label="Executive summary"><h2>Executive summary</h2><p class="muted">' +
      esc(payload.executive_summary) + "</p></section>" +
      '<section class="card" aria-label="Key findings"><h2>Key findings</h2><ul>' +
      arr(payload.key_findings).map(function (f) { return "<li>✓ " + esc(f) + "</li>"; }).join("") + "</ul></section>" +
      gated +
      '<p class="muted center">Generated by Orivaz AI' +
      (data.report.created_at ? " on " + fmtDate(data.report.created_at) : "") +
      " · AI-generated; verify with a licensed professional.</p></div>");
  }

  /* ================= 14. PrivacyControls (/privacy-controls) ================= */
  var CONSENT_TOGGLES = [
    ["allow_anonymized_data", "Anonymized aggregate data",
     "Lets Orivaz include de-identified facts about this home in aggregate insights and reports. Never linked to your identity."],
    ["allow_partner_outreach", "Vetted partner outreach",
     "Allows vetted service providers to reach out about this home's likely needs. Off by default."],
    ["allow_offer_matching", "Personalized offer matching",
     "Lets us match this home to relevant offers/discounts based on your systems and maintenance history."]
  ];

  function renderPrivacyControls(data) {
    data = data || {};
    var rows = arr(data.rows);
    var body = data.state === "loading" ? loadingState()
      : !rows.length
        ? '<section class="card center"><p class="muted">You don\'t have any properties yet. ' +
          '<a href="/search">Add one →</a></p></section>'
        : rows.map(function (r) {
            return '<section class="card" aria-label="Privacy for ' + esc(r.address_line || "Untitled property") + '">' +
              "<h2>" + esc(r.address_line || "Untitled property") + "</h2>" +
              '<p><a href="' + safeHref(propHref(r.property_id)) + '">View property →</a></p>' +
              CONSENT_TOGGLES.map(function (t) {
                var on = !!r[t[0]];
                var saving = data.savingKey === r.property_id + t[0];
                return '<div class="toggle-row"><div><p id="lbl-' + esc(r.property_id) + "-" + t[0] +
                  '"><strong>' + esc(t[1]) + '</strong></p><p class="muted" id="help-' + esc(r.property_id) + "-" + t[0] +
                  '">' + esc(t[2]) + "</p></div>" +
                  '<button type="button" role="switch" aria-checked="' + on + '" aria-labelledby="lbl-' +
                  esc(r.property_id) + "-" + t[0] + '" aria-describedby="help-' + esc(r.property_id) + "-" + t[0] +
                  '" data-action="toggle-consent" data-property-id="' + esc(r.property_id) +
                  '" data-consent-key="' + t[0] + '" data-next-value="' + (!on) + '"' +
                  (saving ? " disabled" : "") + ">" + (on ? "On" : "Off") + "</button></div>";
              }).join("") + "</section>";
          }).join("");
    return page(data, "privacy-title",
      '<h1 id="privacy-title">🛡 Data &amp; privacy controls</h1>' +
      '<p class="muted">You decide what gets shared per property. Everything is off by default. ' +
      'Anonymized sharing only counts as "on" for a home when every active co-owner has opted in.</p>' + body);
  }

  /* ================= 15. HomeownerOffers (/offers) ================= */
  function renderHomeownerOffers(data) {
    data = data || {};
    /* Pair each active offer with each consenting property in the same zip,
       mirroring the source matching rule. */
    var properties = arr(data.properties), offers = arr(data.offers), responses = arr(data.responses);
    var cards = [];
    offers.forEach(function (o) {
      properties.filter(function (p) { return p.zip === o.zip; }).forEach(function (p) {
        cards.push({ offer: o, property: p,
          response: responses.filter(function (r) {
            return r.offer_id === o.id && r.property_id === p.id;
          })[0] || null });
      });
    });
    var body = data.state === "loading" ? loadingState()
      : !cards.length
        ? '<section class="card center"><p class="muted">No offers yet. Enable offer matching on a property in Privacy controls to start receiving offers.</p></section>'
        : cards.map(function (c) {
            var o = c.offer, pending = data.pendingKey === o.id + c.property.id;
            return '<article class="card"><header class="page-head"><div><h2>' + esc(o.title) + "</h2>" +
              '<p class="muted">' + esc(titleCase(o.category)) +
              (o.system ? " · " + esc(titleCase(o.system)) : "") + " · " + esc(c.property.address_line) + "</p></div>" +
              (o.estimated_value ? badge(o.estimated_value, "value") : "") + "</header>" +
              "<p>" + esc(o.body) + '</p><p class="muted">Expires ' + fmtDate(o.expires_at) + "</p>" +
              (c.response
                ? badge(titleCase(c.response.response), c.response.response === "accepted" ? "active" : "muted")
                : '<div class="button-row"><button type="button" data-action="respond-offer" data-offer-id="' +
                  esc(o.id) + '" data-property-id="' + esc(c.property.id) + '" data-accepted="true"' +
                  (pending ? " disabled" : "") + ">" + esc(o.cta_text) + "</button>" +
                  '<button type="button" class="ghost" data-action="respond-offer" data-offer-id="' + esc(o.id) +
                  '" data-property-id="' + esc(c.property.id) + '" data-accepted="false"' +
                  (pending ? " disabled" : "") + ">Not interested</button></div>") +
              "</article>";
          }).join("");
    return page(data, "offers-title",
      '<h1 id="offers-title">✉ Offers for you</h1>' +
      '<p class="muted">Only shown when you\'ve enabled offer matching on a property. Manage in ' +
      '<a href="/privacy-controls">Privacy controls</a>.</p>' +
      (data.status ? '<p role="status" aria-live="polite">' + esc(data.status) + "</p>" : "") + body);
  }

  /* ---------------- sample data for every page ---------------- */
  function sampleData() {
    var p = SAMPLE_PROPERTY;
    return {
      HomeownerDashboard: { role: "homeowner", claimed: SAMPLE.claimed, contributed: SAMPLE.contributed },
      PropertyView: { property: p, records: SAMPLE_RECORDS, canEdit: true, canShare: true, canVerify: false,
        signedIn: true, generatedAt: "2026-12-16",
        health: { score: 82, label: "Strong" },
        risks: [{ label: "Flood", level: "low" }, { label: "Roof age", level: "medium" }],
        attachments: [{ id: "a1", record_id: "r1", file_name: "roof-invoice.pdf", file_type: "application/pdf", file_url: "#sample-roof-invoice" }] },
      PropertyVault: { propertyId: p.id, documents: [
        { id: "d1", title: "Roof warranty certificate", doc_type: "warranty", source: "contractor_upload", created_at: "2023-05-20" },
        { id: "d2", title: "Closing disclosure", doc_type: "closing", source: "homeowner_upload", created_at: "2020-08-14" },
        { id: "d3", title: "Survey plat", doc_type: "survey", source: "county_records", created_at: "2018-04-12" }] },
      PropertyProjects: { propertyId: p.id,
        projects: [{ id: "pr1", title: "Kitchen remodel", description: "Cabinets, counters, appliances.",
          project_type: "remodel", status: "in_progress", target_completion_date: "2027-03-01", budget_cents: 4200000 }],
        milestones: [
          { id: "m1", project_id: "pr1", title: "Design approved", status: "completed", due_date: "2026-11-01" },
          { id: "m2", project_id: "pr1", title: "Cabinets installed", status: "pending", due_date: "2027-01-15" }] },
      PropertyTimeline: { propertyId: p.id, signedIn: true, events: [
        { id: "e1", occurred_at: "2023-05-17", category: "Roof Replacement", title: "Roof replaced",
          description: "Architectural shingle, full tear-off.", cost_cents: 1480000, contractor_name: "Sample Roofing Co.", verified: true },
        { id: "e2", occurred_at: "2010-06-01", category: "Built", title: "Home built", verified: false },
        { id: "e3", occurred_at: "2024-02-10", category: "Insurance Claim", title: "Water damage claim",
          description: "Supply line leak, kitchen.", cost_cents: 320000, verified: false }] },
      PropertyHomeHistory: { property: p, isPro: false,
        permits: [{ id: "pm1", permit_number: "SAMPLE-2023-114", permit_type: "Roofing",
          description: "Re-roof, architectural shingle", status: "finaled", valuation: 14800,
          issued_date: "2023-05-01", finaled_date: "2023-05-20", applicant_name: "Sample Roofing Co.",
          professional: { professional_name: "Sam Sample", company_name: "Sample Roofing Co.",
            license_status_today: "active", professional_badge_today: "Verified", insurance_status_today: "active" },
          flags: [] }],
        workRows: [{ id: "w1", work_date: "2023-05-17", permit_number: "SAMPLE-2023-114",
          work_performed: "Roof replacement", license_status_at_time: "active", license_status_today: "active",
          license_verified: true, insurance_verified_at_time: true, risk_note: null,
          professional: { professional_name: "Sam Sample", company_name: "Sample Roofing Co." }, flags: [] }] },
      PropertySystems: { propertyId: p.id, address: "123 Sample Oak Lane · Sampletown, TN", now: "2026-12-16", sections: [
        { id: "s1", section: "Roof", install_date: "2023-05-17", contractor_name: "Sample Roofing Co.", warranty_expires: "2033-05-17", lifespan_years: 25, notes: "Architectural shingle." },
        { id: "s2", section: "HVAC", install_date: "2022-09-02", contractor_name: "Sample Comfort LLC", warranty_expires: "2027-01-15", lifespan_years: 15 },
        { id: "s3", section: "Water Heater", install_date: "2019-01-19", contractor_name: "Sample Plumbing", warranty_expires: "2025-01-19", lifespan_years: 10 }] },
      DigitalTwin: { propertyId: p.id, rooms: [
        { id: "rm1", room_name: "Master bedroom", room_type: "bedroom", floor: "1", square_feet: 320, condition: "excellent", notes: "En-suite bath." },
        { id: "rm2", room_name: "Kitchen", room_type: "kitchen", floor: "1", square_feet: 280, condition: "good", notes: "Quartz counters." },
        { id: "rm3", room_name: "Garage", room_type: "garage", floor: "1", square_feet: 440, condition: "fair" }] },
      PropertyBoundary: { property: p,
        boundary: { parcel_number: "SAMPLE-R-04829-117",
          legal_description: "LOT 14, BLK 3, SAMPLE MEADOWS PHASE 2, AS PER PLAT RECORDED IN VOL. 88, PG. 142. (sample)",
          lot_dimensions: "85' x 142'", acreage: 0.28, lot_size_sqft: 12070,
          zoning: "R-1 Single Family Residential", future_land_use: "Low-Density Residential",
          overlay_districts: ["Tree Preservation Overlay"], flood_zone: "Zone X (Minimal Risk)",
          land_value: 78000, improvement_value: 312500, property_classification: "Residential — Single Family" },
        easements: [
          { type: "Utility Easement", width: "10 ft", side: "Rear", doc: "Vol 88 Pg 142", restrictions: "No permanent structures" },
          { type: "Drainage Easement", width: "5 ft", side: "East side", doc: "Vol 88 Pg 142", restrictions: "Must remain unobstructed" },
          { type: "Sidewalk / ROW", width: "15 ft", side: "Front", doc: "Plat dedication", restrictions: "Public right-of-way" }],
        surveys: [
          { type: "Boundary Survey", date: "2018-04-12", surveyor: "Sample Land Surveying LLC", license: "RPLS #0000 (sample)" },
          { type: "Mortgage Survey", date: "2018-04-18", surveyor: "Sample Land Surveying LLC", license: "RPLS #0000 (sample)" }],
        observations: [
          { feature: "Fence (rear)", observation: "Fence appears to sit ~1.2 ft inside the rear utility easement.", severity: "warning" },
          { feature: "Detached shed", observation: "Shed is within the parcel and clear of setbacks.", severity: "ok" },
          { feature: "Driveway", observation: "Driveway aligns with front ROW dedication.", severity: "ok" },
          { feature: "Tree line (south)", observation: "Mature canopy may overhang neighboring parcel by ~3 ft.", severity: "info" }],
        satelliteHistory: [
          { year: "2008", note: "Vacant lot — pre-construction" }, { year: "2010", note: "Home construction completed" },
          { year: "2015", note: "Detached garage added" }, { year: "2019", note: "Pool installed (rear yard)" },
          { year: "2023", note: "Roof replacement — full tear-off" }],
        timeline: [
          { date: "2008-06-01", title: "Plat recorded", source: "Register of Deeds" },
          { date: "2009-11-14", title: "Building permit issued", source: "City Planning" },
          { date: "2010-08-22", title: "Boundary survey recorded", source: "County GIS" },
          { date: "2015-03-09", title: "Rear utility easement updated", source: "Recorded Easement" },
          { date: "2023-05-17", title: "Roofing permit issued", source: "Permits" }],
        confidenceChecks: [
          { label: "Recorded survey", on: true }, { label: "Verified permits", on: true },
          { label: "Licensed contractor docs", on: true }, { label: "Inspector reports", on: false },
          { label: "Government GIS records", on: true }, { label: "Recorded deeds", on: true },
          { label: "Official plat map", on: true }, { label: "Utility verification", on: false },
          { label: "Homeowner documentation", on: true }] },
      HomeEngagement: { property: p, records: SAMPLE_RECORDS },
      MyReports: { reports: [
        { id: "rep1", address_normalized: "123 Sample Oak Lane, Sampletown, TN 37000", created_at: "2026-12-01", status: "complete", score: 84 },
        { id: "rep2", address_raw: "45 Example Creek Drive", created_at: "2026-11-18", status: "complete", score: 71 }] },
      ReportExports: { propertyId: p.id },
      PropertyReport: { property: p, type: "buyer", signedIn: true, isPro: false,
        report: { created_at: "2026-12-16", payload: {
          title: "Sample Buyer Due-Diligence Summary",
          executive_summary: "Sample summary: well-documented roof and HVAC with verified records; a few sections still need documentation.",
          key_findings: ["Roof replaced 2023, verified", "HVAC replaced 2022, verified", "Permit history finaled"],
          risks: [{ name: "Water heater age", severity: "medium", detail: "Sample detail: tank is past typical life; budget for replacement." },
                  { name: "Flood", severity: "low", detail: "Sample detail: Zone X, minimal risk." }],
          systems: [{ name: "Roof", status: "Good", notes: "2023 architectural shingle." },
                    { name: "HVAC", status: "Good", notes: "2022 heat pump." }],
          recommendations: ["Document electrical panel", "Register remaining warranties"] } } },
      PrivacyControls: { rows: [{ property_id: p.id, address_line: p.address_line,
        allow_anonymized_data: false, allow_partner_outreach: false, allow_offer_matching: false }] },
      HomeownerOffers: { properties: [{ id: p.id, address_line: p.address_line, zip: p.zip }],
        offers: [{ id: "off1", title: "Free roof inspection (sample offer)",
          body: "Sample vendor offer shown only because offer matching is enabled.",
          cta_text: "Claim inspection", estimated_value: "$149 value", category: "roofing",
          zip: p.zip, system: "roof", expires_at: "2027-01-31" }],
        responses: [] }
    };
  }

  var VIEWS = {
    HomeownerDashboard: renderHomeownerDashboard,
    PropertyView: renderPropertyView,
    PropertyVault: renderPropertyVault,
    PropertyProjects: renderPropertyProjects,
    PropertyTimeline: renderPropertyTimeline,
    PropertyHomeHistory: renderPropertyHomeHistory,
    PropertySystems: renderPropertySystems,
    DigitalTwin: renderDigitalTwin,
    PropertyBoundary: renderPropertyBoundary,
    HomeEngagement: renderHomeEngagement,
    MyReports: renderMyReports,
    ReportExports: renderReportExports,
    PropertyReport: renderPropertyReport,
    PrivacyControls: renderPrivacyControls,
    HomeownerOffers: renderHomeownerOffers
  };

  return {
    VIEWS: VIEWS,
    PAGE_NAMES: Object.keys(VIEWS),
    sampleData: sampleData,
    SAMPLE: SAMPLE,
    esc: esc, safeHref: safeHref, money: money, moneyCents: moneyCents, fmtDate: fmtDate,
    computeHomeScore: computeHomeScore, warrantyStatus: warrantyStatus,
    TIMELINE_CATEGORIES: TIMELINE_CATEGORIES, EXPORT_REPORTS: EXPORT_REPORTS,
    REPORT_TYPES: REPORT_TYPES, CONSENT_TOGGLES: CONSENT_TOGGLES,
    LAYER_GROUPS: LAYER_GROUPS, BOUNDARY_TABS: BOUNDARY_TABS,
    PROPERTY_TABS: PROPERTY_TABS, INTELLIGENCE_GROUPS: INTELLIGENCE_GROUPS,
    ROOM_TYPES: ROOM_TYPES, ROOM_CONDITIONS: ROOM_CONDITIONS, HOME_SECTIONS: HOME_SECTIONS,
    renderHomeownerDashboard: renderHomeownerDashboard,
    renderPropertyView: renderPropertyView,
    renderPropertyVault: renderPropertyVault,
    renderPropertyProjects: renderPropertyProjects,
    renderPropertyTimeline: renderPropertyTimeline,
    renderPropertyHomeHistory: renderPropertyHomeHistory,
    renderPropertySystems: renderPropertySystems,
    renderDigitalTwin: renderDigitalTwin,
    renderPropertyBoundary: renderPropertyBoundary,
    renderHomeEngagement: renderHomeEngagement,
    renderMyReports: renderMyReports,
    renderReportExports: renderReportExports,
    renderPropertyReport: renderPropertyReport,
    renderPrivacyControls: renderPrivacyControls,
    renderHomeownerOffers: renderHomeownerOffers
  };
});
