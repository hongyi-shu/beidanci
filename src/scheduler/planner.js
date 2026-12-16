// 每日总量。当天已学数量从单词记录推算，重新打开页面不会重复领取额度。
import { recallProbability } from './memory.js';

export function loadMap(words) {
  const m = new Map();
  for (const w of words) if (w.dueDay != null) m.set(w.dueDay, (m.get(w.dueDay) ?? 0) + 1);
  return m;
}

/** 压力不超过 70% 时学满新词，到 100% 时停学新词，中间线性减少 */
export function newQuota(maxNew, pressure) {
  return Math.round(maxNew * Math.min(1, Math.max(0, (1 - pressure) / 0.3)));
}

/**
 * freshFrom: 新词来源（当前词书），复习则始终包含所有词书。
 * minutes: 当天总时间预算。reviewSeconds / newSeconds: 每个旧词 / 新词当天的总耗时，
 * 含重现；初始值为估计，界面层应换成用户最近的平均值。
 */
export function planDay(words, today, { freshFrom = words, maxNew = 20, maxReviews = 120, minutes = 40, reviewSeconds = 10, newSeconds = 45 } = {}) {
  const doneNew = words.filter((w) => w.firstDay === today).length;
  const doneReviews = words.filter((w) => w.lastDay === today && w.firstDay !== today).length;
  const due = words.filter((w) => w.dueDay != null && w.dueDay <= today && w.lastDay !== today);
  const p = new Map(due.map((w) => [w.id, recallProbability(today - w.lastDay, w.memory)]));
  due.sort((a, b) => p.get(a.id) - p.get(b.id)); // 先复习最可能忘记的
  const reviews = due.slice(0, Math.max(0, maxReviews - doneReviews));

  const load = loadMap(words);
  let week = 0;
  for (let d = 1; d <= 7; d++) week += load.get(today + d) ?? 0;
  const pressure = Math.max(due.length + doneReviews, week / 7) / maxReviews;
  const spareSeconds = minutes * 60 - (doneReviews + reviews.length) * reviewSeconds;
  const quota = Math.min(newQuota(maxNew, pressure), Math.max(0, Math.floor(spareSeconds / newSeconds)));
  return {
    reviews,
    fresh: freshFrom.filter((w) => w.dueDay == null).slice(0, Math.max(0, quota - doneNew)),
    backlog: due.length - reviews.length,
    pressure,
  };
}
