import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeText, parseTable, toEntries } from '../src/lib/parse.js';
import * as store from '../src/lib/store.js';
import * as study from '../src/lib/study.js';
import { Rating } from '../src/scheduler/memory.js';

const parse = (s) => toEntries(parseTable(s));
test('纯文本：单词、词组、行内释义、音标、编号', () => {
  assert.deepEqual(parse('abandon\ngive up\n').map((x) => x.word), ['abandon', 'give up']);
  const r = parse('abandon v. 放弃\n2. give up 放弃\nubiquitous [juːˈbɪkwɪtəs] adj. 无处不在的\nset off - 出发\n');
  assert.deepEqual(r.map((x) => x.word), ['abandon', 'give up', 'ubiquitous', 'set off']);
  assert.deepEqual(r.map((x) => x.meaning), ['v. 放弃', '放弃', 'adj. 无处不在的', '出发']);
  assert.equal(r[2].phonetic, 'juːˈbɪkwɪtəs');
});
test('CSV：表头、引号、逗号、换行；Excel 粘贴', () => {
  const r = parse('释义,单词,例句\n"放弃, 抛弃",abandon,"He said ""no"",\nthen left."\n');
  assert.deepEqual(r, [{ word: 'abandon', phonetic: '', meaning: '放弃, 抛弃', example: 'He said "no",\nthen left.' }]);
  const t = parse('bank\t银行\tI went to the bank today.\nrun\t跑\tShe can run very fast.');
  assert.deepEqual(t[1], { word: 'run', phonetic: '', meaning: '跑', example: 'She can run very fast.' });
});
test('国标编码文件不乱码', () => {
  assert.equal(decodeText(new Uint8Array([0x72, 0x75, 0x6e, 0x20, 0xc5, 0xdc])), 'run 跑');
  assert.equal(decodeText(new TextEncoder().encode('run 跑')), 'run 跑');
});

const E = (word, meaning, own = true) => ({ word, meaning, own, phonetic: '', example: '' });
test('导入、学习、撤销、重复导入、备份恢复', async () => {
  const words = Array.from({ length: 12 }, (_, i) => E(`word${i}`, `意思${i}`));
  const { book, added } = await store.importEntries({ bookName: 'A', entries: words });
  assert.equal(added, 12);
  let s = await store.loadAll();
  const plan = study.makePlan({ cards: s.cards, book: s.books[0], settings: s.settings, day: 100 });
  assert.equal(plan.fresh.length, 12);
  let group = study.startGroup(plan.fresh.slice(0, 10), 'new', 100);

  const apply = async (c) => { for (const x of c.cards) s.cards.set(x.id, x); await store.commit({ ...c, session: c.group }); group = c.group; };
  const firstId = study.currentCard(group).id;
  await apply(study.answerCard({ group, cards: s.cards, cardId: firstId, grade: Rating.Good, settings: s.settings }));
  assert.ok(s.cards.get(firstId).memory);
  await apply(study.undoAnswer(group));
  assert.equal(s.cards.get(firstId).memory, null);
  assert.equal((await store.recentLogs(0)).length, 0);

  // 中途“刷新页面”：从库里重新读出来继续
  for (let i = 0; i < 5; i++) await apply(study.answerCard({ group, cards: s.cards, cardId: study.currentCard(group).id, grade: Rating.Again, settings: s.settings }));
  s = await store.loadAll(); group = s.session;
  let n = 5, c;
  while ((c = study.currentCard(group))) { await apply(study.answerCard({ group, cards: s.cards, cardId: c.id, grade: c.first ? Rating.Again : Rating.Good, settings: s.settings })); n++; assert.ok(n < 100); }
  const closed = study.closeGroup(group, s.cards);
  await store.commit({ cards: closed, session: null });
  s = await store.loadAll();
  const seen = [...s.cards.values()].filter((x) => x.memory);
  assert.equal(seen.length, 10);
  assert.ok(seen.every((x) => x.dueDay === 101));
  assert.equal(study.makePlan({ cards: s.cards, book: s.books[0], settings: s.settings, day: 100 }).fresh.length, 2);
  assert.equal(study.makePlan({ cards: s.cards, book: s.books[0], settings: s.settings, day: 101 }).reviews.length, 10);

  // 重复导入保留进度；另一本书：相同释义共用，不同释义分开
  const again = await store.importEntries({ bookId: book.id, entries: [E('Word0', '新意思'), E('extra', '额外')] });
  assert.deepEqual([again.updated, again.added], [1, 1]);
  const other = await store.importEntries({ bookName: 'B', entries: [E('word1', '意思1'), E('word2', '完全不同'), E('word3', '词典释义', false)] });
  assert.deepEqual([other.shared, other.added], [2, 1]);
  s = await store.loadAll();
  const w0 = [...s.cards.values()].find((x) => x.word === 'word0');
  assert.equal(w0.meaning, '新意思'); assert.ok(w0.memory);

  const backup = JSON.parse(JSON.stringify(await store.exportBackup()));
  await store.deleteBook(book.id);
  s = await store.loadAll();
  assert.equal(s.books.length, 1); assert.equal(s.cards.size, 3);
  await assert.rejects(store.restoreBackup({ ...backup, cards: backup.cards.slice(1) }));
  assert.equal((await store.loadAll()).cards.size, 3);
  await store.restoreBackup(backup);
  assert.deepEqual(JSON.parse(JSON.stringify(await store.exportBackup())).cards, backup.cards);
});
test('四选一：四个不同选项，只有一个正确', () => {
  const pool = Array.from({ length: 9 }, (_, i) => ({ word: `w${i}`, meaning: `意${i % 5}` }));
  const c = study.makeChoices(pool[0], pool);
  assert.equal(new Set(c.map((x) => x.text)).size, 4);
  assert.equal(c.filter((x) => x.right).length, 1);
  assert.equal(study.makeChoices(pool[0], pool.slice(0, 2)), null);
});
test('学习日在凌晨 4 点切换', () => {
  const at = (h) => store.studyDay(new Date(2026, 5, 10, h));
  assert.equal(at(3), at(5) - 1);
  assert.equal(at(23), at(5));
});
