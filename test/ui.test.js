import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { coverText, parseExample, parseSenses, splitAround } from '../src/lib/text.js';
import { weekStats } from '../src/lib/week.js';
import * as store from '../src/lib/store.js';

test('释义按词性分行，词典和手写格式都能认', () => {
  assert.deepEqual(parseSenses('vt. 放弃, 抛弃\nn. 放任'), [{ pos: 'vt.', zh: '放弃, 抛弃' }, { pos: 'n.', zh: '放任' }]);
  assert.deepEqual(parseSenses('无处不在的'), [{ pos: '', zh: '无处不在的' }]);
  assert.deepEqual(parseSenses('[医] 回弹的'), [{ pos: '', zh: '[医] 回弹的' }]);
});
test('例句与译文分开，提示阶段只会用到英文', () => {
  const ex = { en: 'She can run fast.', zh: '她跑得很快。' };
  assert.deepEqual(parseExample('She can run fast.\n她跑得很快。'), ex);
  assert.deepEqual(parseExample('She can run fast. 她跑得很快。'), ex);
  assert.equal(parseExample(''), null);
});
test('例句中能找到词形变化，不误伤别的词', () => {
  assert.equal(splitAround('Local forests are resilient.', 'resilient')[1], 'resilient');
  assert.equal(splitAround('She contemplated the plan.', 'contemplate')[1], 'contemplated');
  assert.equal(splitAround('She never gave up hope.', 'give up')[1], 'gave up');
  assert.equal(splitAround('The bandanna is red.', 'ban')[1], '');
});
test('封面文字取自词书名', () => {
  assert.equal(coverText('雅思核心词汇'), 'IELTS');
  assert.equal(coverText('大学六级'), 'CET-6');
  assert.equal(coverText('旅行常用语合集'), '旅行常用');
});
test('近 7 天只统计当天首次回忆，缺的日子补零', () => {
  const log = (day, isNew, extra) => ({ day, kind: 'recall', first: true, isNew, grade: 3, ...extra });
  const logs = [log(100, true), log(100, false), log(100, false, { grade: 1 }), log(100, true, { first: false }), { day: 100, kind: 'spell', first: true, ok: true }, log(96, true), log(93, true)];
  const w = weekStats(logs, 100);
  assert.deepEqual(w.map((d) => d.total), [0, 0, 1, 0, 0, 0, 3]);
  assert.deepEqual([w[6].fresh, w[6].review, w[6].remembered, w[6].isToday], [1, 2, 1, true]);
});
test('外观与收藏：有默认值，进入备份，旧备份也能恢复', async () => {
  assert.equal((await store.loadAll()).settings.theme, 'british');
  const { book } = await store.importEntries({ bookName: 'A', entries: [{ word: 'a', meaning: '一', phonetic: '', example: '', own: true }] });
  await store.setMeta('settings', { theme: 'whale' });
  await store.setMeta('favorites', [book.cardIds[0], '已不存在']);
  const d = await store.loadAll();
  assert.equal(d.settings.theme, 'whale');
  assert.deepEqual(d.favorites, [book.cardIds[0]]);
  const b = JSON.parse(JSON.stringify(await store.exportBackup()));
  const old = structuredClone(b);
  delete old.favorites; old.settings = null;
  await store.restoreBackup(old);
  assert.deepEqual([(await store.loadAll()).settings.theme, (await store.loadAll()).favorites.length], ['british', 0]);
  await store.restoreBackup(b);
  assert.equal((await store.loadAll()).favorites.length, 1);
});
