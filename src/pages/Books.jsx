import { useState } from 'react';
import * as store from '../lib/store.js';
import Editor from './Editor.jsx';
import { levelName, levels, MemoryBand } from './Home.jsx';
import { isDifficult } from '../scheduler/memory.js';

export default function Books({ data, go, home, run, reload, saveSettings, saveCard }) {
  const { books, cards, settings } = data;
  const active = (books.find((b) => b.id === settings.activeBook) ?? books[0])?.id;
  const [open, setOpen] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const opened = books.find((b) => b.id === open);
  if (opened) return <WordList book={opened} cards={cards} saveCard={saveCard} back={() => setOpen(null)} />;

  const rename = (b) => (e) => {
    e.preventDefault();
    run(async () => { await store.renameBook(b, renaming.name.trim()); await reload(); setRenaming(null); });
  };
  const remove = (b) => run(async () => { await store.deleteBook(b.id); await reload(); setDeleting(null); });

  return (
    <main className="page">
      <header className="bar">
        <button className="link" onClick={home}>返回</button><h1>词书</h1>
        <button className="primary" onClick={() => go('import')}>导入</button>
      </header>
      {!books.length && <p className="muted">还没有词书。点右上角“导入”添加。</p>}
      <ul className="books">
        {books.map((b) => {
          const own = b.cardIds.map((id) => cards.get(id)).filter(Boolean);
          return (
            <li key={b.id}>
              {renaming?.id === b.id ? (
                <form className="row" onSubmit={rename(b)}>
                  <input autoFocus aria-label="词书名称" value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} />
                  <button className="primary nowrap" disabled={!renaming.name.trim()}>保存</button>
                  <button type="button" className="nowrap" onClick={() => setRenaming(null)}>取消</button>
                </form>
              ) : <h2>{b.name}{b.id === active && <em>正在学</em>}</h2>}
              <p className="muted">{own.length} 词，已学 {own.length - levels(own).unseen}</p>
              <MemoryBand cards={own} />
              {deleting === b.id ? (
                <div className="confirm" role="alert">
                  <p>删除“{b.name}”？只属于这本书的单词和它们的学习进度会一起删除，无法恢复。</p>
                  <div className="row">
                    <button className="danger" onClick={() => remove(b)}>删除词书</button>
                    <button onClick={() => setDeleting(null)}>保留</button>
                  </div>
                </div>
              ) : (
                <div className="row wrap">
                  {b.id !== active && <button className="primary" onClick={() => saveSettings({ activeBook: b.id })}>学这本</button>}
                  <button onClick={() => setOpen(b.id)}>查看单词</button>
                  <button onClick={() => go('import', { bookId: b.id })}>添加单词</button>
                  <button onClick={() => setRenaming({ id: b.id, name: b.name })}>改名</button>
                  <button onClick={() => setDeleting(b.id)}>删除</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}

function WordList({ book, cards, saveCard, back }) {
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(100);
  const [editing, setEditing] = useState(null);
  const needle = q.trim().toLowerCase();
  const list = book.cardIds.map((id) => cards.get(id))
    .filter((c) => c && (!needle || c.word.toLowerCase().includes(needle) || c.meaning.includes(needle)));
  return (
    <main className="page">
      <header className="bar"><button className="link" onClick={back}>返回</button><h1>{book.name}</h1><span /></header>
      <input type="search" placeholder="查找单词或释义" aria-label="查找" value={q} onChange={(e) => { setQ(e.target.value); setLimit(100); }} />
      <ul className="words">
        {list.slice(0, limit).map((c) => (
          <li key={c.id}>
            <button onClick={() => setEditing(c)}>
              <b>{c.word}</b><span>{c.meaning.split('\n')[0]}</span><small>{isDifficult(c) ? '难词' : levelName(c)}</small>
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="muted">没有找到匹配的单词。</p>}
      {list.length > limit && <button onClick={() => setLimit(limit + 200)}>再显示一些（还有 {list.length - limit} 个）</button>}
      {editing && <Editor card={editing} onSave={saveCard} onClose={() => setEditing(null)} />}
    </main>
  );
}
