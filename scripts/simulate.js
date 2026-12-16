// 虚拟学习者模拟，只用于比较策略，不代表真人效果。
// “真实记忆”与调度器的估计分开维护；所有方案共用每日额度；同一种子下词的难度和随机数相同。
import { Rating, newWord, review, practice, stepMemory, recallProbability } from '../src/scheduler/memory.js';
import { remainingAfterFirst } from '../src/scheduler/session.js';
import { planDay, loadMap } from '../src/scheduler/planner.js';

const { Again, Hard, Good } = Rating;
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const FIXED = [1, 2, 4, 7, 15, 30, 60, 120, 240];
const SEEDS = 30, TOTAL = 1200, DAYS = 180;

function simulate({ world, fixed = false, guess = 0, skip = [0, 0], plan: planOptions = {}, ...options }, seed) {
  const r = rng(seed);
  const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const words = Array.from({ length: TOTAL }, (_, i) => newWord(i));
  const truth = words.map(() => ({ u: Math.exp(0.4 * normal()), memory: null, h: 0, last: 0, step: 0, draw: rng(Math.floor(r() * 2 ** 32)) }));
  // A: 与 FSRS 同形；B: 同形但忘得快一倍；C: 独立的指数遗忘模型
  const recall = (t, day) => {
    const e = day - t.last;
    if (world === 'C') return 2 ** (-e / t.h);
    return recallProbability(e, { ...t.memory, stability: t.memory.stability * t.u * (world === 'B' ? 0.5 : 1) });
  };
  let reviews = 0, hits = 0, answers = 0, peak = 0, finished = null, seen = 0, maxWait = 0;
  for (let day = 1; day <= DAYS; day++) {
    if (day >= skip[0] && day < skip[1]) continue;
    const plan = planDay(words, day, planOptions);
    const load = loadMap(words);
    peak = Math.max(peak, plan.reviews.length);
    for (const w of [...plan.reviews, ...plan.fresh]) {
      const t = truth[w.id], isNew = !w.memory, x = t.draw(), y = t.draw();
      let grade;
      if (isNew) {
        seen++;
        grade = x < 0.7 ? Again : x < 0.9 ? Hard : Good;
        t.h = { [Again]: 2, [Hard]: 4, [Good]: 8 }[grade] * t.u;
      } else {
        const ok = x < recall(t, day), e = day - t.last;
        reviews++; hits += ok; maxWait = Math.max(maxWait, day - w.dueDay);
        grade = !ok ? Again : y < 0.15 ? Hard : Good;
        t.h = ok ? t.h * (1 + 2.5 * Math.min(1.5, e / t.h) * t.h ** -0.1) : Math.max(1, t.h * 0.35);
      }
      t.memory = stepMemory(t.memory, grade, isNew ? 0 : day - t.last);
      t.last = day; answers++;
      // guess: 不会的新词有一定概率靠四选一蒙对，被误记为“认识”
      const recorded = isNew && grade === Again && y < guess ? Good : grade;
      let next = review(w, recorded, day, options, load);
      for (let left = remainingAfterFirst(isNew, recorded), n = 1; left > 0 && n < 8; n++) {
        const g = t.draw() < 0.9 ? Good : Again;
        left = g === Good ? left - 1 : Math.min(2, left + 1);
        t.memory = stepMemory(t.memory, g, 0);
        next = practice(next, g, day, options, load); answers++;
      }
      if (fixed) {
        t.step = isNew || grade === Again ? 0 : Math.min(t.step + 1, FIXED.length - 1);
        next = { ...next, dueDay: day + FIXED[t.step] };
      }
      load.set(next.dueDay, (load.get(next.dueDay) ?? 0) + 1);
      words[w.id] = next;
    }
    if (seen === TOTAL && finished === null) finished = day;
  }
  const known = (d) => words.reduce((s, w) => s + (w.memory ? recall(truth[w.id], d) : 0), 0);
  return { seen, finished, reviews, answers, peak, hit: (100 * hits) / reviews, end: known(DAYS + 1), later: known(DAYS + 30), maxWait };
}

function compare(title, rows) {
  console.log(`\n${title}`);
  const sets = rows.map(([, o]) => Array.from({ length: SEEDS }, (_, i) => simulate(o, i + 1)));
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  console.table(rows.map(([name], i) => {
    const m = (k) => Math.round(mean(sets[i].map((r) => r[k])));
    const diff = sets[i].map((r, j) => r.later - sets[0][j].later), d = mean(diff);
    const ci = (2.045 * Math.sqrt(diff.reduce((s, x) => s + (x - d) ** 2, 0) / (SEEDS - 1))) / Math.sqrt(SEEDS);
    const done = sets[i].every((r) => r.finished);
    return { 方案: name, 学过: m('seen'), 学完天数: done ? m('finished') : '未完成', 旧词复习: m('reviews'), 总作答: m('answers'), 峰值: m('peak'), '答对%': m('hit'), 期末: m('end'), 停30天: m('later'), 与首行差: i ? `${d.toFixed(1)} ±${ci.toFixed(1)}` : '', 最久拖延: m('maxWait') };
  }));
}

const names = { A: '标准学习者', B: '忘得快的学习者', C: '独立遗忘模型' };
for (const world of ['A', 'B', 'C']) {
  compare(`${names[world]}：1200 词，180 天`, [
    ['固定间隔', { world, fixed: true }],
    ['85% 答错次日必见', { world, lapseNextDay: true }],
    ['85% 答错由模型定', { world, lapseNextDay: false }],
    ['90% 答错次日必见', { world, retention: 0.9, lapseNextDay: true }],
    ['90% 答错由模型定', { world, retention: 0.9, lapseNextDay: false }],
    ['85% 次日必见，四选一蒙对 25%', { world, lapseNextDay: true, guess: 0.25 }],
  ]);
}
for (const world of ['A', 'C']) {
  compare(`${names[world]}：第 31-44 天中断，每天最多 80 复习`, [['85%', { world, skip: [31, 45], plan: { maxReviews: 80 } }]]);
}
