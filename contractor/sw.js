/* ApproveMyRoof Contractor app shell service worker.
   Caches ONLY the app shell (this folder). CRM / canvass / estimator /
   lead data live outside this scope and are always fetched live from
   the network — never cached, never stale. */
var CACHE = "amr-contractor-shell-v2";
var SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Only handle this app's own shell files; everything else (CRM pages,
  // API calls, sign-in) goes straight to the network untouched.
  if (url.pathname.indexOf("/contractor/") !== 0) return;
  if (e.request.mode === "navigate") {
    // Network-first so shell updates land immediately; cache is the
    // offline fallback so the app still opens with no signal.
    e.respondWith(
      fetch(e.request).then(function (r) {
        var copy = r.clone();
        caches.open(CACHE).then(function (c) { c.put("index.html", copy); });
        return r;
      }).catch(function () { return caches.match("index.html"); })
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function (hit) { return hit || fetch(e.request); })
  );
});

/* Follow-up alerts (iPhone PWA fires while open; push seam for later).
   Tap opens the house file; Done opens the update-pin flow, never silent. */
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/crm/house/";
  if (e.action === "done") url += (url.indexOf("?") >= 0 ? "&" : "?") + "done=1";
  if (e.action === "snooze") url += (url.indexOf("?") >= 0 ? "&" : "?") + "snooze=1";
  var target = "/contractor/?open=" + encodeURIComponent(url);
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf("/contractor/") >= 0 && "focus" in list[i]) {
          list[i].navigate(target);
          return list[i].focus();
        }
      }
      return clients.openWindow(target);
    })
  );
});
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.title || "⏰ Follow-up due", {
    body: d.body || "Tap to open the house file.",
    tag: d.tag || "follow-up",
    data: { url: d.url || "/crm/house/" },
    actions: [
      { action: "done", title: "✓ Done — update pin" },
      { action: "snooze", title: "Snooze 1h" }
    ]
  }));
});
