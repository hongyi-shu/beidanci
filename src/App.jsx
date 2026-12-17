import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as store from './lib/store.js';
import { closeGroup, startGroup } from './lib/study.js';
import { hush, speak } from './lib/speech.js';
import { isNative, onBackButton, setBars } from './lib/native.js';
import { UIContext } from './components/ui.js';
import { MobileNav, TopBar } from './components/Shell.jsx';
import { themeById } from './themes/index.js';
import { readLook, writeLook } from './themes/look.js';
import ThemePicker from './themes/Picker.jsx';
import Home from './pages/Home.jsx';
import Books from './pages/Books.jsx';
import Words from './pages/Words.jsx';
import Import from './pages/Import.jsx';
import Records from './pages/Records.jsx';
import Study from './pages/Study.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  const [data, setData] = useState(null);
  const [view, setView] = useState({ name: 'home' });
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [picking, setPicking] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const [cached] = useState(readLook);
  const viewRef = useRef(view), content = useRef(null), spoken = useRef(0), mute = useRef(false);
  viewRef.current = view;
  // 设置改动立即生效，写库排队进行：连续快速点击时以最后一次为准
  const settings = useRef(store.DEFAULT_SETTINGS), writing = useRef(Promise.resolve());

  const reload = useCallback(async () => {
    await writing.current.catch(() => {});
    const day = store.studyDay();
    let d = await store.loadAll();
    const s = d.session;
    // 跨天没学完，或单词已被删除的组：收尾后丢弃
    if (s && (s.day !== day || s.engine.items.some((x) => !d.cards.has(x.id)))) {
      await store.commit({ cards: closeGroup(s, d.cards), session: null });
      d = await store.loadAll();
    }
    settings.current = d.settings;
    setData({ ...d, day, logs: await store.recentLogs(day - 7) });
  }, []);

  const run = useCallback(async (fn) => {
    try { setError(''); return await fn(); }
    catch (e) { console.error(e); setError(e.message || '操作失败，数据没有改动'); return undefined; }
  }, []);

  useEffect(() => {
    run(reload);
    navigator.storage?.persist?.().catch(() => {});
    // 回到页面时刷新：处理跨天，以及在另一个标签页里学过的情况
    const onShow = () => { if (!document.hidden && ['home', 'records'].includes(viewRef.current.name)) run(reload); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [reload, run]);
  useEffect(() => {
    if (!note) return undefined;
    const t = setTimeout(() => setNote(''), 2600);
    return () => clearTimeout(t);
  }, [note]);

  const theme = themeById(data ? data.settings.theme : cached.theme);
  const night = !!theme.night && !!(data ? data.settings.night : cached.night);
  useEffect(() => {
    const [day, dark = day] = theme.color, color = night ? dark : day;
    document.documentElement.style.background = color;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
    if (data) writeLook({ theme: theme.id, night, color });
    if (isNative()) setBars(color).catch(() => {});
  }, [theme, night, !data]);

  const saveSettings = useCallback((patch) => {
    settings.current = { ...settings.current, ...patch };
    const next = settings.current;
    setData((d) => ({ ...d, settings: next }));
    writing.current = writing.current.catch(() => {}).then(() => store.setMeta('settings', next));
    return run(() => writing.current);
  }, [run]);

  const go = useCallback((name, extra = {}) => {
    hush();
    setView({ name, ...extra });
    content.current?.scrollTo(0, 0);
  }, []);
  const home = async () => { await run(reload); go('home'); };
  const say = useCallback((word) => {
    const n = ++spoken.current;
    speak(word, settings.current.accent, (on) => { if (n === spoken.current) setSpeaking(on ? word : null); }, () => {
      if (!mute.current) setNote(isNative() ? '没能朗读。请在手机设置里搜“文字转语音”，安装英语语音' : '这个浏览器不支持朗读');
      mute.current = true; // 只提醒一次
    });
  }, []);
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
  // 安卓返回键：先关弹窗，再回上一级，在首页则退到后台
  const back = useRef(null);
  back.current = () => {
    const dialog = [...document.querySelectorAll('dialog[open]')].pop();
    if (dialog) { dialog.dispatchEvent(new Event('cancel', { cancelable: true })); return true; }
    if (view.name === 'home') return false;
    if (['words', 'import'].includes(view.name)) go('books'); else home();
    return true;
  };
  useEffect(() => {
    if (!isNative()) return undefined;
    const off = onBackButton(() => back.current());
    return () => { off.then((f) => f()); };
  }, []);
  const favorites = useMemo(() => new Set(data?.favorites), [data?.favorites]);
  const toggleFavorite = (id) => run(async () => {
    const on = !favorites.has(id);
    const next = on ? [id, ...data.favorites] : data.favorites.filter((x) => x !== id);
    await store.setMeta('favorites', next);
    setData((d) => ({ ...d, favorites: next }));
    setNote(on ? '已收藏' : '已取消收藏');
  });

  const focus = view.name === 'study' && !!data?.session;
  const ui = {
    theme, night, page: view.name, go, say, speaking, favorites, toggleFavorite, notify: setNote,
    setTheme: (id) => saveSettings({ theme: id }), toggleNight: () => saveSettings({ night: !night }), openThemes: () => setPicking(true),
  };
  const common = { data, go, home, run, reload, saveSettings, saveCard };
  const welcome = data && view.name === 'home' && !data.books.length;

  let body;
  if (!data) body = <div className="empty final">{error ? <p role="alert">打不开学习数据：{error}</p> : <p className="quiet">正在读取学习记录…</p>}</div>;
  else if (focus) body = <Study {...common} apply={apply} finish={finish} />;
  else if (view.name === 'books') body = <Books {...common} />;
  else if (view.name === 'words' || view.name === 'favorites') body = <Words key={view.bookId ?? 'favorites'} {...common} bookId={view.bookId} />;
  else if (view.name === 'import') body = <Import {...common} bookId={view.bookId} />;
  else if (view.name === 'records') body = <Records {...common} day={view.day} />;
  else if (view.name === 'settings') body = <Settings {...common} at={view.at} />;
  else body = <Home {...common} begin={begin} finish={finish} />;

  return (
    <UIContext.Provider value={ui}>
      <div className="device" data-theme={theme.id} data-night={night || undefined} data-family={theme.main ? 'main' : 'more'}>
        <div className={`app ${focus ? 'study focusApp' : view.name} ${welcome ? 'welcome' : ''}`}>
          <theme.Backdrop variant={theme.variant} page={focus ? 'study' : view.name} focus={focus} night={night} />
          {data && !focus && <TopBar />}
          <main className="content" ref={content} tabIndex={-1}>{body}</main>
          {data && !focus && <MobileNav />}
        </div>
        {picking && <ThemePicker onClose={() => setPicking(false)} />}
        <div className="toasts" role="status" aria-live="polite">
          {error && data && <p className="toast bad" role="alert">{error}<button type="button" onClick={() => setError('')}>知道了</button></p>}
          {note && <p className="toast">{note}</p>}
        </div>
      </div>
    </UIContext.Provider>
  );
}
