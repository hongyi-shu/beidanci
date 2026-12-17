// 所有持久化都经过这里。一次作答涉及的卡片、记录、进度在同一个事务里写入。
import { openDB } from 'idb';
import { newWord } from '../scheduler/memory.js';
import { wordKey } from './parse.js';

const STORES = ['books', 'cards', 'logs', 'meta'];
export const BACKUP_VERSION = 1;
export const DEFAULT_SETTINGS = {
  maxNew: 20, maxReviews: 120, minutes: 40, retention: 0.85, groupSize: 10,
  order: 'book', choices: true, autoSpeak: true, accent: 'en-US', activeBook: null,
  theme: 'british', night: false,
};
let dbPromise;
export const db = () => (dbPromise ??= openDB('beidanci', 1, {
  upgrade(d) {
    d.createObjectStore('books', { keyPath: 'id' });
    d.createObjectStore('cards', { keyPath: 'id' });
    d.createObjectStore('logs', { keyPath: 'id' }).createIndex('day', 'day');
    d.createObjectStore('meta');
  },
}));

let last = 0;
/** 递增且不重复的编号（crypto.randomUUID 在手机局域网 http 下不可用） */
export const uid = () => { last = Math.max(last + 1, Date.now() * 1000 + Math.floor(Math.random() * 1000)); return last.toString(36); };

/** 学习日：凌晨 4 点才算新的一天 */
export const studyDay = (date = new Date()) =>
  Math.floor((date.getTime() - date.getTimezoneOffset() * 60000 - 4 * 3600000) / 86400000);

export async function loadAll() {
  const d = await db();
  const [books, cards, settings, session, lastBackup, favorites] = await Promise.all([
    d.getAll('books'), d.getAll('cards'), d.get('meta', 'settings'), d.get('meta', 'session'), d.get('meta', 'lastBackup'), d.get('meta', 'favorites'),
  ]);
  return { books, cards: new Map(cards.map((c) => [c.id, c])), settings: { ...DEFAULT_SETTINGS, ...settings }, session: session ?? null, lastBackup: lastBackup ?? null, favorites: (favorites ?? []).filter((id) => cards.some((c) => c.id === id)) };
}
export const setMeta = async (key, value) => (await db()).put('meta', value, key);
export const recentLogs = async (fromDay) => (await db()).getAllFromIndex('logs', 'day', IDBKeyRange.lowerBound(fromDay));

/** 原子写入一次作答（或撤销）的全部变化 */
export async function commit({ cards = [], addLog, removeLog, session }) {
  const tx = (await db()).transaction(STORES, 'readwrite');
  for (const c of cards) tx.objectStore('cards').put(c);
  if (addLog) tx.objectStore('logs').put(addLog);
  if (removeLog) tx.objectStore('logs').delete(removeLog);
  if (session !== undefined) tx.objectStore('meta').put(session, 'session');
  await tx.done;
}

const same = (a, b) => a.replace(/\s+/g, '') === b.replace(/\s+/g, '');
/**
 * 导入。entries 的 own 表示释义是用户自己写的。
 * 同一本书里的同一个词：保留学习进度，只更新用户提供的内容。
 * 其他书里的同一个词：释义相同（或用户没写释义）则共用进度，否则视为不同的学习内容。
 */
export async function importEntries({ bookId, bookName, entries }) {
  const tx = (await db()).transaction(['books', 'cards'], 'readwrite');
  const books = tx.objectStore('books'), cards = tx.objectStore('cards');
  const book = bookId ? await books.get(bookId) : { id: uid(), name: bookName, createdAt: Date.now(), cardIds: [] };
  if (!book) throw new Error('词书不存在');
  const byKey = new Map();
  for (const c of await cards.getAll()) byKey.set(wordKey(c.word), [...(byKey.get(wordKey(c.word)) ?? []), c]);
  const inBook = new Set(book.cardIds);
  const result = { book, added: 0, updated: 0, shared: 0 };
  for (const e of entries) {
    const key = wordKey(e.word), known = byKey.get(key) ?? [];
    const mine = known.find((c) => inBook.has(c.id));
    if (mine) {
      if (e.own) mine.meaning = e.meaning;
      if (e.example) mine.example = e.example;
      if (e.phonetic && !mine.phonetic) mine.phonetic = e.phonetic;
      cards.put(mine); result.updated++;
      continue;
    }
    let card = known.find((c) => !e.own || same(c.meaning, e.meaning));
    if (card) result.shared++;
    else {
      card = { ...newWord(uid()), word: e.word, phonetic: e.phonetic, meaning: e.meaning, example: e.example };
      cards.put(card); byKey.set(key, [...known, card]); result.added++;
    }
    book.cardIds.push(card.id); inBook.add(card.id);
  }
  books.put(book);
  await tx.done;
  return result;
}

export const renameBook = async (book, name) => (await db()).put('books', { ...book, name });

/** 删除词书，以及不属于其他词书的单词 */
export async function deleteBook(id) {
  const tx = (await db()).transaction(['books', 'cards'], 'readwrite');
  const all = await tx.objectStore('books').getAll();
  const book = all.find((b) => b.id === id);
  const kept = new Set(all.filter((b) => b.id !== id).flatMap((b) => b.cardIds));
  for (const c of book?.cardIds ?? []) if (!kept.has(c)) tx.objectStore('cards').delete(c);
  tx.objectStore('books').delete(id);
  await tx.done;
}

export async function exportBackup() {
  const tx = (await db()).transaction(STORES);
  const [books, cards, logs, settings, session, favorites] = await Promise.all([
    tx.objectStore('books').getAll(), tx.objectStore('cards').getAll(), tx.objectStore('logs').getAll(),
    tx.objectStore('meta').get('settings'), tx.objectStore('meta').get('session'), tx.objectStore('meta').get('favorites'),
  ]);
  return { app: 'beidanci', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), counts: { books: books.length, cards: cards.length, logs: logs.length }, books, cards, logs, settings: settings ?? null, session: session ?? null, favorites: favorites ?? [] };
}

/** 校验不通过就抛错，不会动现有数据 */
export function checkBackup(data) {
  if (data?.app !== 'beidanci') throw new Error('这不是本软件的备份文件');
  if (!(data.version <= BACKUP_VERSION)) throw new Error('备份来自更新的版本，当前版本无法读取');
  for (const k of ['books', 'cards', 'logs']) {
    if (!Array.isArray(data[k]) || data[k].length !== data.counts?.[k]) throw new Error('备份文件不完整，数量对不上');
  }
  const ids = new Set(data.cards.map((c) => c.id));
  const cardOk = (c) => typeof c.id === 'string' && typeof c.word === 'string' && typeof c.meaning === 'string' && Array.isArray(c.recent)
    && (c.memory === null ? c.dueDay === null : Number.isFinite(c.memory?.stability) && Number.isFinite(c.memory?.difficulty) && Number.isInteger(c.dueDay) && Number.isInteger(c.lastDay));
  if (!data.cards.every(cardOk)) throw new Error('备份里有损坏的单词记录');
  if (!data.books.every((b) => typeof b.id === 'string' && typeof b.name === 'string' && Array.isArray(b.cardIds) && b.cardIds.every((i) => ids.has(i)))) throw new Error('备份里有损坏的词书');
  if (!data.logs.every((l) => typeof l.id === 'string' && Number.isInteger(l.day))) throw new Error('备份里有损坏的学习记录');
  if (data.favorites !== undefined && !Array.isArray(data.favorites)) throw new Error('备份里的收藏已损坏'); // 旧备份没有这一项
  return data.counts;
}
export async function restoreBackup(data) {
  checkBackup(data);
  const tx = (await db()).transaction(STORES, 'readwrite');
  for (const s of STORES) tx.objectStore(s).clear();
  for (const s of ['books', 'cards', 'logs']) for (const x of data[s]) tx.objectStore(s).put(x);
  if (data.settings) tx.objectStore('meta').put(data.settings, 'settings');
  tx.objectStore('meta').put(Date.parse(data.exportedAt) || Date.now(), 'lastBackup');
  if (data.favorites?.length) tx.objectStore('meta').put(data.favorites, 'favorites');
  if (data.session) tx.objectStore('meta').put(data.session, 'session');
  await tx.done;
}
