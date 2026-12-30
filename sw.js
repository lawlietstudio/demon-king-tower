// 離線快取。VERSION 同 FILES 由 tools/stage.mjs 喺 deploy 時填入，改咗任何檔案版本就會變。
const VERSION = 'dev', FILES = [];
// github.io 係多個網站共用一個網域，所以只可以掂自己前綴嘅快取
const PRE = 'demon-king-tower-', APP = PRE + 'app-' + VERSION, FONTS = PRE + 'fonts';

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(APP);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();          // 遊戲開場已載晒所有嘢，換版本唔會影響打緊嗰場；下次開就係新版
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== APP && k !== FONTS) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(font(r));
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(APP);
    return (await c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })) || fetch(r);
  })());
});
// 字體：用過一次就留低，離線都有
async function font(r) {
  const c = await caches.open(FONTS), hit = await c.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok) await c.put(r, res.clone());
  return res;
}
