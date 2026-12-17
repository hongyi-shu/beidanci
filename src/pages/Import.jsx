import { useEffect, useMemo, useRef, useState } from 'react';
import { decodeText, FIELDS, mergeDuplicates, parseTable, toEntries, wordKey } from '../lib/parse.js';
import { lookup } from '../lib/dict.js';
import { importEntries } from '../lib/store.js';
import { isNative } from '../lib/native.js';
import Icon, { IconButton } from '../components/Icon.jsx';

/** 用词典补空缺。own 表示释义是用户自己写的，不会被词典覆盖 */
async function fill(e) {
  const own = e.own ?? !!e.meaning;
  const hit = !own || !e.phonetic ? await lookup(e.word) : null;
  return { ...e, own, meaning: own ? e.meaning : hit?.meaning ?? '', phonetic: e.phonetic || hit?.phonetic || '' };
}

export default function Import({ data, go, home, run, reload, saveSettings, bookId }) {
  const { books, cards } = data;
  const [text, setText] = useState('');
  const [table, setTable] = useState(null);
  const [rows, setRows] = useState(null);
  const [merged, setMerged] = useState(0);
  const [target, setTarget] = useState(bookId ?? 'new');
  const [name, setName] = useState('');
  const [only, setOnly] = useState(null); // 只看缺释义时，记住当时缺的行，补上后不会突然消失
  const [limit, setLimit] = useState(100);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [more, setMore] = useState(new Set()); // 窄屏下展开了音标和例句的行
  const [done, setDone] = useState(null);
  const job = useRef(0);

  const open = (source, title) => {
    const t = parseTable(source);
    job.current++;
    setTable(t.rows.length ? t : null); setRows(null); setLimit(100); setOnly(null);
    if (title) setName(title);
  };
  const readFile = (file) => file && run(async () => {
    if (/\.(xlsx?|docx?|pdf)$/i.test(file.name)) throw new Error('暂时不能直接读这种文件。请选中内容复制后粘贴到这里，或另存为 csv。');
    const s = decodeText(await file.arrayBuffer());
    setText(s); open(s, file.name.replace(/\.[^.]+$/, ''));
  });

  useEffect(() => {
    if (!table) return undefined;
    const timer = setTimeout(() => {
      const id = ++job.current;
      run(async () => {
        const { list, merged: m } = mergeDuplicates(toEntries(table));
        const filled = await Promise.all(list.map(fill));
        if (id === job.current) { setRows(filled.map((r, i) => ({ ...r, i }))); setMerged(m); }
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [table, run]);

  const inBook = useMemo(
    () => new Set((books.find((b) => b.id === target)?.cardIds ?? []).map((id) => wordKey(cards.get(id)?.word ?? ''))),
    [books, cards, target],
  );
  const missing = rows?.filter((r) => !r.meaning.trim()) ?? [];
  const ready = rows?.filter((r) => r.meaning.trim() && wordKey(r.word)) ?? [];
  const existing = ready.filter((r) => inBook.has(wordKey(r.word))).length;
  const shown = only ? rows?.filter((r) => only.has(r.i)) : rows;
  const update = (i, patch) => setRows((rs) => rs.map((r) => (r.i === i ? { ...r, ...patch } : r)));
  const relookup = (r) => !r.own && run(async () => {
    const f = await fill({ ...r, phonetic: '', meaning: '' });
    update(r.i, { meaning: f.meaning, phonetic: f.phonetic });
  });
  const mapColumn = (i, kind) => {
    const columns = table.columns.map((x, j) => (j === i ? kind : x === kind ? 'skip' : x));
    setRows(null); setTable({ ...table, columns });
  };

  const submit = () => run(async () => {
    setBusy(true);
    try {
      // 预览里改过单词后可能又出现重复，导入前再合并一次
      const entries = mergeDuplicates(ready).list.map((e) => ({ ...e, word: e.word.trim(), meaning: e.meaning.trim() }));
      const r = await importEntries({ bookId: target === 'new' ? null : target, bookName: name.trim(), entries });
      if (target === 'new') await saveSettings({ activeBook: r.book.id });
      await reload();
      setDone({ ...r, skipped: missing.length });
    } finally { setBusy(false); }
  });

  if (done) {
    return (
      <div className="empty final">
        <span className="doneIcon"><Icon name="check" size={27} /></span>
        <h1>“{done.book.name}”准备好了</h1>
        <p>
          新增 {done.added + done.shared} 词
          {done.shared > 0 && `（其中 ${done.shared} 个与其他词书共用进度）`}
          {done.updated > 0 && `，更新 ${done.updated} 词并保留进度`}
          {done.skipped > 0 && `，跳过 ${done.skipped} 个没有释义的词`}。
        </p>
        <button type="button" className="btn primary" onClick={home}>去学习</button>
      </div>
    );
  }
  return (
    <div className="max subpage importPage">
      <div className="flex subTitle"><h1>导入单词</h1><button type="button" className="minor" onClick={() => (books.length ? go('books') : home())}><Icon name="back" size={15} />返回</button></div>
      <section className={`block impBox ${dragging ? 'dragging' : ''}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); readFile(e.dataTransfer.files[0]); }}>
        <label className="lineInput">粘贴单词，每行一个。也可以从 Excel 复制后粘贴，或把文件拖进来。
          <textarea className={table ? 'short' : ''} value={text} placeholder={'abandon\ngive up 放弃\nubiquitous [juːˈbɪkwɪtəs] adj. 无处不在的'} onChange={(e) => { setText(e.target.value); open(e.target.value); }} />
        </label>
        <label className="btn secondary compact filePick"><Icon name="file" size={16} />选择 txt 或 csv 文件
          <input type="file" accept={isNative() ? undefined : '.txt,.csv,.tsv,text/plain,text/csv'} onChange={(e) => { readFile(e.target.files[0]); e.target.value = ''; }} />
        </label>
      </section>

      {table && (
        <section className="block impBox">
          <div className="heading flex"><h2>检查一下</h2></div>
          {table.rows.some((r) => r.filter(Boolean).length > 1) && (
            <div className="columns">
              {table.columns.map((c, i) => (
                <label key={i}>第 {i + 1} 列
                  <select value={c} onChange={(e) => mapColumn(i, e.target.value)}>{Object.entries(FIELDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
                  <small>{table.rows.find((r) => r[i])?.[i]?.slice(0, 24)}</small>
                </label>
              ))}
            </div>
          )}
          {!rows ? <p className="quiet">正在查词典…</p> : (
            <>
              <p className="impCount">
                可以导入 <b>{ready.length}</b> 词
                {existing > 0 && `，其中 ${existing} 词已在书里，会保留进度`}
                {merged > 0 && `，合并了 ${merged} 个重复`}
                {missing.length > 0 && <>，<b className="warn">{missing.length} 词没有释义，补上才会导入</b></>}。
              </p>
              {(missing.length > 0 || only) && (
                <label className="checkLine"><input type="checkbox" checked={!!only} onChange={(e) => setOnly(e.target.checked ? new Set(missing.map((r) => r.i)) : null)} />只看没有释义的</label>
              )}
              <div className="preRows">
                {shown.slice(0, limit).map((r) => (
                  <div key={r.i} className={`prow ${r.meaning.trim() ? '' : 'missing'} ${more.has(r.i) ? 'full' : ''}`}>
                    <input className="p-word" lang="en" aria-label="单词" value={r.word} onChange={(e) => update(r.i, { word: e.target.value })} onBlur={() => relookup(r)} />
                    <textarea className="p-mean" rows={Math.min(3, r.meaning.split('\n').length)} aria-label={`${r.word} 的释义`} placeholder="补充释义" value={r.meaning} onChange={(e) => update(r.i, { meaning: e.target.value, own: true })} />
                    <input className="p-ipa" aria-label={`${r.word} 的音标`} placeholder="音标" value={r.phonetic} onChange={(e) => update(r.i, { phonetic: e.target.value })} />
                    <textarea className="p-ex" rows={1} aria-label={`${r.word} 的例句`} placeholder="例句" value={r.example} onChange={(e) => update(r.i, { example: e.target.value })} />
                    <IconButton icon="edit" className="p-more" size={17} label={`${r.word} 的音标和例句`} aria-expanded={more.has(r.i)} onClick={() => setMore((m) => { const n = new Set(m); if (!n.delete(r.i)) n.add(r.i); return n; })} />
                    <IconButton icon="close" className="p-del" size={17} label={`不导入 ${r.word}`} onClick={() => setRows((rs) => rs.filter((x) => x.i !== r.i))} />
                  </div>
                ))}
              </div>
              {shown.length > limit && <button type="button" className="btn secondary blockBtn" onClick={() => setLimit(limit + 200)}>再显示一些（还有 {shown.length - limit} 个）</button>}
              <div className="target">
                <label>放到
                  <select value={target} onChange={(e) => setTarget(e.target.value)}><option value="new">新词书</option>{books.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
                </label>
                {target === 'new' && <label>词书名称<input value={name} maxLength={40} placeholder="例如：雅思核心词" onChange={(e) => setName(e.target.value)} /></label>}
                <button type="button" className="btn primary" disabled={busy || !ready.length || (target === 'new' && !name.trim())} onClick={submit}>{busy ? '正在导入…' : `导入 ${ready.length} 词`}</button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
