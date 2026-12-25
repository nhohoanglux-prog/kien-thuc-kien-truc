/* Arch Nho Phúc: lấy mạng trước (luôn ra bản mới), mất mạng mới dùng bản lưu. Phông chữ Google thì dùng bản lưu trước. */
const KHO='anp-1',KHUNG=['./','index.html','site.css','site.js','nhac.js','du-lieu.js','du-lieu-rieng.js','manifest.webmanifest','icon.png'];
const luu=async(k,r)=>{if(r.status!==200||+r.headers.get('content-length')>30*2**20)return;
  const b=r.redirected?new Response(await r.blob(),{status:200,headers:r.headers}):r;   /* trang bị chuyển hướng không dùng lại để điều hướng được */
  await (await caches.open(KHO)).put(k,b)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.allSettled(KHUNG.map(async f=>luu(f,await fetch(f,{cache:'no-cache'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ds=>Promise.all(ds.filter(k=>k.startsWith('anp-')&&k!==KHO).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);
  if(q.method!=='GET'||q.headers.has('range'))return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.match(q.url).then(c=>c||fetch(q.url,{mode:'cors'}).then(r=>{e.waitUntil(luu(q.url,r.clone()).catch(()=>{}));return r})));return}
  if(u.origin!==location.origin||(u.pathname.includes('/anh/pf/')&&!u.pathname.includes('/anh/pf/nho/')))return;
  e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{if(r.status===200)e.waitUntil(luu(q,r.clone()).catch(()=>{}));return r}).catch(async loi=>{
    const c=await caches.match(q)||(q.mode==='navigate'&&await caches.match(q,{ignoreSearch:true}));if(c)return c;
    if(q.mode==='navigate'){const goc=self.registration.scope;if(new URL('.',u).href!==goc)return Response.redirect(goc);const i=await caches.match('index.html');if(i)return i}
    throw loi}))});
