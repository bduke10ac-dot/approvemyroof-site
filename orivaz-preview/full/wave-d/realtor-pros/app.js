/* Orivaz BUILD 11 UI — sample data only, no network, no sends. */
(function () {
  'use strict';
  var L = window.OrivazRealtorPros, esc = L.escapeHtml;
  var state = {
    tab: 'dashboard',
    listingId: 'L1',
    checked: JSON.parse(JSON.stringify(L.SAMPLE_LISTINGS[0].checked)),
    seller: { verify: 1, docs: 1, warranties: 1 },
    scans: L.SAMPLE_SCANS.slice(),
    channel: 'social',
    proFilter: 'all'
  };
  var app = document.getElementById('app');
  function listing() { return L.SAMPLE_LISTINGS.filter(function (x) { return x.id === state.listingId; })[0]; }
  function listingPicker() {
    return '<label>Sample listing <select id="listingPick">' + L.SAMPLE_LISTINGS.map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === state.listingId ? ' selected' : '') + '>' + esc(x.address) + ' — ' + esc(x.status) + '</option>';
    }).join('') + '</select></label>';
  }
  function bar(p) { return '<div class="bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + p + '%"></i></div>'; }

  function dashboard() {
    var k = L.SAMPLE_KPIS, lvl = L.realtorLevel(k.points), a = L.scanAnalytics(state.scans);
    var cards = [['Active listings', k.active], ['Pending', k.pending], ['Closed', k.closed],
      ['Certified listings', k.certified], ['Sellers invited', k.invitedSellers], ['Report views (sample)', k.reportViews],
      ['QR scans (sample)', a.totalScans], ['Reports generated', k.reportsGenerated], ['Referrals', k.referrals]];
    return '<section class="grid">' + cards.map(function (c) {
      return '<div class="card"><div class="kpi">' + c[1] + '</div><div class="mut">' + c[0] + '</div></div>';
    }).join('') + '</section>' +
    '<section class="card"><h2>⭐ Rewards — ' + esc(lvl.level) + ' level</h2><p><strong>' + k.points + ' sample points</strong>' +
      (lvl.nextAt ? ' · next level at ' + lvl.nextAt + ' points' : ' · top level') +
      '. Points come from registrations, certified listings, completed profiles, verified contractors, documents, views, referrals and closings. Levels: Bronze → Silver → Gold → Platinum → Elite.</p>' +
      '<p class="mut">Contractor uploads also earn the homeowner points: roof installed 500 · HVAC replacement 300 · inspection uploaded 150.</p></section>' +
    '<section class="card"><h2>🏠 Sample listings</h2><table><tr><th>Address (sample)</th><th>Status</th><th>Certification</th><th>Badge</th></tr>' +
      L.SAMPLE_LISTINGS.map(function (x) { var c = L.certificationProgress(x.checked);
        return '<tr><td>' + esc(x.address) + '<br><small>$' + x.price.toLocaleString() + ' sample price · ' + esc(x.agent) + ', ' + esc(x.brokerage) + '</small></td><td>' + esc(x.status) + '</td><td>' + c.percent + '%</td><td><span class="badge">' + esc(c.badge) + '</span></td></tr>';
      }).join('') + '</table></section>' +
    '<section class="card"><h2>🎓 Academy &amp; CRM (sample preview)</h2><ul>' +
      '<li>Certifications: Certified Realtor · Certified Listing Expert · Elite Partner, with digital badges.</li>' +
      '<li>CRM touchpoints: annual checkups, warranty-expiry, maintenance and equity updates — reminders only, nothing auto-sent.</li>' +
      '<li>Buyer reports: interactive record + printable packet from the same documented history.</li></ul></section>';
  }

  function certified() {
    var c = L.certificationProgress(state.checked);
    return '<section class="card"><h2>✅ Certified Listing checklist (sample)</h2><p class="row">' + listingPicker() + '</p>' +
      '<p><span class="badge">' + esc(c.badge) + '</span> <strong>' + c.percent + '%</strong> — ' + c.done + ' of ' + c.total + ' items. Badge needs 85%+ with roof, permits and warranties verified.</p>' + bar(c.percent) +
      L.CERT_ITEMS.map(function (i) {
        return '<label class="check"><input type="checkbox" data-cert="' + i[0] + '"' + (state.checked[i[0]] ? ' checked' : '') + '><span>' + esc(i[1]) + '</span></label>';
      }).join('') +
      (c.missing.length ? '<p class="mut">Still missing: ' + esc(c.missing.join(', ')) + '.</p>' : '<p>🎉 Every item documented.</p>') + '</section>';
  }

  function sign() {
    var x = listing(), a = L.scanAnalytics(state.scans);
    return '<section class="card"><h2>🪧 QR yard sign (sample)</h2><p class="row">' + listingPicker() + '</p>' +
      '<div class="sign"><h3>SCAN FOR VERIFIED<br>HOME HISTORY</h3><p><span class="badge">' + esc(L.certificationProgress(x.checked).badge) + '</span></p>' +
      '<canvas class="qr" id="qrCanvas" width="250" height="250" aria-label="Sample QR placeholder pattern"></canvas>' +
      '<p><strong>' + esc(x.address) + '</strong><br><small>' + esc(x.sampleLink) + ' (fictional link)</small></p></div>' +
      '<p class="mut">⚠️ The pattern above is a labeled placeholder, <strong>not a scannable QR code</strong> — real QR encoding happens at print/backend time. Same sign works on flyers, cards, open-house handouts and email signatures.</p>' +
      '<h3>📈 Scan analytics (sample)</h3><table>' +
      '<tr><td>Total scans</td><td><strong>' + a.totalScans + '</strong></td></tr>' +
      '<tr><td>Unique visitors</td><td><strong>' + a.uniqueVisitors + '</strong></td></tr>' +
      '<tr><td>Returning visitors</td><td><strong>' + a.returningVisitors + '</strong></td></tr>' +
      '<tr><td>Report downloads</td><td><strong>' + a.downloads + '</strong></td></tr>' +
      '<tr><td>Shares</td><td><strong>' + a.shares + '</strong></td></tr></table>' +
      '<p class="row"><button class="act" id="simScan">Simulate a sample scan</button>' +
      '<button class="ghost" id="simDownload">Simulate a sample download</button></p></section>';
  }
  function drawQr() {
    var cv = document.getElementById('qrCanvas'); if (!cv) return;
    var m = L.qrMatrix(listing().sampleLink, 25), ctx = cv.getContext('2d'), cell = 10;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 250, 250); ctx.fillStyle = '#0e2a5c';
    m.forEach(function (row, y) { row.forEach(function (v, x) { if (v) ctx.fillRect(x * cell, y * cell, cell, cell); }); });
  }

  function seller() {
    var w = L.sellerWizardProgress(state.seller);
    return '<section class="card"><h2>🧭 Seller onboarding wizard (sample)</h2>' +
      '<p><strong>' + w.percent + '%</strong> — ' + w.done + ' of ' + w.total + ' steps. Replaces the email paperwork chase.</p>' + bar(w.percent) +
      L.SELLER_STEPS.map(function (s, i) {
        return '<label class="check"><input type="checkbox" data-seller="' + s[0] + '"' + (state.seller[s[0]] ? ' checked' : '') + '><span><strong>Step ' + (i + 1) + ':</strong> ' + esc(s[1]) + '</span></label>';
      }).join('') +
      (w.complete ? '<p>🎉 Seller packet complete — ready for certification review.</p>'
        : '<h3>💡 Next best step</h3><p><strong>' + esc(w.nextStep.label) + '</strong> — ' + esc(w.nextStep.tip) + '</p>' +
          '<p class="mut">Also recommended: ' + esc(w.recommendations.slice(1).map(function (r) { return r.label; }).join(' · ')) + '</p>') + '</section>';
  }

  function marketing() {
    var x = listing();
    var copy = L.marketingCopy({ address: x.address, certified: L.certificationProgress(x.checked).certified,
      highlights: x.highlights, sampleLink: x.sampleLink, agent: x.agent }, state.channel);
    var channels = [['social','Social post'],['email','Email draft'],['flyer','Flyer'],['open-house','Open-house handout'],['yard-sign','Yard-sign rider']];
    return '<section class="card"><h2>📣 Marketing Center (sample)</h2><p class="row">' + listingPicker() +
      '<label>Asset <select id="channelPick">' + channels.map(function (c) {
        return '<option value="' + c[0] + '"' + (c[0] === state.channel ? ' selected' : '') + '>' + c[1] + '</option>';
      }).join('') + '</select></label></p>' +
      '<textarea id="copyBox" readonly>' + esc(copy) + '</textarea>' +
      '<p class="row"><button class="act" id="copyBtn">Copy sample text</button><span class="mut" id="copyMsg">Generated on this device. Nothing is posted or sent.</span></p>' +
      '<p class="mut">Personalization fields in the full center: agent name/photo, brokerage, logo, phone, email, website — sample values only here.</p></section>';
  }

  function proCard(p) {
    var v = L.verificationLevel(p), t = L.contractorTier(p), flags = L.fraudChecks(p);
    return '<article class="card"><h3><span class="dot ' + v.level + '" aria-hidden="true"></span>' + esc(p.name) + ' — ' + esc(p.trade) + ' <span class="badge">SAMPLE</span></h3>' +
      '<p><strong>' + esc(v.label) + '</strong> · Confidence <strong>' + L.confidenceScore(p) + '/100</strong> · Tier <strong>' + esc(t.tier) + '</strong></p>' + bar(L.confidenceScore(p)) +
      '<table>' +
      '<tr><td>Company</td><td>' + esc(p.company) + '</td></tr>' +
      '<tr><td>License</td><td>' + esc(p.licenseNo || '—') + ' · ' + esc(p.licenseType) + ' · status: ' + esc(p.licenseStatus) + '</td></tr>' +
      '<tr><td>Issuer / expiry</td><td>' + esc(p.issuer) + ' · ' + esc(p.licenseExpiry || '—') + '</td></tr>' +
      '<tr><td>Insurance / bond / workers-comp</td><td>' + esc(p.insuranceStatus) + ' / ' + (p.bondVerified ? 'verified' : 'not verified') + ' / ' + (p.workersCompVerified ? 'verified' : 'not verified') + '</td></tr>' +
      '<tr><td>Complaints</td><td>' + p.majorComplaints + ' major · ' + p.minorComplaints + ' minor · ' + p.unresolvedComplaints + ' unresolved (sample)</td></tr>' +
      '<tr><td>Verified projects / satisfaction</td><td>' + p.verifiedProjects + ' · ' + (p.satisfaction ? p.satisfaction + '%' : '—') + '</td></tr>' +
      '<tr><td>Permit history</td><td>' + esc(p.permitHistory.join(', ') || 'None on sample record') + '</td></tr>' +
      '<tr><td>Checked</td><td>' + esc(p.verifiedDate || 'Not checked') + ' · ' + esc(p.sourceLabel) + '</td></tr></table>' +
      '<p><strong>Why this light:</strong> ' + esc(v.reasons.join(' ')) + '</p>' +
      (flags.length ? '<p>🚩 <strong>Fraud-check flags:</strong> ' + esc(flags.join('; ')) + '.</p>' : '<p>✅ No fraud-check flags in sample data.</p>') +
      '<p class="mut">Next tier step: ' + esc(t.next) + '</p></article>';
  }
  function pros() {
    var opts = [['all','All sample pros'],['green','🟢 Green only'],['yellow','🟡 Yellow only'],['red','🔴 Red only'],['gray','⚪ Gray only']];
    var list = state.proFilter === 'all' ? L.SAMPLE_PROS : L.filterPros(L.SAMPLE_PROS, { level: state.proFilter });
    return '<section class="card"><h2>🛡️ Verified Professional Cards (sample)</h2>' +
      '<p><span class="dot green"></span><strong>Green</strong> active, insured, clean · <span class="dot yellow"></span><strong>Yellow</strong> active, gaps to close · ' +
      '<span class="dot red"></span><strong>Red</strong> expired/suspended/uninsured/mismatch/major complaints · <span class="dot gray"></span><strong>Gray</strong> unverifiable.</p>' +
      '<p class="mut">Each card shows license, insurance/bond/workers-comp, complaints, permit history, checked date and source — and attaches to every job record with status at time of work <em>and</em> status today. Contractor tiers: Orivaz Verified → Elite (3+ projects + warranty) → Master (10+ projects, no unresolved complaints, 90%+ satisfaction).</p>' +
      '<label>Filter <select id="proFilter">' + opts.map(function (o) {
        return '<option value="' + o[0] + '"' + (o[0] === state.proFilter ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></label></section>' +
      (list.length ? list.map(proCard).join('') : '<section class="card">No sample pros at this level.</section>');
  }

  var views = { dashboard: dashboard, certified: certified, sign: sign, seller: seller, marketing: marketing, pros: pros };
  function render() {
    app.innerHTML = views[state.tab]();
    document.querySelectorAll('nav.tabs button').forEach(function (b) {
      b.setAttribute('aria-selected', b.dataset.tab === state.tab ? 'true' : 'false');
    });
    drawQr();
    var pick = document.getElementById('listingPick');
    if (pick) pick.addEventListener('change', function () {
      state.listingId = pick.value;
      state.checked = JSON.parse(JSON.stringify(listing().checked));
      render();
    });
    app.querySelectorAll('[data-cert]').forEach(function (cb) {
      cb.addEventListener('change', function () { state.checked[cb.dataset.cert] = cb.checked ? 1 : 0; render(); });
    });
    app.querySelectorAll('[data-seller]').forEach(function (cb) {
      cb.addEventListener('change', function () { state.seller[cb.dataset.seller] = cb.checked ? 1 : 0; render(); });
    });
    var sim = document.getElementById('simScan');
    if (sim) sim.addEventListener('click', function () {
      state.scans.push({ type: 'scan', visitor: 'sample-v' + (1 + Math.floor(Math.random() * 3)) }); render();
    });
    var dl = document.getElementById('simDownload');
    if (dl) dl.addEventListener('click', function () { state.scans.push({ type: 'download', visitor: 'sample-v1' }); render(); });
    var ch = document.getElementById('channelPick');
    if (ch) ch.addEventListener('change', function () { state.channel = ch.value; render(); });
    var cp = document.getElementById('copyBtn');
    if (cp) cp.addEventListener('click', function () {
      var box = document.getElementById('copyBox'); box.select();
      var done = function () { document.getElementById('copyMsg').textContent = 'Copied sample text. Nothing was sent.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(done, done);
      else { document.execCommand('copy'); done(); }
    });
    var pf = document.getElementById('proFilter');
    if (pf) pf.addEventListener('change', function () { state.proFilter = pf.value; render(); });
  }
  document.querySelectorAll('nav.tabs button').forEach(function (b) {
    b.addEventListener('click', function () { state.tab = b.dataset.tab; render(); });
  });
  render();
})();
