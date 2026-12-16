// 离线支持。只缓存程序和词典；学习记录在 IndexedDB，不经过这里。
const APP = 'app-__VERSION__';
const DICT = 'dict-1'; // 重新生成词典时把数字加 1
const FILES = ["__FILES__"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // 同一域名下可能有别的网页，只清理自己的旧缓存
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => /^(app|dict)-/.test(k) && k !== APP && k !== DICT).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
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
  e.respondWith(caches.match(request).then((hit) => hit
    ?? fetch(request).then((r) => (url.pathname.includes('/dict/') ? save(DICT, request, r) : r))));
});
