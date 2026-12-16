// 跨天间隔。day 一律为整数“学习日”，由界面层按本地时间换算。
// 只记录“看英文，主动回忆中文”的表现；拼写和四选一不直接写入这里。
import { Rating } from 'ts-fsrs';
import { FSRS6Model, FSRS6_DEFAULT_WEIGHTS } from 'ts-fsrs/models/fsrs-6';

const model = FSRS6Model.create({
  config: { weights: FSRS6_DEFAULT_WEIGHTS, enableShortTerm: true, numRelearningSteps: 1 },
});

export { Rating };
export const DEFAULTS = {
  retention: 0.85,      // 复习时希望还记得的概率；“重点掌握”模式用 0.9
  maxInterval: 180,     // 最长间隔（天）
  lapseNextDay: false,  // 旧词答错、当天重新练会后：false 由模型定下次日期，true 固定为次日
};

/**
 * 把一次作答换算成评分。任何形式的“没想起来”都优先判为 Again。
 * recalled: 看选项和提示之前，是否自己想起了词义
 * correct:  核对答案后是否真的正确
 * effort:   'easy' 毫不费力 | 'normal' | 'hard' 想起来但很吃力
 */
export function gradeAnswer({ recalled, correct, usedHint = false, effort = 'normal' }) {
  if (!recalled || !correct || usedHint) return Rating.Again;
  return { easy: Rating.Easy, normal: Rating.Good, hard: Rating.Hard }[effort];
}

export const recallProbability = (elapsed, memory) => model.forgettingCurve(memory, Math.max(0, elapsed));
export const stepMemory = (memory, rating, elapsedDays) => {
  const { stability, difficulty } = model.step({ memoryState: memory, rating, elapsedDays });
  return { stability, difficulty };
};

/** 在目标日期前后约 10%（不超过 limit 天）内，选任务最少的一天 */
export function balanceDay(today, interval, loadByDay, limit = Infinity) {
  let best = today + interval;
  if (interval < 4 || !loadByDay) return best;
  const spread = Math.max(1, Math.round(interval * 0.1));
  const load = (d) => loadByDay.get(d) ?? 0;
  for (let d = 1; d <= spread; d++) {
    for (const i of [interval - d, interval + d]) {
      if (i <= limit && load(today + i) < load(best)) best = today + i;
    }
  }
  return best;
}

// dueDay 是唯一的到期日；firstDay / lastDay 用来推算当天已用额度
export const newWord = (id) => ({
  id, memory: null, firstDay: null, lastDay: null, dueDay: null, retryTomorrow: false, recent: [], lapses: 0,
});

function schedule(word, today, o, loadByDay) {
  const interval = word.retryTomorrow ? 1 : Math.min(o.maxInterval, model.nextInterval(word.memory, o.retention));
  return { ...word, dueDay: balanceDay(today, interval, loadByDay, o.maxInterval) };
}

/** 当天第一次作答 */
export function review(word, grade, today, options = {}, loadByDay) {
  const o = { ...DEFAULTS, ...options };
  if (word.lastDay === today) throw new Error('当天已有首次作答，请用 practice()');
  const isNew = !word.memory;
  const failed = grade === Rating.Again;
  return schedule({
    ...word,
    memory: stepMemory(word.memory, grade, isNew ? 0 : today - word.lastDay),
    firstDay: word.firstDay ?? today,
    lastDay: today,
    retryTomorrow: failed && (isNew || o.lapseNextDay),
    recent: isNew ? [] : [...word.recent, !failed].slice(-6),
    lapses: word.lapses + (!isNew && failed ? 1 : 0),
  }, today, o, loadByDay);
}

/** 当天之后的独立回忆：更新记忆；再次失败则第二天必见 */
export function practice(word, grade, today, options = {}, loadByDay) {
  if (word.lastDay !== today) throw new Error('当天还没有首次作答，请用 review()');
  return schedule({
    ...word,
    memory: stepMemory(word.memory, grade, 0),
    retryTomorrow: word.retryTomorrow || grade === Rating.Again,
  }, today, { ...DEFAULTS, ...options }, loadByDay);
}

/** 当天没练完或练到上限仍不会：第二天重来 */
export const retryTomorrow = (word, today) => ({ ...word, retryTomorrow: true, dueDay: today + 1 });

/** 最近 6 次复习里忘了至少 3 次：提示换学法。之后记牢会自动解除 */
export const isDifficult = (word) => word.recent.filter((ok) => !ok).length >= 3;
