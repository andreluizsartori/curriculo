/* Funciona sem internet e se atualiza sozinho. Só apaga o próprio cache: os outros apps usam o mesmo endereço. */
const NOME='curriculo-',CACHE=NOME+'v2';
const TUDO=['./','index.html','estilo.css','app.js','motor.js','sugestoes.js','importar.js','manifest.webmanifest','icon-192.png','icon-512.png',
 'lib/corpo-400.woff2','lib/corpo-700.woff2','lib/titulo.woff2','lib/jspdf.umd.min.js','lib/jszip.min.js','lib/pdf.min.js','lib/pdf.worker.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(TUDO.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.indexOf(NOME)===0&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const chave=e.request.mode==='navigate'?'./':e.request;
  if(u.pathname.indexOf('/lib/')>=0||/\.png$/.test(u.pathname)){ // arquivos grandes: guardados primeiro
    e.respondWith(caches.match(chave).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const k=n.clone();caches.open(CACHE).then(c=>c.put(chave,k));}return n;})));return;
  }
  // o resto: internet primeiro (até 3 s), guardado se não der
  e.respondWith(caches.open(CACHE).then(c=>c.match(chave).then(g=>{
    const net=fetch(e.request,{cache:'no-cache'}).then(n=>{if(n.ok)c.put(chave,n.clone());return n;});
    if(!g)return net;
    return Promise.race([net.catch(()=>g),new Promise(ok=>setTimeout(()=>ok(g),3000))]);
  })));
});
