// 词典按前两个字母分片，用到哪片才下载哪片。
import { wordKey } from './parse.js';
const cache = new Map();
const load = (name) => {
  if (!cache.has(name)) {
    cache.set(name, fetch(`${import.meta.env.BASE_URL}dict/${name}.json`)
      .then((r) => { if (!r.ok) throw new Error('词典文件读取失败'); return r.json(); })
      .catch((e) => { cache.delete(name); throw e; }));
  }
  return cache.get(name);
};
const shardOf = (key) => { const k = key.replace(/[^a-z]/g, '').slice(0, 2); return k.length === 2 ? k : '_'; };

async function entry(key) {
  const { shards } = await load('index');
  const name = shardOf(key);
  return shards.includes(name) ? (await load(name))[key] : undefined;
}
export async function lookup(word) {
  const key = wordKey(word);
  if (!key) return null;
  const hit = await entry(key) ?? await entry(key.replace(/-/g, ' '));
  return hit ? { phonetic: hit[0], meaning: hit[1] } : null;
}
export const commonMeanings = async () => (await load('index')).common;
