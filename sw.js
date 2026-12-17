/* خدمة التطبيق: تخزين الصفحة للفتح السريع، والملفات PDF تُحمَّل دائماً من الإنترنت */
var CACHE='leader-v2';
var SHELL=['./','index.html','manifest.webmanifest','images/crown.png','images/icon-192.png','images/icon-512.png','images/personal-photo.jpg'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(SHELL.map(function(u){return c.add(u).catch(function(){})}))}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==CACHE}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||/\.pdf$/i.test(u.pathname))return;
  e.respondWith(fetch(r).then(function(res){
    if(res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(r,copy)})}
    return res;
  }).catch(function(){return caches.match(r).then(function(m){return m||caches.match('index.html')})}));
});
