import test from 'node:test';
import assert from 'node:assert/strict';
import { Rating, newWord, review, practice, retryTomorrow, gradeAnswer, recallProbability, balanceDay, isDifficult } from '../src/scheduler/memory.js';
import { Session } from '../src/scheduler/session.js';
import { planDay, newQuota } from '../src/scheduler/planner.js';

const { Again, Hard, Good, Easy } = Rating;

test('稳定度定义：经过 S 天后记忆率为 90%', () => {
  assert.ok(Math.abs(recallProbability(10, { stability: 10, difficulty: 5 }) - 0.9) < 1e-6);
});
test('没想起来一律 Again，优先于其他输入', () => {
  assert.equal(gradeAnswer({ recalled: false, correct: true }), Again); // 四选一蒙对
  assert.equal(gradeAnswer({ recalled: true, correct: false, effort: 'easy' }), Again);
  assert.equal(gradeAnswer({ recalled: true, correct: true, usedHint: true, effort: 'easy' }), Again);
  assert.equal(gradeAnswer({ recalled: true, correct: true, effort: 'hard' }), Hard);
  assert.equal(gradeAnswer({ recalled: true, correct: true }), Good);
  assert.equal(gradeAnswer({ recalled: true, correct: true, effort: 'easy' }), Easy);
});
test('到期时预测记忆率接近目标，间隔递增且不超过 180 天', () => {
  let w = review(newWord('a'), Good, 100), last = 0;
  for (let i = 0; i < 6; i++) {
    const gap = w.dueDay - w.lastDay;
    assert.ok(gap <= 180 && (gap > last || gap === 180));
    if (gap < 180) assert.ok(Math.abs(recallProbability(gap, w.memory) - 0.85) < 0.015);
    last = gap;
    w = review(w, Good, w.dueDay);
  }
});
test('当天回忆会更新记忆，首次不认识仍在第二天见', () => {
  const a = review(newWord('a'), Again, 1);
  const b = practice(practice(a, Good, 1), Good, 1);
  assert.ok(b.memory.stability > a.memory.stability);
  assert.equal(b.dueDay, 2);
  assert.throws(() => review(b, Good, 1));
  assert.throws(() => practice(b, Good, 2));
});
test('回归：首次认识但当天又忘，或没练完，第二天必见', () => {
  const w = review(newWord('a'), Good, 1);
  assert.ok(w.dueDay > 2);
  assert.equal(practice(practice(w, Again, 1), Good, 1).dueDay, 2);
  assert.equal(retryTomorrow(w, 1).dueDay, 2);
  const s = new Session([{ id: 1, isNew: true }, { id: 2, isNew: true }]);
  while (s.next()) s.answer(s.next().id, Again);
  assert.deepEqual(s.unfinished().map((x) => x.status), ['exhausted', 'exhausted']);
});
test('回归：负载均衡不突破最长间隔', () => {
  assert.equal(balanceDay(0, 10, new Map([[10, 9], [9, 9], [11, 2]])), 11);
  assert.equal(balanceDay(0, 180, new Map([[180, 9], [179, 9]]), 180) <= 180, true);
  assert.equal(balanceDay(0, 1, new Map([[1, 99]])), 1);
});
test('回归：同一天重新生成计划不会重复领取额度', () => {
  for (const isNew of [true, false]) {
    const words = Array.from({ length: 300 }, (_, i) => (isNew ? newWord(i) : review(newWord(i), Good, 0)));
    const key = isNew ? 'fresh' : 'reviews';
    const first = planDay(words, 10)[key];
    assert.equal(first.length, isNew ? 20 : 120);
    for (const w of first.slice(0, 15)) words[w.id] = review(w, Again, 10);
    assert.equal(planDay(words, 10)[key].length, first.length - 15);
    for (const w of first.slice(15)) words[w.id] = review(w, Again, 10);
    assert.equal(planDay(words, 10)[key].length, 0);
  }
});
test('新词随复习压力和时间预算减少', () => {
  assert.equal(newQuota(20, 0.5), 20);
  assert.equal(newQuota(20, 0.85), 10);
  assert.equal(newQuota(20, 1.2), 0);
  const words = Array.from({ length: 50 }, (_, i) => newWord(i));
  assert.equal(planDay(words, 1, { minutes: 6 }).fresh.length, 8);
});
const run = (n, isNew, grader) => {
  const s = new Session(Array.from({ length: n }, (_, i) => ({ id: i, isNew })));
  const seen = []; let c;
  while ((c = s.next())) { seen.push(c.id); s.answer(c.id, grader(c)); assert.ok(seen.length < 500); }
  return { seen, s };
};
test('生词当天出现 3 次，不连续出现；复习答对只出现一次', () => {
  const { seen, s } = run(10, true, (c) => (c.first ? Again : Good));
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  for (const x of s.items.filter((x) => x.status === 'completed')) assert.equal(x.shows, 3);
  assert.ok(s.unfinished().length <= 1);
  assert.equal(run(10, false, () => Good).seen.length, 10);
  assert.equal(run(1, true, () => Again).seen.length, 1);
});
test('难词看近期表现，可以恢复', () => {
  let w = review(newWord('a'), Again, 0);
  for (let i = 0; i < 3; i++) w = review(w, Again, w.dueDay);
  assert.ok(isDifficult(w));
  for (let i = 0; i < 4; i++) w = review(w, Good, w.dueDay);
  assert.ok(!isDifficult(w));
});
