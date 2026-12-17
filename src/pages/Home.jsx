import { useState } from 'react';
import { averageSeconds, makePlan } from '../lib/study.js';
import { loadMap } from '../scheduler/planner.js';
import { weekStats } from '../lib/week.js';
import { bookInfo } from '../components/Books.jsx';
import { Logo } from '../components/Shell.jsx';
import Icon from '../components/Icon.jsx';
import Sheet from '../components/Sheet.jsx';
import { useUI } from '../components/ui.js';

/** 首页只负责算数，长什么样由当前外观的 Home 决定 */
export default function Home({ data, go, begin, finish }) {
  const { theme, night } = useUI();
  const [leaving, setLeaving] = useState(false);
  const { books, cards, settings, day, logs, session, lastBackup } = data;
  const book = books.find((b) => b.id === settings.activeBook) ?? books[0];
  if (!book) return <Welcome go={go} />;

  const plan = makePlan({ cards, book, settings, day, logs });
  const week = weekStats(logs, day), today = week[6];
  const reviews = plan.reviews.length, fresh = plan.fresh.length, total = reviews + fresh;
  const seconds = averageSeconds(logs);
  const minutes = Math.max(1, Math.ceil((reviews * seconds.reviewSeconds + fresh * seconds.newSeconds) / 60));
  const load = loadMap([...cards.values()]);
  const ahead = Array.from({ length: 7 }, (_, i) => (i ? load.get(day + i) ?? 0 : reviews));
  const needBackup = logs.length > 0 && (!lastBackup || Date.now() - lastBackup > 7 * 86400000);
  const later = [...cards.values()].filter((c) => c.dueDay > day).reduce((m, c) => Math.min(m, c.dueDay), Infinity);
  const home = {
    book, bookIndex: books.indexOf(book), info: bookInfo(book, cards), week, today, reviews, fresh, total, minutes, ahead,
    progress: today.total + total ? today.total / (today.total + total) : 0,
    backlog: plan.backlog, nextIn: later < Infinity ? later - day : null,
    session: session && { kind: session.kind === 'new' ? '新词' : '复习', done: session.engine.items.filter((x) => x.status !== 'pending').length, total: session.engine.items.length },
    review: () => begin(plan.reviews, 'review'), learn: () => begin(plan.fresh, 'new'), resume: () => go('study'), leave: () => setLeaving(true),
    openBooks: () => go('books'), openBook: () => go('words', { bookId: book.id }), openRecords: (i = 6) => go('records', { day: week[i].day }),
    reminder: needBackup && (
      <p className="reminder"><span>{lastBackup ? '已经超过一周没有备份。' : '学习记录只存在这台设备上，还没有备份过。'}</span><button type="button" className="minor" onClick={() => go('settings', { at: 'backup' })}>去备份</button></p>
    ),
  };
  return (
    <>
      <theme.Home home={home} night={night} variant={theme.variant} />
      {leaving && (
        <Sheet title="结束本组？" onClose={() => setLeaving(false)}>
          <p className="quiet">已完成的作答会保留。学到一半的词明天再来，还没看到的词仍算今天的任务。</p>
          <div className="acts"><button type="button" className="btn secondary" onClick={() => setLeaving(false)}>接着学</button><button type="button" className="btn primary" onClick={finish}>结束本组</button></div>
        </Sheet>
      )}
    </>
  );
}

function Welcome({ go }) {
  return (
    <div className="max welcomePage">
      <div className="block welcomeCard">
        <span className="brand" aria-hidden="true"><Logo /></span>
        <h1>先放进一本你的单词书</h1>
        <p>粘贴单词，或选择 txt、csv 文件。只有英文也可以，音标和释义会自动补上。</p>
        <div className="acts">
          <button type="button" className="btn primary" onClick={() => go('import')}><Icon name="plus" size={18} />导入词书</button>
          <button type="button" className="btn secondary" onClick={() => go('settings', { at: 'backup' })}>从备份恢复</button>
        </div>
      </div>
    </div>
  );
}
