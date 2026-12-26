// Deixa o site abrir sem internet. A voz fica guardada à parte, por nativo.js.
const C='site-1',FIXO=/\/(motor\/ort|motor\/espeak|pdfjs\/|fontes\/)/;
const BASE=['./','index.html','estilo.css','app.js','nativo.js','extrair.js','manifest.json','icone-180.png','fontes/literata.woff2','fontes/schibsted.woff2','motor/voz.js','motor/fala.js','motor/fonemas.js','motor/espeak.js','motor/ort.wasm.min.mjs','motor/ort-wasm-simd-threaded.mjs','motor/ort-wasm-simd-threaded.wasm','pdfjs/pdf.min.mjs','pdfjs/pdf.worker.min.mjs'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(BASE.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('site-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||/\.bin$|\/esp\/|\/_t\//.test(u.pathname))return;
  e.respondWith((async()=>{const c=await caches.open(C),g=await c.match(e.request,{ignoreSearch:true});if(g&&FIXO.test(u.pathname))return g;
    try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone()).catch(()=>{});return r}catch(x){if(g)return g;throw x}})())});
