const BUILD='shiguang-06-3',ROOT=self.registration.scope
const files=["./", "game.webmanifest", "click.mp3", "hill.webp", "icon.png", "icon192.png", "night.webp", "rail.webp", "sea.mp3", "win.mp3"]
const url=p=>new URL(p,ROOT).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const responses=await Promise.all(files.map(async path=>{
  let r=await fetch(url(path),{cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error('资源不可用')
  if(path==='./'){if(!(await r.clone().text()).includes('data-release="06-3"'))throw Error('页面校验失败')}
  else if(path==='game.webmanifest'&&(await r.clone().json()).name!=='拾光拼图')throw Error('清单校验失败')
  return r
 }))
 const c=await caches.open(BUILD)
 for(let i=0;i<files.length;i++)await c.put(url(files[i]),responses[i])
 await self.skipWaiting()
})()))
self.addEventListener('message',e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())})
self.addEventListener('activate',e=>e.waitUntil((async()=>{await self.clients.claim();for(let key of await caches.keys())if(key.startsWith('shiguang-')&&key!==BUILD)await caches.delete(key)})()))
self.addEventListener('fetch',e=>{
 let r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==self.location.origin)return
 const path=files.find(p=>url(p)===u.origin+u.pathname)||(u.origin+u.pathname===url('index.html')?'./':null)
 if(path)e.respondWith((async()=>{let c=await caches.open(BUILD);return await c.match(url(path))||fetch(r)})())
})
