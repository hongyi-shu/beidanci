import { useState } from 'react';
import * as store from '../lib/store.js';
import { Band, bookInfo, Cover } from '../components/Books.jsx';
import Icon from '../components/Icon.jsx';
import Sheet from '../components/Sheet.jsx';

export default function Books({ data, go, run, reload, saveSettings }) {
  const { books, cards, settings } = data;
  const active = (books.find((b) => b.id === settings.activeBook) ?? books[0])?.id;
  const [dialog, setDialog] = useState(null); // { kind: 'rename' | 'delete', book, name }
  const close = () => setDialog(null);
  const rename = (e) => {
    e.preventDefault();
    run(async () => { await store.renameBook(dialog.book, dialog.name.trim()); await reload(); close(); });
  };
  const remove = () => run(async () => { await store.deleteBook(dialog.book.id); await reload(); close(); });

  return (
    <div className="max subpage booksPage">
      <div className="subTitle flex"><h1>我的词书</h1><button type="button" className="btn primary compact" onClick={() => go('import')}><Icon name="plus" size={18} />导入词书</button></div>
      {!books.length && <div className="empty"><Icon name="shelf" size={32} /><h3>还没有词书</h3><p>点右上角“导入词书”，把你的单词放进来</p></div>}
      <div className="booksGrid">
        {books.map((b, i) => {
          const info = bookInfo(b, cards), on = b.id === active;
          return (
            <article key={b.id} className={`libBook block ${on ? 'selected' : ''}`} style={{ '--ratio': info.ratio }}>
              <button type="button" className="libTop" onClick={() => go('words', { bookId: b.id })} aria-label={`查看“${b.name}”的单词`}><Cover book={b} index={i} large /></button>
              <div className="libInfo">
                <div className="flex"><h2 title={b.name}>{b.name}</h2>{on && <span className="booktag">在学</span>}</div>
                <p>已学 {info.seen} / {info.total} 词</p>
                <Band counts={info.levels} legend={false} />
                <div className="acts">
                  <button type="button" className="btn compact secondary" onClick={() => go('words', { bookId: b.id })}>查看单词</button>
                  <button type="button" className="btn compact primary" onClick={() => { if (!on) saveSettings({ activeBook: b.id }); go('home'); }}>{on ? '回到今日' : '学这本'}</button>
                </div>
                <div className="bookMore">
                  <button type="button" className="minor" onClick={() => go('import', { bookId: b.id })}>添加单词</button>
                  <button type="button" className="minor" onClick={() => setDialog({ kind: 'rename', book: b, name: b.name })}>改名</button>
                  <button type="button" className="minor" onClick={() => setDialog({ kind: 'delete', book: b })}>删除</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {dialog?.kind === 'rename' && (
        <Sheet title="词书名称" onClose={close}>
          <form onSubmit={rename}>
            <label className="lineInput">名称<input maxLength={40} value={dialog.name} onChange={(e) => setDialog({ ...dialog, name: e.target.value })} /></label>
            <div className="acts"><button type="button" className="btn secondary" onClick={close}>取消</button><button className="btn primary" disabled={!dialog.name.trim()}>保存</button></div>
          </form>
        </Sheet>
      )}
      {dialog?.kind === 'delete' && (
        <Sheet title={`删除“${dialog.book.name}”？`} onClose={close}>
          <p className="quiet">只属于这本书的单词和它们的学习进度会一起删除，无法恢复。</p>
          <div className="acts"><button type="button" className="btn secondary" onClick={close}>保留</button><button type="button" className="btn danger" onClick={remove}>删除词书</button></div>
        </Sheet>
      )}
    </div>
  );
}
