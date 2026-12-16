// 同一组内的重现。间隔按“中间隔几张卡”计算。
import { Rating } from './memory.js';

const GAPS = [3, 7, 12];
const MAX_SHOWS = 8;

/** 首次作答后，当天还需独立答对几次 */
export function remainingAfterFirst(isNew, grade) {
  if (grade === Rating.Again) return isNew ? 2 : 1;
  return isNew && grade === Rating.Hard ? 1 : 0;
}

export class Session {
  /** items: [{ id, isNew }] */
  constructor(items) {
    this.position = 0;
    this.lastId = null;
    this.items = items.map((x, i) => ({ ...x, at: i, order: i, shows: 0, successes: 0, remaining: null, status: 'pending' }));
  }

  /** 存盘与恢复，用于刷新页面后继续 */
  toJSON() {
    return { position: this.position, lastId: this.lastId, items: this.items };
  }
  static fromJSON(data) {
    return Object.assign(new Session([]), structuredClone(data));
  }

  /** 下一张卡。只剩刚看过的那个词时返回 null，不连续刷同一个词 */
  next() {
    const pool = this.items.filter((x) => x.status === 'pending' && x.id !== this.lastId);
    if (!pool.length) return null;
    // 已到点的重现词优先；其次新卡；都没有时才提前出现
    const ready = pool.filter((x) => x.shows && x.at <= this.position);
    const fresh = pool.filter((x) => !x.shows);
    const from = ready.length ? ready : fresh.length ? fresh : pool;
    const item = from.reduce((a, b) => (b.at < a.at || (b.at === a.at && b.order < a.order) ? b : a));
    return { id: item.id, first: !item.shows };
  }

  /** first 为 true 时调用 memory.review()，否则调用 memory.practice() */
  answer(id, grade) {
    const x = this.items.find((i) => i.id === id);
    if (!x || x.status !== 'pending') throw new Error(`单词不在本组待学中: ${id}`);
    const first = x.shows === 0;
    x.shows++;
    this.position++;
    this.lastId = id;
    if (first) x.remaining = remainingAfterFirst(x.isNew, grade);
    else if (grade === Rating.Again) { x.remaining = Math.min(2, x.remaining + 1); x.successes = 0; }
    else { x.remaining--; x.successes++; }
    if (x.remaining === 0) x.status = 'completed';
    else if (x.shows >= MAX_SHOWS) x.status = 'exhausted';
    x.at = this.position + GAPS[Math.min(x.successes, GAPS.length - 1)];
    return { first, status: x.status };
  }

  /** 已见过但没达标的词。本组结束时对它们调用 memory.retryTomorrow() */
  unfinished() {
    return this.items.filter((x) => x.shows && x.status !== 'completed').map((x) => ({ id: x.id, status: x.status }));
  }
}
