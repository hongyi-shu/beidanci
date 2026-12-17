import { useState } from 'react';
import { isDifficult } from '../scheduler/memory.js';
import { levelName } from '../components/Books.jsx';
import { Definition, FavoriteButton, WordHead } from '../components/Word.jsx';
import Icon from '../components/Icon.jsx';
import Sheet from '../components/Sheet.jsx';
import { firstLine } from '../lib/text.js';
import Editor from './Editor.jsx';

/** 词书里的单词，或我的收藏（没有 bookId 时） */
export default function Words({ data, go, home, saveCard, bookId }) {
  const { books, cards, favorites } = data;
  const book = books.find((b) => b.id === bookId);
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(100);
  const [open, setOpen] = useState(null);
  const [editing, setEditing] = useState(false);
  const all = (book?.cardIds ?? favorites).map((id) => cards.get(id)).filter(Boolean);
  const needle = q.trim().toLowerCase();
  const list = all.filter((c) => !needle || c.word.toLowerCase().includes(needle) || c.meaning.includes(needle));
  const card = cards.get(open);

  return (
    <div className="subpage listpage">
      <div className="flex subTitle"><h1>{book ? book.name : '我的收藏'}</h1><button type="button" className="minor" onClick={() => (book ? go('books') : home())}><Icon name="back" size={15} />返回</button></div>
      <div className="flex searchLine">
        <label><Icon name="search" /><input type="search" aria-label="搜索单词或释义" placeholder="搜索单词或释义" value={q} onChange={(e) => { setQ(e.target.value); setLimit(100); }} /></label>
        {book && <button type="button" className="btn secondary compact" onClick={() => go('import', { bookId })}>添加</button>}
      </div>
      <p className="quiet listCount">{needle ? `找到 ${list.length} 词` : book ? `本书共 ${all.length} 词` : `已收藏 ${all.length} 词`}</p>
      {list.length > 0 ? (
        <section className="block sumlist wordRows">
          {list.slice(0, limit).map((c) => (
            <div className="sumrow" key={c.id}>
              <button type="button" onClick={() => setOpen(c.id)}><strong lang="en">{c.word}</strong><span>{firstLine(c.meaning)}</span></button>
              <small className={isDifficult(c) ? 'forgotten' : 'level'}>{isDifficult(c) ? '难词' : levelName(c)}</small>
              <FavoriteButton id={c.id} />
            </div>
          ))}
        </section>
      ) : (
        <div className="empty"><Icon name={needle ? 'search' : 'save'} size={32} /><h3>{needle ? '没有找到匹配的词' : book ? '这本书还没有单词' : '还没有收藏'}</h3><p>{needle ? '试试其他单词或释义' : book ? '点“添加”放进单词' : '轻点单词旁的书签，随时回来看'}</p></div>
      )}
      {list.length > limit && <button type="button" className="btn secondary blockBtn" onClick={() => setLimit(limit + 200)}>再显示一些（还有 {list.length - limit} 个）</button>}
      {card && !editing && (
        <Sheet title="单词详情" onClose={() => setOpen(null)}>
          <section className="detailWord"><WordHead card={card} /><Definition card={card} /></section>
          <div className="acts"><button type="button" className="btn secondary" onClick={() => setEditing(true)}><Icon name="edit" size={17} />修改</button><FavoriteButton id={card.id} className="boxed" /></div>
        </Sheet>
      )}
      {card && editing && <Editor card={card} onSave={saveCard} onClose={() => setEditing(false)} />}
    </div>
  );
}
