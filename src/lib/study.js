// 把调度器、单词记录和存盘连接起来。不依赖界面，便于测试。
import { Rating, review, practice, retryTomorrow, recallProbability } from '../scheduler/memory.js';
import { Session } from '../scheduler/session.js';
import { loadMap, planDay } from '../scheduler/planner.js';
import { uid } from './store.js';

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 13)) >>> 0; };

/** 用最近的真实耗时估算每个词要多久，样本不足时用默认值 */
export function averageSeconds(logs) {
  const avg = (isNew, fallback) => {
    const xs = logs.filter((l) => l.kind === 'recall' && l.isNew === isNew);
    const words = xs.filter((l) => l.first).length;
    return words < 20 ? fallback : xs.reduce((s, l) => s + l.ms, 0) / 1000 / words;
  };
  return { newSeconds: avg(true, 45), reviewSeconds: avg(false, 10) };
}

export function makePlan({ cards, book, settings, day, logs = [] }) {
  const pool = (book?.cardIds ?? []).map((id) => cards.get(id)).filter(Boolean);
  if (settings.order === 'random') pool.sort((a, b) => hash(a.id) - hash(b.id));
  return planDay([...cards.values()], day, { ...settings, ...averageSeconds(logs), freshFrom: pool });
}

export function startGroup(words, kind, day) {
  const group = { kind, day, undo: null, summary: {}, engine: new Session(words.map((w) => ({ id: w.id, isNew: kind === 'new' }))).toJSON() };
  return group;
}
export const currentCard = (group) => Session.fromJSON(group.engine).next();

/** 一次作答。返回需要写入的变化，不修改传入的对象 */
export function answerCard({ group, cards, cardId, grade, settings, ms = 0, usedHint = false }) {
  const engine = Session.fromJSON(group.engine);
  const before = cards.get(cardId);
  const { first, status } = engine.answer(cardId, grade);
  const options = { retention: settings.retention };
  const load = loadMap([...cards.values()].filter((c) => c.id !== cardId));
  const predicted = first && before.memory ? recallProbability(group.day - before.lastDay, before.memory) : null;
  let card = (first ? review : practice)(before, grade, group.day, options, load);
  if (status === 'exhausted') card = retryTomorrow(card, group.day);
  const isNew = group.kind === 'new';
  const log = { id: uid(), cardId, day: group.day, at: Date.now(), kind: 'recall', grade, first, isNew, predicted, usedHint, ms: Math.min(ms, 60000) };
  const s = group.summary[cardId] ?? { wrong: 0, firstGrade: grade };
  const next = {
    ...group, engine: engine.toJSON(),
    summary: { ...group.summary, [cardId]: { ...s, wrong: s.wrong + (grade === Rating.Again ? 1 : 0) } },
    undo: { card: before, logId: log.id, group: { ...group, undo: null } },
  };
  return { group: next, cards: [card], addLog: log };
}

/** 撤销上一次评分 */
export const undoAnswer = (group) => group.undo && { group: group.undo.group, cards: [group.undo.card], removeLog: group.undo.logId };

/** 没练会的词安排到第二天。组结束或跨天放弃时调用 */
export function closeGroup(group, cards) {
  return Session.fromJSON(group.engine).unfinished()
    .map(({ id }) => cards.get(id)).filter((c) => c?.lastDay === group.day)
    .map((c) => retryTomorrow(c, group.day));
}

const similarity = (a, b) => {
  const pairs = (s) => new Set(Array.from({ length: Math.max(1, s.length - 1) }, (_, i) => s.slice(i, i + 2)));
  const x = pairs(a), y = pairs(b); let n = 0;
  for (const p of x) if (y.has(p)) n++;
  return (2 * n) / (x.size + y.size);
};
export const shortMeaning = (m) => { const s = m.split('\n').slice(0, 2).join('；'); return s.length > 46 ? `${s.slice(0, 45)}…` : s; };

/** 四个选项：干扰项优先选拼写相近的词 */
export function makeChoices(card, pool, random = Math.random) {
  const answer = shortMeaning(card.meaning), used = new Set([answer]), picks = [];
  const ranked = pool.filter((c) => c.word.toLowerCase() !== card.word.toLowerCase())
    .map((c) => ({ text: shortMeaning(c.meaning), score: similarity(c.word.toLowerCase(), card.word.toLowerCase()) + random() * 0.3 }))
    .sort((a, b) => b.score - a.score);
  for (const { text } of ranked) {
    if (!used.has(text)) { used.add(text); picks.push({ text, right: false }); }
    if (picks.length === 3) break;
  }
  if (picks.length < 3) return null;
  picks.splice(Math.floor(random() * 4), 0, { text: answer, right: true });
  return picks;
}
