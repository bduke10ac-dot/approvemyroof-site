/* Orivaz Builder UI — hash-routed, localStorage only, sample data.
   No network, no sends, no payments. Publish = local gate + sample QR. */
(function () {
  "use strict";
  var B = window.OrivazBuilder, QR = window.OrivazQr;
  var KEY = "orivaz-builder-wave-d-v1";
  var main = document.getElementById("main");
  var state, flash = "";

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { state = JSON.parse(raw); return; } } catch (e) {}
    state = B.seedState(); save();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function chip(status) { return '<span class="chip">' + esc(B.STATUS_LABELS[status] || status) + "</span>"; }
  function sampleChip() { return ' <span class="chip sample">SAMPLE</span>'; }
  function completenessHtml(home) {
    var c = B.completeness(home);
    return '<div class="progress" role="img" aria-label="Capture completeness ' + c.percent + ' percent"><i style="width:' + c.percent + '%"></i></div>' +
      '<p class="small muted">' + c.percent + "% complete (" + c.filled + "/" + c.total + " required)" +
      (c.missing.length ? " · Missing: " + esc(c.missing.join("; ")) : " · Ready to publish") + "</p>";
  }
  function lotOptions(selected) {
    return '<option value="">No lot yet</option>' + state.lots.map(function (l) {
      var com = B.findCommunity(state, l.communityId);
      return '<option value="' + esc(l.id) + '"' + (l.id === selected ? " selected" : "") + ">Lot " +
        esc(l.lotNumber) + " — " + esc(l.addressLabel) + " (" + esc(com ? com.name : "") + ")</option>";
    }).join("");
  }
  function statusActions(home) {
    return (B.TRANSITIONS[home.status] || []).map(function (to) {
      var label = to === "published" ? "Publish + QR packet" :
        to === "sent" ? "Mark sent to buyer (local)" : "Move to " + B.STATUS_LABELS[to];
      return '<button type="button" class="btn ' + (to === "archived" ? "danger" : "ghost") +
        '" data-action="transition" data-home="' + esc(home.id) + '" data-to="' + esc(to) + '">' + esc(label) + "</button>";
    }).join(" ");
  }

  /* ---------- Views ---------- */
  function viewDashboard() {
    var st = B.dashboardStats(state);
    var cards = [["Templates", st.templates], ["Communities", st.communities], ["Lots", st.lots],
      ["Homes", st.homes], ["Published (sample QR)", st.published], ["Founding applications (local)", st.applications]]
      .map(function (c) { return '<div class="card"><div class="big">' + c[1] + '</div><div class="muted">' + esc(c[0]) + "</div></div>"; }).join("");
    var byStatus = B.STATUSES.map(function (s) {
      return "<tr><td>" + esc(B.STATUS_LABELS[s]) + "</td><td>" + st.byStatus[s] + "</td></tr>"; }).join("");
    return '<section class="hero"><h1>Builder dashboard' + sampleChip() + "</h1>" +
      "<p>" + esc(state.builder.name) + " — set up a plan template once (Willow, Oak), clone it per lot in minutes, " +
      "capture selections, finishes, serials, trades, utilities/HOA and manuals (A–G), then Publish a QR welcome packet at closing.</p>" +
      '<p class="actions"><a class="btn light" href="#/templates">+ New home from template</a> ' +
      '<a class="btn ghost" href="#/founding">Founding Builder application</a></p></section>' +
      (flash ? '<p class="notice" role="status">' + esc(flash) + "</p>" : "") +
      '<div class="grid">' + cards + "</div>" +
      '<div class="card"><h2>Homes by status</h2><div class="tablewrap"><table><caption>Sample pipeline</caption>' +
      "<thead><tr><th>Status</th><th>Homes</th></tr></thead><tbody>" + byStatus + "</tbody></table></div></div>" +
      "<h2>Homes</h2>" + state.homes.map(homeCard).join("");
  }
  function homeCard(home) {
    var lot = B.findLot(state, home.lotId), com = B.findCommunity(state, home.communityId);
    return '<article class="card"><h3><a href="#/home/' + esc(home.id) + '">' + esc(home.addressLabel) + "</a>" + sampleChip() + "</h3>" +
      "<p>" + chip(home.status) + ' <span class="chip">' + esc(home.templateName) + " template v" + home.templateVersion + "</span>" +
      (lot ? ' <span class="chip">Lot ' + esc(lot.lotNumber) + "</span>" : "") +
      (com ? ' <span class="chip">' + esc(com.name) + "</span>" : "") + "</p>" +
      completenessHtml(home) +
      '<p class="actions"><a class="btn" href="#/home/' + esc(home.id) + '">Open A–G capture</a>' +
      (home.qrPayload ? '<a class="btn ghost" href="#/packet/' + esc(home.id) + '">Welcome packet + QR</a>' : "") +
      "</p></article>";
  }

  function viewTemplates() {
    return "<h1>Plan templates &amp; clones" + sampleChip() + "</h1>" +
      "<p>The golden feature: build the Willow or Oak template once — appliances, roof, HVAC, paint, flooring, " +
      "cabinets, warranties, manuals, trade contacts — then clone per home and edit only what is unique " +
      "(address/lot, closing date, serials, colors). Serials never carry over.</p>" +
      (flash ? '<p class="notice" role="status">' + esc(flash) + "</p>" : "") +
      state.templates.map(function (t) {
        var d = t.defaults;
        return '<article class="card"><h2>' + esc(t.name) + " plan · v" + t.version + sampleChip() + "</h2>" +
          "<p>" + esc(d.A.sqft) + " sq ft · " + esc(d.A.beds) + " bed · " + esc(d.A.baths) + " bath · " +
          esc(d.A.elevation) + " · Roof: " + esc(d.B.roofColor) + " · Cabinets: " + esc(d.C.cabinets) + "</p>" +
          '<p class="muted small">Defaults: ' + d.D.length + " products/systems, " + d.E.length +
          " trade contacts, " + d.G.length + " manuals/documents, full exterior/interior selections, utilities/HOA.</p>" +
          '<form data-form="clone" data-template="' + esc(t.id) + '"><div class="formgrid">' +
          '<div class="field"><label for="lot-' + esc(t.id) + '">Lot</label><select id="lot-' + esc(t.id) + '" name="lotId">' + lotOptions("") + "</select></div>" +
          '<div class="field"><label for="close-' + esc(t.id) + '">Closing date</label><input id="close-' + esc(t.id) + '" name="closingDate" type="date"></div>' +
          '<div class="field"><label for="addr-' + esc(t.id) + '">Address label if no lot (sample)</label><input id="addr-' + esc(t.id) + '" name="addressLabel" placeholder="e.g. 104 Sample Creek Lane (SAMPLE)"></div>' +
          '</div><p class="actions"><button class="btn" type="submit">+ New ' + esc(t.name) + " home (clone)</button>" +
          '<button class="btn ghost" type="button" data-action="duplicate-template" data-template="' + esc(t.id) + '">Duplicate template</button></p></form></article>';
      }).join("");
  }

  function neighborRows(lot) {
    var labels = { left: "Left", right: "Right", rear: "Rear", acrossStreet: "Across street" };
    return B.NEIGHBOR_SIDES.map(function (side) {
      var n = lot.neighbors[side];
      return "<tr><td>" + labels[side] + "</td><td>" + esc(n.lotRef || "—") + "</td><td>" +
        esc(n.status.replace(/-/g, " ")) + "</td><td>" + esc(n.notes || "") + "</td></tr>";
    }).join("");
  }
  function viewCommunities() {
    var neighborInputs = B.NEIGHBOR_SIDES.map(function (side) {
      return '<div class="field"><label for="nb-' + side + '">Neighbor ' + side + ' (lot ref)</label>' +
        '<input id="nb-' + side + '" name="nb_' + side + '_ref" placeholder="Lot 16 (sample)"></div>' +
        '<div class="field"><label for="nbs-' + side + '">Neighbor ' + side + ' status</label><select id="nbs-' + side + '" name="nb_' + side + '_status">' +
        B.NEIGHBOR_STATUSES.map(function (s) { return '<option value="' + s + '">' + s.replace(/-/g, " ") + "</option>"; }).join("") + "</select></div>";
    }).join("");
    return "<h1>Communities, lots &amp; neighboring plots" + sampleChip() + "</h1>" +
      (flash ? '<p class="notice" role="status">' + esc(flash) + "</p>" : "") +
      state.communities.map(function (com) {
        var lots = state.lots.filter(function (l) { return l.communityId === com.id; });
        return '<section class="card"><h2>' + esc(com.name) + sampleChip() + "</h2>" +
          "<p>" + esc(com.city) + " · " + esc(com.phase) + " · HOA: " + esc(com.hoaName) + " (" + esc(com.hoaContact) + ")</p>" +
          '<p class="muted">Amenities: ' + esc(com.amenities) + " · Trash: " + esc(com.trashDay) + " · Mailbox: " + esc(com.mailbox) +
          "<br>" + esc(com.schoolsNote) + "<br>" + esc(com.notes) + "</p>" +
          lots.map(function (lot) {
            return '<article class="card"><h3>Lot ' + esc(lot.lotNumber) + " — " + esc(lot.addressLabel) + "</h3>" +
              '<p class="small">Parcel ref: ' + esc(lot.parcelRef) + " · " + esc(lot.dimensions) + " · " + esc(lot.sqft) +
              " sq ft · " + esc(lot.acreage) + " ac · Zoning " + esc(lot.zoning) + " · Flood " + esc(lot.floodZone) + "</p>" +
              '<p class="small muted">Setbacks: ' + esc(lot.setbacks) + "<br>Easements: " + esc(lot.easements) +
              "<br>Drainage: " + esc(lot.drainage) + "<br>Buildable: " + esc(lot.buildable) + "</p>" +
              '<div class="tablewrap"><table><caption>Neighboring plots for Lot ' + esc(lot.lotNumber) + "</caption>" +
              "<thead><tr><th>Side</th><th>Adjacent lot</th><th>Status</th><th>Notes</th></tr></thead><tbody>" +
              neighborRows(lot) + "</tbody></table></div></article>";
          }).join("") + "</section>";
      }).join("") +
      '<section class="card"><h2>Add community (sample)</h2><form data-form="add-community"><div class="formgrid">' +
      field("name", "Community name", "text", true) + field("city", "City, state") + field("phase", "Phase") +
      field("hoaName", "HOA name") + field("hoaContact", "HOA contact") + field("amenities", "Amenities") +
      field("trashDay", "Trash day") + field("mailbox", "Mailbox") +
      '</div><p class="actions"><button class="btn" type="submit">Add community</button></p></form></section>' +
      '<section class="card"><h2>Add lot + neighboring plots (sample)</h2><form data-form="add-lot"><div class="formgrid">' +
      '<div class="field"><label for="lot-community">Community</label><select id="lot-community" name="communityId" required>' +
      state.communities.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + "</option>"; }).join("") + "</select></div>" +
      field("lotNumber", "Lot number", "text", true) + field("addressLabel", "Address label (SAMPLE)") +
      field("parcelRef", "Parcel ref (sample)") + field("dimensions", "Dimensions") + field("sqft", "Lot sq ft", "number") +
      field("setbacks", "Setbacks") + field("easements", "Easements") + field("drainage", "Drainage") +
      field("floodZone", "Flood zone (verify)") + field("zoning", "Zoning") + field("buildable", "Buildable area") +
      neighborInputs +
      '</div><p class="actions"><button class="btn" type="submit">Add lot</button></p></form></section>';
  }
  function field(name, label, type, required, value) {
    return '<div class="field"><label for="f-' + esc(name) + '">' + esc(label) + (required ? " *" : "") +
      '</label><input id="f-' + esc(name) + '" name="' + esc(name) + '" type="' + (type || "text") + '"' +
      (required ? " required" : "") + ' value="' + esc(value || "") + '"></div>';
  }

  function viewHomes(filter) {
    var homes = filter ? state.homes.filter(function (h) { return h.status === filter; }) : state.homes;
    return "<h1>Homes" + sampleChip() + "</h1>" +
      '<p class="actions" role="group" aria-label="Filter by status"><a class="btn ' + (!filter ? "" : "ghost") + '" href="#/homes">All</a>' +
      B.STATUSES.map(function (s) {
        return '<a class="btn ' + (filter === s ? "" : "ghost") + '" href="#/homes/' + s + '">' + esc(B.STATUS_LABELS[s]) + "</a>";
      }).join("") + "</p>" +
      (homes.length ? homes.map(homeCard).join("") : '<p class="notice">No homes with this status yet. Clone one from a template.</p>');
  }

  /* ---------- A-G home editor ---------- */
  function sectionFields(home, sec) {
    return '<div class="formgrid">' + sec.fields.map(function (f) {
      var id = "sec-" + sec.key + "-" + f[0];
      return '<div class="field"><label for="' + id + '">' + esc(f[1]) + (f[3] ? " *" : "") + "</label>" +
        '<input id="' + id + '" name="' + sec.key + "." + f[0] + '" type="' + f[2] + '" value="' +
        esc(home.sections[sec.key][f[0]]) + '"></div>';
    }).join("") + "</div>";
  }
  function listTable(home, key, cols, readonly) {
    var items = home.sections[key];
    if (!items.length) return '<p class="muted">None yet — add below.</p>';
    return '<div class="tablewrap"><table><thead><tr>' + cols.map(function (c) { return "<th>" + esc(c[1]) + "</th>"; }).join("") +
      (readonly?"":"<th></th>")+"</tr></thead><tbody>" + items.map(function (item, i) {
        return "<tr>" + cols.map(function (c) { return "<td>" + esc(item[c[0]]) + "</td>"; }).join("") +
          (readonly ? "" : '<td><button type="button" class="btn danger small-btn" data-action="delete-row" data-home="' + esc(home.id) +
          '" data-section="' + key + '" data-index="' + i + '" aria-label="Remove row ' + (i + 1) + '">Remove</button></td>') + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function selectField(name, label, options) {
    return '<div class="field"><label for="f-' + esc(name) + '">' + esc(label) + '</label><select id="f-' + esc(name) +
      '" name="' + esc(name) + '">' + options.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + "</option>"; }).join("") + "</select></div>";
  }
  function viewHome(id) {
    var home = B.findHome(state, id);
    if (!home) return '<h1>Home not found</h1><p><a href="#/homes">Back to homes</a></p>';
    var lot = B.findLot(state, home.lotId), com = B.findCommunity(state, home.communityId);
    var html = "<h1>" + esc(home.addressLabel) + sampleChip() + "</h1>" +
      "<p>" + chip(home.status) + ' <span class="chip">' + esc(home.templateName) + " template v" + home.templateVersion + "</span>" +
      (com ? ' <span class="chip">' + esc(com.name) + "</span>" : "") +
      (lot ? ' <span class="chip">Lot ' + esc(lot.lotNumber) + " · " + esc(lot.parcelRef) + "</span>" : "") + "</p>" +
      (flash ? '<p class="notice" role="status">' + esc(flash) + "</p>" : "") +
      completenessHtml(home) +
      '<div class="actions noprint">' + statusActions(home) +
      (home.qrPayload ? '<a class="btn" href="#/packet/' + esc(home.id) + '">Welcome packet + QR</a>' : "") + "</div>" +
      '<p class="small muted">Publish is a local gate only: it checks required A–G capture and mints a SAMPLE QR ' +
      "(example.invalid). Nothing is emailed or made public.</p>";
    if (lot) {
      html += '<section class="card"><h2>Lot &amp; neighboring plots</h2><p class="small">' + esc(lot.dimensions) +
        " · Setbacks: " + esc(lot.setbacks) + " · Easements: " + esc(lot.easements) + " · Drainage: " + esc(lot.drainage) + "</p>" +
        '<div class="tablewrap"><table><caption>Neighboring plots</caption><thead><tr><th>Side</th><th>Adjacent lot</th><th>Status</th><th>Notes</th></tr></thead><tbody>' +
        neighborRows(lot) + "</tbody></table></div></section>";
    }
    B.SECTIONS.forEach(function (sec) {
      html += '<section class="card"><h2>' + esc(sec.title) + '</h2><p class="small muted">Source: ' +
        esc(home.provenance[sec.key] || "") + "</p>";
      if (sec.fields) {
        html += '<form data-form="save-section" data-home="' + esc(home.id) + '" data-section="' + sec.key + '">' +
          sectionFields(home, sec) + '<p class="actions"><button class="btn" type="submit">Save section ' + sec.key + "</button></p></form>";
      } else if (sec.key === "D") {
        html += listTable(home, "D", [["category", "Category"], ["brand", "Brand"], ["model", "Model"],
          ["serial", "Serial *"], ["installDate", "Installed"], ["warrantyYears", "Warranty yrs"], ["manualRef", "Manual"]]) +
          '<form data-form="add-product" data-home="' + esc(home.id) + '"><h3>Add product / system</h3><div class="formgrid">' +
          selectField("category", "Category", B.PRODUCT_CATEGORIES) + field("brand", "Brand *") + field("model", "Model *") +
          field("serial", "Serial number") + field("installDate", "Install date", "date") +
          field("warrantyYears", "Warranty years", "number") + field("manualRef", "Manual reference") +
          '</div><p class="actions"><button class="btn" type="submit">Add product</button></p></form>';
      } else if (sec.key === "E") {
        html += listTable(home, "E", [["trade", "Trade"], ["company", "Company"], ["contact", "Contact"],
          ["phone", "Phone"], ["email", "Email"], ["warrantyNote", "Warranty note"]]) +
          '<form data-form="add-trade" data-home="' + esc(home.id) + '"><h3>Add trade / warranty contact</h3><div class="formgrid">' +
          selectField("trade", "Trade", B.TRADES) + field("company", "Company *") + field("contact", "Contact") +
          field("phone", "Phone") + field("email", "Email", "email") + field("licenseNote", "License note") +
          field("warrantyNote", "Warranty note") +
          '</div><p class="actions"><button class="btn" type="submit">Add trade contact</button></p></form>';
      } else if (sec.key === "G") {
        html += '<p class="notice">Do not add blueprints — structural plans are a security risk in a homeowner packet. ' +
          "Add manuals, warranties, selection sheets, permits and closing docs instead.</p>" +
          listTable(home, "G", [["category", "Category"], ["name", "Document"], ["ref", "Reference"], ["date", "Date"]]) +
          '<form data-form="add-document" data-home="' + esc(home.id) + '"><h3>Add document / manual</h3><div class="formgrid">' +
          selectField("category", "Category", B.DOC_CATEGORIES) + field("name", "Document name *") +
          field("ref", "Reference / file name") + field("date", "Date", "date") +
          '</div><p class="actions"><button class="btn" type="submit">Add document</button></p></form>';
      }
      html += "</section>";
    });
    html += '<section class="card"><h2>History</h2><ul>' + home.history.map(function (h) {
      return "<li>" + esc(h.at) + " — " + esc(h.note) + "</li>"; }).join("") + "</ul></section>";
    return html;
  }

  /* ---------- Printable welcome packet ---------- */
  function viewPacket(id) {
    var home = B.findHome(state, id);
    if (!home) return '<h1>Home not found</h1><p><a href="#/homes">Back to homes</a></p>';
    if (!home.qrPayload) return "<h1>Not published yet</h1><p>Publish this home first — the gate checks required A–G capture, " +
      'then mints the sample QR.</p><p><a class="btn" href="#/home/' + esc(home.id) + '">Open A–G capture</a></p>' + completenessHtml(home);
    var pkt = B.welcomePacket(state, home);
    var qr = "";
    try { qr = QR.qrSvg(pkt.qrPayload); } catch (e) { qr = '<p class="error">QR could not be generated.</p>'; }
    var html = '<p class="actions noprint"><button type="button" class="btn" data-action="print">Print welcome packet</button>' +
      '<a class="btn ghost" href="#/home/' + esc(home.id) + '">Back to home</a></p>' +
      '<article class="packet"><p class="watermark">SAMPLE — FICTIONAL DATA</p>' +
      '<div class="packet-head"><div><h1>' + esc(pkt.headline) + "</h1><p><strong>" + esc(home.addressLabel) + "</strong><br>" +
      esc(pkt.builder.name) + "<br>" + esc(pkt.builder.contact) + "</p><p>" + esc(pkt.scanLine) + ".</p>" +
      '<p class="small muted">QR destination (sample, does not resolve): ' + esc(pkt.qrPayload) + "</p></div>" +
      '<div class="qr" role="img" aria-label="Sample QR code for this home file">' + qr + "</div></div>";
    pkt.sections.forEach(function (sec) {
      html += "<h2>" + esc(sec.title) + "</h2>";
      if (sec.rows) {
        html += sec.rows.length ? '<div class="tablewrap"><table><tbody>' + sec.rows.map(function (r) {
          return "<tr><th>" + esc(r.label) + "</th><td>" + esc(r.value) + "</td></tr>"; }).join("") + "</tbody></table></div>"
          : '<p class="muted">Nothing captured yet.</p>';
      } else if (sec.key === "D") {
        html += listTable(home, "D", [["category", "Category"], ["brand", "Brand"], ["model", "Model"], ["serial", "Serial"], ["manualRef", "Manual"]], true);
      } else if (sec.key === "E") {
        html += listTable(home, "E", [["trade", "Trade"], ["company", "Company"], ["phone", "Phone"], ["email", "Email"]], true);
      } else {
        html += listTable(home, "G", [["category", "Category"], ["name", "Document"], ["ref", "Reference"]], true);
      }
    });
    if (pkt.lot) {
      html += "<h2>Your lot &amp; neighbors</h2><p>Lot " + esc(pkt.lot.lotNumber) + " · " + esc(pkt.lot.dimensions) +
        " · Easements: " + esc(pkt.lot.easements) + "</p>" +
        '<div class="tablewrap"><table><thead><tr><th>Side</th><th>Adjacent lot</th><th>Status</th><th>Notes</th></tr></thead><tbody>' +
        neighborRows(pkt.lot) + "</tbody></table></div>";
    }
    html += '<h2>First steps</h2><ol><li>Scan the QR (sample) to open your digital home file.</li>' +
      "<li>Check serial numbers against the plates on your HVAC, water heater and appliances.</li>" +
      "<li>Save trade + warranty contacts in your phone.</li>" +
      "<li>Find your water shutoff and electrical panel before you need them (section F).</li></ol>" +
      '<p class="notice">' + esc(pkt.disclaimer) + "</p></article>";
    return html;
  }

  /* ---------- Founding Builder ---------- */
  function viewFounding() {
    var f = B.FOUNDING;
    return '<section class="hero"><h1>' + esc(f.headline) + "</h1><p>" + esc(f.sub) + "</p><p>" + esc(f.trustLine) + "</p></section>" +
      '<p class="notice"><strong>Offer copy is sample.</strong> ' + esc(f.offerNote) + "</p>" +
      '<div class="grid">' +
      '<div class="card"><h3>For Builders</h3><p>Digital handoff for every home: selections, finishes, serials, manuals, warranties and trade contacts — captured once from a plan template, cloned per lot.</p></div>' +
      '<div class="card"><h3>For Homeowners</h3><p>One secure home file from day one: documents, warranties, maintenance reminders, contractor contacts and resale history.</p></div>' +
      '<div class="card"><h3>Founding Benefits</h3><p>Founding badge, lifetime preferred pricing (sample copy), priority feature requests, early access and direct product input.</p></div></div>' +
      (flash ? '<p class="notice" role="status">' + esc(flash) + "</p>" : "") +
      '<section class="card"><h2>Apply for Founding Builder Access</h2>' +
      '<p class="muted">Sample form — submitting saves locally in this browser only. Nothing is sent.</p>' +
      '<form data-form="founding" novalidate><div class="formgrid">' +
      field("company", "Company", "text", true) + field("contact", "Contact name", "text", true) +
      field("email", "Email", "email", true) + field("phone", "Phone", "tel", true) +
      field("cityState", "City / state", "text", true) + field("homesPerYear", "Homes per year", "number", true) +
      '</div><div class="field"><label for="f-message">Message</label><textarea id="f-message" name="message" rows="3"></textarea></div>' +
      '<div class="field"><label><input type="checkbox" name="agreeFeedback"> I agree to give feedback as a founding builder *</label></div>' +
      '<div class="field"><label><input type="checkbox" name="agreeCaseStudy"> I am open to a case study (optional)</label></div>' +
      '<p class="actions"><button class="btn" type="submit">Save application (local sample)</button></p></form>' +
      (state.applications.length ? "<h3>Saved applications (local only)</h3><ul>" + state.applications.map(function (a) {
        return "<li>" + esc(a.reference) + " — " + esc(a.company) + ", " + esc(a.cityState) + " (" + esc(a.status) + ")</li>";
      }).join("") + "</ul>" : "") + "</section>";
  }

  /* ---------- Routing + events ---------- */
  function render() {
    var hash = location.hash || "#/";
    var parts = hash.replace(/^#\//, "").split("/");
    var html;
    if (parts[0] === "" ) html = viewDashboard();
    else if (parts[0] === "templates") html = viewTemplates();
    else if (parts[0] === "communities") html = viewCommunities();
    else if (parts[0] === "homes") html = viewHomes(parts[1] || "");
    else if (parts[0] === "home") html = viewHome(parts[1]);
    else if (parts[0] === "packet") html = viewPacket(parts[1]);
    else if (parts[0] === "founding") html = viewFounding();
    else html = "<h1>Page not found</h1><p><a href='#/'>Dashboard</a></p>";
    main.innerHTML = html;
    document.querySelectorAll("#mainnav a").forEach(function (a) {
      var route = a.getAttribute("href").replace(/^#\//, "").split("/")[0];
      if (route === parts[0] || (route === "" && parts[0] === "")) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    flash = "";
  }
  function formData(form) {
    var out = {};
    new FormData(form).forEach(function (v, k) { out[k] = v; });
    return out;
  }
  document.addEventListener("submit", function (ev) {
    var form = ev.target.closest("form[data-form]");
    if (!form) return;
    ev.preventDefault();
    var kind = form.getAttribute("data-form"), d = formData(form);
    try {
      if (kind === "clone") {
        var home = B.cloneTemplate(state, form.getAttribute("data-template"),
          { lotId: d.lotId || "", closingDate: d.closingDate || "", addressLabel: d.addressLabel || "" });
        state.homes.push(home); save();
        flash = "Cloned " + home.templateName + " template → " + home.addressLabel + ". Edit only the unique fields (serials, colors, closing).";
        location.hash = "#/home/" + home.id;
      } else if (kind === "add-community") {
        var com = B.addCommunity(state, d); save(); flash = "Community added (sample): " + com.name; render();
      } else if (kind === "add-lot") {
        var neighbors = {};
        B.NEIGHBOR_SIDES.forEach(function (side) {
          neighbors[side] = { lotRef: d["nb_" + side + "_ref"] || "", status: d["nb_" + side + "_status"] || "unknown", notes: "" };
        });
        d.neighbors = neighbors;
        var lot = B.addLot(state, d); save(); flash = "Lot " + lot.lotNumber + " added with neighboring plots (sample)."; render();
      } else if (kind === "save-section") {
        var h1 = B.findHome(state, form.getAttribute("data-home")), sec = form.getAttribute("data-section");
        Object.keys(d).forEach(function (k) {
          var f = k.split(".")[1]; if (f) h1.sections[sec][f] = d[k];
        });
        h1.provenance[sec] = "edited"; save(); flash = "Section " + sec + " saved."; render();
      } else if (kind === "add-product" || kind === "add-trade" || kind === "add-document") {
        var h2 = B.findHome(state, form.getAttribute("data-home"));
        var errors = kind === "add-product" ? B.validateProduct(d) :
          kind === "add-trade" ? B.validateTrade(d) : B.validateDocument(d);
        if (errors.length) { flash = errors.join("; "); render(); return; }
        h2.sections[kind === "add-product" ? "D" : kind === "add-trade" ? "E" : "G"].push(d);
        save(); flash = "Added."; render();
      } else if (kind === "founding") {
        d.agreeFeedback = !!form.querySelector('[name="agreeFeedback"]').checked;
        d.agreeCaseStudy = !!form.querySelector('[name="agreeCaseStudy"]').checked;
        var rec = B.submitApplication(state, d); save();
        flash = "Application saved locally (NOT sent). Sample reference: " + rec.reference; render();
      }
    } catch (e) {
      flash = e.fields ? "Please fix: " + Object.values(e.fields).join("; ") : e.message;
      render();
    }
  });
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-action]");
    var ts = ev.target.closest("[data-textsize]");
    if (ts) {
      var size = ts.getAttribute("data-textsize");
      if (size === "normal") document.documentElement.removeAttribute("data-text");
      else document.documentElement.setAttribute("data-text", size);
      document.querySelectorAll("[data-textsize]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === ts)); });
      return;
    }
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    try {
      if (action === "print") { window.print(); return; }
      if (action === "duplicate-template") {
        var copy = B.duplicateTemplate(state, btn.getAttribute("data-template"));
        save(); flash = "Template duplicated: " + copy.name + " v1 (sample)."; render();
      } else if (action === "transition") {
        var home = B.findHome(state, btn.getAttribute("data-home"));
        B.transition(home, btn.getAttribute("data-to")); save();
        flash = home.addressLabel + " → " + B.STATUS_LABELS[home.status] +
          (home.status === "published" ? ". Sample QR minted — open the welcome packet to print." : "");
        if (home.status === "published") location.hash = "#/packet/" + home.id; else render();
      } else if (action === "delete-row") {
        var h = B.findHome(state, btn.getAttribute("data-home"));
        h.sections[btn.getAttribute("data-section")].splice(Number(btn.getAttribute("data-index")), 1);
        save(); flash = "Row removed."; render();
      }
    } catch (e) { flash = e.message; render(); }
  });
  document.getElementById("reset-sample").addEventListener("click", function () {
    state = B.seedState(); save(); flash = "Sample data reset."; location.hash = "#/"; render();
  });
  window.addEventListener("hashchange", render);
  load(); render();
})();
