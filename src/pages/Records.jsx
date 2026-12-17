import { useState } from 'react';
import { Rating } from '../scheduler/memory.js';
import { firstRecalls, weekStats } from '../lib/week.js';
import { firstLine } from '../lib/text.js';
import { Band, bookInfo, Cover } from '../components/Books.jsx';
import { WeekChart } from '../components/Charts.jsx';
import { FavoriteButton } from '../components/Word.jsx';
import Icon from '../components/Icon.jsx';

const RESULT = { [Rating.Again]: '不认识', [Rating.Hard]: '模糊', [Rating.Good]: '认识', [Rating.Easy]: '太简单' };

export default function Records({ data, go, day }) {
  const { books, cards, logs, settings, favorites } = data;
  const week = weekStats(logs, data.day);
  const [picked, setPicked] = useState(day ?? data.day);
  const at = Math.max(0, week.findIndex((d) => d.day === picked)), d = week[at];
  const book = books.find((b) => b.id === settings.activeBook) ?? books[0];
  const info = book && bookInfo(book, cards);
  const rows = firstRecalls(logs, d.day).map((l) => ({ ...l, card: cards.get(l.cardId) })).filter((l) => l.card).reverse();
  const name = d.isToday ? '今天' : d.date;
  return (
    <div className="max subpage records">
      <div className="subTitle flex"><h1>学习记录</h1><button type="button" className="minor" onClick={() => go('favorites')}><Icon name="save" size={16} />我的收藏 {favorites.length}</button></div>
      <div className="dataGrid">
        <section className="block recChart">
          <div className="heading flex"><h2>近 7 天学习</h2><span className="quiet">共 {week.reduce((s, x) => s + x.total, 0)} 词</span></div>
          <WeekChart week={week} selected={at} onPick={(i) => setPicked(week[i].day)} full />
          <div className="nStats" aria-live="polite"><div><small>{name}新学</small><b>{d.fresh}</b></div><div><small>复习</small><b>{d.review}</b></div><div><small>合计</small><b>{d.total}</b></div></div>
        </section>
        <section className="block learned">
          <div className="heading flex"><h2>词书进度</h2><button type="button" className="minor" onClick={() => go('books')}>切换</button></div>
          {book ? <><div className="flex smallCover"><Cover book={book} index={books.indexOf(book)} /><div><h3>{book.name}</h3><p>已学 {info.seen} / {info.total} 词</p></div></div><Band counts={info.levels} /></> : <p className="quiet">还没有词书。</p>}
        </section>
      </div>
      <section className="block history">
        <div className="heading flex"><h2>{name}学过的词</h2>{d.review > 0 && <span className="quiet">复习记得 {Math.round((100 * d.remembered) / d.review)}%</span>}</div>
        {rows.length ? rows.map((l) => (
          <div className="hisrow" key={l.id}><span><strong lang="en">{l.card.word}</strong><span>{firstLine(l.card.meaning)}</span></span><small className={l.grade === Rating.Again ? 'forgotten' : ''}>{l.isNew ? '新词，' : ''}{RESULT[l.grade]}</small><FavoriteButton id={l.cardId} /></div>
        )) : <p className="quiet">{d.isToday ? '今天还没有开始，学完一组后在这里回看。' : '这一天没有学习记录。'}</p>}
      </section>
    </div>
  );
}
