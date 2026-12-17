// 离线支持。只缓存程序、外观素材和词典；学习记录在 IndexedDB，不经过这里。
const APP = 'app-__VERSION__';
const DICT = 'dict-1'; // 重新生成词典时把数字加 1
const PLATES = 'plates-1'; // 单词插图，用到哪张存哪张
const FILES = ["__FILES__"];
const EXTRA = ["__EXTRA__"];

/** 文件名带内容指纹的素材不会变，更新时直接沿用旧缓存，省流量 */
async function keep(cache, file) {
  const request = new Request(file, { cache: 'reload' });
  if (await cache.match(request)) return;
  const old = file.startsWith('assets/') && await caches.match(request);
  if (old) await cache.put(request, old);
  else await cache.add(request);
}
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => Promise.all(FILES.map((f) => keep(c, f)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // 同一域名下可能有别的网页，只清理自己的旧缓存
  const mine = [APP, DICT, PLATES];
  e.waitUntil((async () => {
    const app = await caches.open(APP);
    // 先把还能用的素材搬进新缓存，再删旧的
    for (const f of EXTRA) { const old = await caches.match(f); if (old && f.startsWith('assets/')) await app.put(f, old); }
    for (const k of await caches.keys()) if (/^(app|dict|plates)-/.test(k) && !mine.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});
// 页面空闲后请求补齐其余外观，失败了下次再补
self.addEventListener('message', (e) => {
  if (e.data !== 'warm') return;
  e.waitUntil(caches.open(APP).then(async (c) => { for (const f of EXTRA) await keep(c, f).catch(() => {}); }));
});

const save = async (name, request, response) => {
  if (response.ok) await (await caches.open(name)).put(request, response.clone());
  return response;
};
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    // 优先取最新版；断网或 4 秒没响应就用缓存
    const online = fetch(request).then((r) => { if (!r.ok) throw new Error(r.status); return r; });
    const slow = new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 4000));
    e.respondWith(Promise.race([online, slow]).catch(async () => (await (await caches.open(APP)).match('./')) ?? online));
    return;
  }
  const store = url.pathname.includes('/dict/') ? DICT : /\/plates\/.+\.webp$/.test(url.pathname) ? PLATES : null;
  e.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((r) => (store ? save(store, request, r) : r))));
});
