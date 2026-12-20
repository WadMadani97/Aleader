/* خدمة التطبيق: يُفتح الموقع فوراً من نسخة محفوظة لمدة 24 ساعة، وبعدها يتحدّث تلقائياً. ملفات PDF تُحمَّل دائماً من الإنترنت. */
var CACHE='leader-v4';
var SHELL=['./','index.html','manifest.webmanifest','images/crown.png','images/icon-192.png','images/icon-512.png','images/personal-photo.jpg','app.js'];
var MAXAGE=24*60*60*1000; /* 24 ساعة */

function stampedPut(cache,req,res){
  var headers=new Headers(res.headers);
  headers.set('sw-cached-at',Date.now().toString());
  return res.clone().arrayBuffer().then(function(body){
    return cache.put(req,new Response(body,{status:res.status,statusText:res.statusText,headers:headers}));
  });
}
function isFresh(res){
  var t=res && res.headers.get('sw-cached-at');
  if(!t)return false;
  return (Date.now()-parseInt(t,10))<MAXAGE;
}

self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(SHELL.map(function(u){
      return fetch(u,{cache:'no-store'}).then(function(res){
        if(res&&res.ok)return stampedPut(c,u,res);
      }).catch(function(){});
    }));
  }).then(function(){return self.skipWaiting()}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(k){
    return Promise.all(k.filter(function(n){return n!==CACHE}).map(function(n){return caches.delete(n)}));
  }).then(function(){return self.clients.claim()}));
});

self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||/\.pdf$/i.test(u.pathname))return;

  e.respondWith(caches.open(CACHE).then(function(cache){
    return cache.match(r).then(function(cached){
      if(cached&&isFresh(cached)){
        /* أقل من 24 ساعة: يفتح فوراً من المحفوظ، ويحدّث النسخة المحفوظة في الخلفية بصمت */
        fetch(r).then(function(res){if(res&&res.ok)stampedPut(cache,r,res)}).catch(function(){});
        return cached;
      }
      /* مرّ أكثر من 24 ساعة (أو لا توجد نسخة محفوظة): يجلب أحدث نسخة من الإنترنت */
      return fetch(r).then(function(res){
        if(res&&res.ok)stampedPut(cache,r,res.clone());
        return res;
      }).catch(function(){
        return cached||cache.match('index.html');
      });
    });
  }));
});
