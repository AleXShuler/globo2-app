// Sin caché: los documentos siempre se leen en directo.
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){
  if(e.request.mode==='navigate') e.respondWith(fetch(e.request).catch(function(){
    return new Response('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:22px sans-serif;padding:24px">Sin conexión a Internet. Inténtelo de nuevo.</p>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
  }));
});
