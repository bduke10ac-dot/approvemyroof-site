/* ApproveMyRoof canvass core — pure logic shared by the page and node tests.
   No network, no DOM. Coordinates: pins {lat,lng}; polygons are arrays of
   [lat,lng] pairs in the UI and GeoJSON [lng,lat] in the database. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CanvassCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DISPOSITIONS = [
    { id: "not_home",       label: "Not home",       icon: "🚪", color: "#8a94a6" },
    { id: "talked",         label: "Talked",         icon: "💬", color: "#175cd3" },
    { id: "lead",           label: "Lead",           icon: "⭐", color: "#b54708" },
    { id: "appointment",    label: "Appointment",    icon: "📅", color: "#7a3ff2" },
    { id: "sold",           label: "Sold",           icon: "💰", color: "#1d7a4f" },
    { id: "not_interested", label: "Not interested", icon: "🙅", color: "#5b4a2f" },
    { id: "do_not_knock",   label: "Do not knock",   icon: "⛔", color: "#b42318" }
  ];
  var CONTACT = { talked: 1, lead: 1, appointment: 1, sold: 1 };
  var LEADISH = { lead: 1, appointment: 1, sold: 1 };
  function disposition(id) {
    for (var i = 0; i < DISPOSITIONS.length; i++)
      if (DISPOSITIONS[i].id === id) return DISPOSITIONS[i];
    return DISPOSITIONS[0];
  }
  function canConvert(id) { return id !== "do_not_knock" && id !== "not_interested"; }

  /* ---- geometry (approx, fine at neighborhood scale) ---- */
  // Ray casting. ring: [[lat,lng],...] (open or closed).
  function pointInPolygon(lat, lng, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var yi = ring[i][0], xi = ring[i][1], yj = ring[j][0], xj = ring[j][1];
      if ((yi > lat) !== (yj > lat) &&
          lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function segIntersect(a, b, c, d) {
    function cross(o, p, q) {
      return (p[1] - o[1]) * (q[0] - o[0]) - (p[0] - o[0]) * (q[1] - o[1]);
    }
    var d1 = cross(c, d, a), d2 = cross(c, d, b),
        d3 = cross(a, b, c), d4 = cross(a, b, d);
    return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  }
  // Overlap approx: any vertex of one inside the other, or any edges crossing.
  function polygonsOverlap(r1, r2) {
    var i, j;
    for (i = 0; i < r1.length; i++) if (pointInPolygon(r1[i][0], r1[i][1], r2)) return true;
    for (i = 0; i < r2.length; i++) if (pointInPolygon(r2[i][0], r2[i][1], r1)) return true;
    for (i = 0; i < r1.length; i++)
      for (j = 0; j < r2.length; j++)
        if (segIntersect(r1[i], r1[(i + 1) % r1.length],
                         r2[j], r2[(j + 1) % r2.length])) return true;
    return false;
  }
  // Approx area in acres (equirectangular shoelace).
  function polygonAcres(ring) {
    if (!ring || ring.length < 3) return 0;
    var lat0 = ring[0][0] * Math.PI / 180, R = 6371000, sum = 0;
    for (var i = 0; i < ring.length; i++) {
      var a = ring[i], b = ring[(i + 1) % ring.length];
      sum += (a[1] * Math.PI / 180 * Math.cos(lat0)) * (b[0] * Math.PI / 180) -
             (b[1] * Math.PI / 180 * Math.cos(lat0)) * (a[0] * Math.PI / 180);
    }
    return Math.abs(sum) / 2 * R * R / 4046.86;
  }
  function ringFromGeoJSON(poly) {
    if (!poly || poly.type !== "Polygon" || !poly.coordinates || !poly.coordinates[0])
      return [];
    return poly.coordinates[0].map(function (c) { return [c[1], c[0]]; });
  }
  function geoJSONFromRing(ring) {
    var coords = ring.map(function (p) { return [p[1], p[0]]; });
    if (coords.length) coords.push(coords[0].slice()); // close the ring
    return { type: "Polygon", coordinates: [coords] };
  }
  function coveragePct(knocked, targetDoors) {
    if (!targetDoors || targetDoors <= 0) return null;
    return Math.round(100 * knocked / targetDoors);
  }
  // Which territory (if any) contains this pin — first match wins.
  function territoryForPin(lat, lng, territories) {
    for (var i = 0; i < territories.length; i++) {
      var ring = territories[i].ring || ringFromGeoJSON(territories[i].polygon);
      if (ring.length >= 3 && pointInPolygon(lat, lng, ring)) return territories[i];
    }
    return null;
  }

  /* ---- board aggregation (mirrors crm_canvass_board SQL) ---- */
  function aggregateBoard(pins, members, now) {
    now = now || new Date();
    var today = now.toDateString(), weekAgo = now.getTime() - 7 * 864e5;
    var rows = {};
    members.forEach(function (m) {
      rows[m.user_id] = {
        user_id: m.user_id, email: m.email, member_role: m.role,
        today_knocks: 0, today_contacts: 0, today_leads: 0, today_appts: 0, today_sales: 0,
        week_knocks: 0, week_contacts: 0, week_leads: 0, week_appts: 0, week_sales: 0,
        week_sales_value: 0, total_knocks: 0, total_sales: 0, total_sales_value: 0
      };
    });
    pins.forEach(function (p) {
      var r = rows[p.rep_id]; if (!r) return;
      var t = new Date(p.knocked_at).getTime(), isToday = new Date(p.knocked_at).toDateString() === today;
      var inWeek = t >= weekAgo, val = +p.job_estimate || 0;
      r.total_knocks++;
      if (p.disposition === "sold") { r.total_sales++; r.total_sales_value += val; }
      if (isToday) {
        r.today_knocks++;
        if (CONTACT[p.disposition]) r.today_contacts++;
        if (LEADISH[p.disposition]) r.today_leads++;
        if (p.disposition === "appointment") r.today_appts++;
        if (p.disposition === "sold") r.today_sales++;
      }
      if (inWeek) {
        r.week_knocks++;
        if (CONTACT[p.disposition]) r.week_contacts++;
        if (LEADISH[p.disposition]) r.week_leads++;
        if (p.disposition === "appointment") r.week_appts++;
        if (p.disposition === "sold") { r.week_sales++; r.week_sales_value += val; }
      }
    });
    return Object.keys(rows).map(function (k) {
      var r = rows[k];
      r.contact_rate = r.week_knocks ? Math.round(100 * r.week_contacts / r.week_knocks) : null;
      r.lead_rate = r.week_contacts ? Math.round(100 * r.week_leads / r.week_contacts) : null;
      r.close_rate = r.week_leads ? Math.round(100 * r.week_sales / r.week_leads) : null;
      r.knock_to_sale = r.week_knocks ? Math.round(100 * r.week_sales / r.week_knocks) : null;
      return r;
    }).sort(function (a, b) { return b.week_knocks - a.week_knocks; });
  }
  function territoryStats(territories, pins) {
    return territories.map(function (t) {
      var mine = pins.filter(function (p) { return p.territory_id === t.id; });
      return {
        id: t.id, name: t.name, assigned_to: t.assigned_to,
        target_doors: t.target_doors, color: t.color, knocked: mine.length,
        coverage_pct: coveragePct(mine.length, t.target_doors),
        leads: mine.filter(function (p) { return LEADISH[p.disposition]; }).length,
        sales: mine.filter(function (p) { return p.disposition === "sold"; }).length
      };
    });
  }

  return {
    DISPOSITIONS: DISPOSITIONS, disposition: disposition, canConvert: canConvert,
    pointInPolygon: pointInPolygon, polygonsOverlap: polygonsOverlap,
    polygonAcres: polygonAcres, ringFromGeoJSON: ringFromGeoJSON,
    geoJSONFromRing: geoJSONFromRing, coveragePct: coveragePct,
    territoryForPin: territoryForPin, aggregateBoard: aggregateBoard,
    territoryStats: territoryStats
  };
});
