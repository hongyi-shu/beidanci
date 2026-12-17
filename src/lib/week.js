import { Rating } from '../scheduler/memory.js';

const WEEKDAYS = '日一二三四五六';
/** 学习日编号对应的日历日期（编号本身已按凌晨 4 点换日） */
export const dateOf = (day) => new Date(day * 86400000);
export function dayLabel(day) {
  const d = dateOf(day);
  return { date: `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`, weekday: `星期${WEEKDAYS[d.getUTCDay()]}`, short: `${d.getUTCDate()}日` };
}
/** 当天首次回忆的记录。拼写和当天重现不计入 */
export const firstRecalls = (logs, day) => logs.filter((l) => l.day === day && l.kind === 'recall' && l.first);

/** 今天及前 6 天，每天新学、复习、合计 */
export function weekStats(logs, today) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = today - 6 + i, xs = firstRecalls(logs, day);
    const fresh = xs.filter((l) => l.isNew).length;
    const remembered = xs.filter((l) => !l.isNew && l.grade !== Rating.Again).length;
    return { day, fresh, review: xs.length - fresh, total: xs.length, remembered, ...dayLabel(day), isToday: day === today };
  });
}
