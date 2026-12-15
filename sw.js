const CACHE='isprm-qa-v1';
const FONT='isprm-qa-fonts';
const CORE=['./','index.html','manifest.json','icon-192.png','icon-512.png','icon-180.png'];
/* the page itself saves the voice files (cache iq-audio-v1) and shows progress, so install only needs the app shell */
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(!r.ok)throw new Error(u);return c.put(u,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==FONT&&!k.startsWith('iq-audio')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(FONT).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{c.put(e.request,r.clone());return r}).catch(()=>new Response('',{status:200,headers:{'Content-Type':'text/css'}})))));return}
  if(u.origin!==self.location.origin)return;
  /* Safari asks for audio in byte ranges: answer from the cache with a 206 so playback works offline */
  const range=e.request.headers.get('range');
  if(range&&u.pathname.includes('/audio/')){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(async r=>{
    if(!r)return fetch(e.request);const buf=await r.arrayBuffer();const n=buf.byteLength;
    const m=/bytes=(\d*)-(\d*)/.exec(range)||[];let a=m[1]?+m[1]:0,b=m[2]?+m[2]:n-1;if(!m[1]&&m[2]){a=n-(+m[2]);b=n-1}b=Math.min(b,n-1);
    return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${a}-${b}/${n}`,'Content-Length':String(b-a+1),'Accept-Ranges':'bytes'}})}));return}
  /* the page itself: newest version when online (saved for later), saved copy when offline */
  if(e.request.mode==='navigate'||u.pathname.endsWith('/index.html')){
    e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(!r.ok)throw r;const cp=r.clone();caches.open(CACHE).then(c=>c.put('index.html',cp));return r}).catch(()=>caches.match('index.html')));return}
  /* cache first: the app keeps working even after the website is deleted */
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||(e.request.mode==='navigate'?caches.match('index.html'):null)||fetch(e.request)));
});
