// 웹툰 체크: 인터넷이 될 땐 항상 새 버전, 안 될 땐 저장해 둔 버전으로 열기
const C='webtoon-v10';
const scope=new URL(self.registration.scope);
const norm=u=>{const x=new URL(u);x.search='';x.hash='';if(x.pathname.endsWith('/index.html'))x.pathname=x.pathname.slice(0,-10);return x.href};
self.addEventListener('install',e=>{
  self.skipWaiting();
  const urls=[norm(scope.href),...['manifest.json','icon2-180.png','icon2-192.png','icon2-512.png'].map(p=>new URL(p,scope).href)];
  e.waitUntil(caches.open(C).then(c=>Promise.all(urls.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).catch(()=>{}));
});
self.addEventListener('activate',e=>e.waitUntil(
  // 같은 주소를 쓰는 다른 앱들 저장본은 건드리지 않음
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('webtoon-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin||!u.pathname.startsWith(scope.pathname))return;
  e.respondWith((async()=>{
    const c=await caches.open(C),key=norm(r.url);
    try{
      const res=await Promise.race([fetch(r.url,{cache:'no-cache'}),new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),4000))]);
      if(res&&res.ok&&res.type==='basic')c.put(key,res.clone());
      return res;
    }catch(_){
      return (await c.match(key))||(r.mode==='navigate'?await c.match(norm(scope.href)):null)||Response.error();
    }
  })());
});
