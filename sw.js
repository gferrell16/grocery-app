// Offline cache for Groceries. Serves the app from cache instantly (works with no signal in the store)
// and refreshes the cache in the background. Cross-origin requests (Open Food Facts lookups) are not cached.
var CACHE = "groceries-v3";
var ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./vendor/zxing.min.js"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k.indexOf("groceries-") === 0 && k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(req, { ignoreSearch:true }).then(function(hit){
      var net = fetch(req).then(function(res){ if (res && res.ok) c.put(req, res.clone()); return res; });
      if (hit) { e.waitUntil(net.catch(function(){})); return hit; }
      return net.catch(function(){ return req.mode === "navigate" ? c.match("./index.html") : Response.error(); });
    });
  }));
});
