import { useCallback, useEffect, useRef, useState } from 'react';
import * as store from './lib/store.js';
import { closeGroup, startGroup } from './lib/study.js';
import Home from './pages/Home.jsx';
import Books from './pages/Books.jsx';
import Import from './pages/Import.jsx';
import Study from './pages/Study.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  const [data, setData] = useState(null);
  const [view, setView] = useState({ name: 'home' });
  const [error, setError] = useState('');
  const viewRef = useRef(view);
  viewRef.current = view;

  const reload = useCallback(async () => {
    const day = store.studyDay();
    let d = await store.loadAll();
    const s = d.session;
    // 跨天没学完，或单词已被删除的组：收尾后丢弃
    if (s && (s.day !== day || s.engine.items.some((x) => !d.cards.has(x.id)))) {
      await store.commit({ cards: closeGroup(s, d.cards), session: null });
      d = await store.loadAll();
    }
    setData({ ...d, day, logs: await store.recentLogs(day - 7) });
  }, []);

  const run = useCallback(async (fn) => {
    try { setError(''); return await fn(); }
    catch (e) { console.error(e); setError(e.message || '操作失败，数据没有改动'); }
  }, []);

  useEffect(() => {
    run(reload);
    navigator.storage?.persist?.().catch(() => {});
    // 回到页面时刷新：处理跨天，以及在另一个标签页里学过的情况
    const onShow = () => { if (!document.hidden && viewRef.current.name === 'home') run(reload); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [reload, run]);

  if (!data) {
    return (
      <main className="page center">
        {error ? <p className="error" role="alert">打不开学习数据：{error}</p> : <p className="muted">正在读取学习记录…</p>}
      </main>
    );
  }

  const go = (name, extra = {}) => { setView({ name, ...extra }); window.scrollTo(0, 0); };
  const home = async () => { await run(reload); go('home'); };
  const saveSettings = (patch) => run(async () => {
    const settings = { ...data.settings, ...patch };
    await store.setMeta('settings', settings);
    setData((d) => ({ ...d, settings }));
  });
  // 先写入数据库，成功后才更新界面
  const apply = (change) => run(async () => {
    await store.commit({ ...change, session: change.group });
    setData((d) => {
      const cards = new Map(d.cards);
      for (const c of change.cards) cards.set(c.id, c);
      const logs = d.logs.filter((l) => l.id !== change.removeLog);
      return { ...d, cards, session: change.group, logs: change.addLog ? [...logs, change.addLog] : logs };
    });
    return true;
  });
  const saveCard = (card) => run(async () => {
    await store.commit({ cards: [card] });
    setData((d) => ({ ...d, cards: new Map(d.cards).set(card.id, card) }));
    return true;
  });
  const begin = (words, kind) => run(async () => {
    const session = startGroup(words.slice(0, data.settings.groupSize), kind, data.day);
    await store.commit({ session });
    setData((d) => ({ ...d, session }));
    go('study');
  });
  const finish = () => run(async () => {
    await store.commit({ cards: closeGroup(data.session, data.cards), session: null });
    await home();
  });

  const common = { data, go, home, run, reload, saveSettings, saveCard };
  return (
    <>
      {error && <div className="toast" role="alert">{error}<button className="link" onClick={() => setError('')}>知道了</button></div>}
      {view.name === 'home' && <Home {...common} begin={begin} />}
      {view.name === 'books' && <Books {...common} />}
      {view.name === 'import' && <Import {...common} bookId={view.bookId} />}
      {view.name === 'study' && data.session && <Study {...common} apply={apply} finish={finish} />}
      {view.name === 'settings' && <Settings {...common} />}
    </>
  );
}
