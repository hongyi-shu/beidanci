// 「画页」外观的单词插图索引。只有用到这套外观时才下载。
import { useEffect, useState } from 'react';
import { wordKey } from './parse.js';

let index;
const load = () => (index ??= fetch(`${import.meta.env.BASE_URL}plates/index.json`)
  .then((r) => { if (!r.ok) throw new Error('插图索引读取失败'); return r.json(); })
  .then(({ same, other }) => new Map([...same.split(' ').map((w) => [w, w]), ...Object.entries(other)]))
  .catch((e) => { index = undefined; throw e; }));

/** 返回插图地址；没有对应插图或离线取不到时为 null */
export function usePlate(word) {
  const [map, setMap] = useState(null);
  useEffect(() => { let live = true; load().then((m) => live && setMap(m)).catch(() => {}); return () => { live = false; }; }, []);
  const id = map?.get(wordKey(word));
  return id ? `${import.meta.env.BASE_URL}plates/${encodeURIComponent(id)}.webp` : null;
}
