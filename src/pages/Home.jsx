import { makePlan } from '../lib/study.js';
import { Rating } from '../scheduler/memory.js';

const LEVELS = [
  ['steady', '记牢', (c) => c.memory?.stability >= 30],
  ['growing', '渐熟', (c) => c.memory?.stability >= 7],
  ['fresh', '刚学', (c) => c.memory],
  ['unseen', '未学', () => true],
];
const levelOf = (card) => LEVELS.find(([, , f]) => f(card));
export const levelName = (card) => levelOf(card)[1];
export function levels(cards) {
  const n = Object.fromEntries(LEVELS.map(([k]) => [k, 0]));
  for (const c of cards) n[levelOf(c)[0]]++;
  return n;
}
export function MemoryBand({ cards, legend }) {
  const n = levels(cards);
  return (
    <div className="band-wrap">
      <div className="band" role="img" aria-label={LEVELS.map(([k, t]) => `${t} ${n[k]} 词`).join('，')}>
        {LEVELS.map(([k]) => n[k] > 0 && <span key={k} className={`seg ${k}`} style={{ flexGrow: n[k] }} />)}
      </div>
      {legend && <ul className="legend">{LEVELS.map(([k, t]) => <li key={k}><i className={`seg ${k}`} />{t} <b>{n[k]}</b></li>)}</ul>}
    </div>
  );
}

export default function Home({ data, go, begin }) {
  const { books, cards, settings, day, logs, session, lastBackup } = data;
  const book = books.find((b) => b.id === settings.activeBook) ?? books[0];
  if (!book) {
    return (
      <main className="page center welcome">
        <h1>先放进一本你的单词书</h1>
        <p>粘贴单词，或选择 txt、csv 文件。只有英文也可以，音标和释义会自动补上。</p>
        <button className="primary" onClick={() => go('import')}>导入单词书</button>
        <button className="link" onClick={() => go('settings')}>从备份恢复</button>
      </main>
    );
  }
  const plan = makePlan({ cards, book, settings, day, logs });
  const today = logs.filter((l) => l.day === day && l.kind === 'recall' && l.first);
  const reviewed = today.filter((l) => !l.isNew);
  const right = reviewed.filter((l) => l.grade !== Rating.Again).length;
  const own = book.cardIds.map((id) => cards.get(id)).filter(Boolean);
  const unseen = own.some((c) => !c.memory);
  const needBackup = logs.length > 0 && (!lastBackup || Date.now() - lastBackup > 7 * 86400000);
  const next = [...cards.values()].filter((c) => c.dueDay > day).reduce((m, c) => Math.min(m, c.dueDay), Infinity);

  return (
    <main className="page home">
      <header className="bar">
        <button className="book-name" onClick={() => go('books')}>{book.name}<small>换词书</small></button>
        <button className="link" onClick={() => go('settings')}>设置</button>
      </header>

      <section className="today">
        {session ? (
          <button className="action resume" onClick={() => go('study')}>
            <span>继续{session.kind === 'new' ? '学新词' : '复习'}</span><small>上次这组还没学完</small>
          </button>
        ) : (
          <>
            <button className="action learn" disabled={!plan.fresh.length} onClick={() => begin(plan.fresh, 'new')}>
              <strong>{plan.fresh.length}</strong><span>学新词</span>
            </button>
            <button className="action review" disabled={!plan.reviews.length} onClick={() => begin(plan.reviews, 'review')}>
              <strong>{plan.reviews.length}</strong><span>复习</span>
            </button>
          </>
        )}
      </section>
      {!session && <p className="note">{message({ plan, unseen, next, day, reviewed: reviewed.length })}</p>}

      <section>
        <MemoryBand cards={own} legend />
        <dl className="facts">
          <div><dt>今天新学</dt><dd>{today.length - reviewed.length}</dd></div>
          <div><dt>今天复习</dt><dd>{reviewed.length}</dd></div>
          <div><dt>复习记得</dt><dd>{reviewed.length ? `${Math.round((100 * right) / reviewed.length)}%` : '—'}</dd></div>
        </dl>
      </section>
      {needBackup && (
        <p className="reminder">学习记录只存在这个浏览器里，{lastBackup ? '已超过一周没有备份' : '还没有备份过'}。<button className="link" onClick={() => go('settings')}>去备份</button></p>
      )}
    </main>
  );
}

function message({ plan, unseen, next, day, reviewed }) {
  if (plan.backlog) return `还有 ${plan.backlog} 个到期的词排在后面，先复习最容易忘的。`;
  if (plan.reviews.length && plan.fresh.length) return '建议先复习，再学新词。';
  if (plan.reviews.length) return unseen ? '今天的新词到量了，把复习做完就好。' : '这本书的新词已经学完，继续复习。';
  if (plan.fresh.length) return reviewed ? '复习做完了，可以学新词。' : '今天没有到期的词，可以学新词。';
  if (next < Infinity) return `今天的任务完成了。${next - day === 1 ? '明天' : `${next - day} 天后`}有词要复习。`;
  return '这本书里还没有单词。';
}
