import Icon from '../../components/Icon.jsx';
import { Band, Cover } from '../../components/Books.jsx';
import { Gauge, WeekChart } from '../../components/Charts.jsx';

const Art = ({ kind }) => <span aria-hidden="true" className={`art art${kind}`}><i /></span>;

/** B 全程铺满湖景；A、D 只在学习时露出淡淡的背景，首页的画在主视觉里 */
export function ClassicBackdrop({ variant, focus }) {
  return variant === 'B' || (focus && variant !== 'C') ? <Art kind={variant} /> : null;
}

function Headline({ home, variant }) {
  if (home.session) return <h1 className="plain">{home.session.done === home.session.total ? '本组已完成' : '接着上次学'}</h1>;
  if (!home.total) return <h1 className="plain">今日计划已完成</h1>;
  if (variant === 'B') return <h1><b>{home.total}</b> <span>词待学习</span></h1>;
  if (variant === 'C') return <div className="splitnums"><div><b>{home.reviews}</b><span>待复习</span></div><i /><div><b>{home.fresh}</b><span>新单词</span></div></div>;
  if (variant === 'D') return <h1>今日潜航</h1>;
  return <h1>今日待学 <b>{home.total}</b> 词</h1>;
}
function Detail({ home, variant }) {
  const { session, today } = home;
  if (session) return <span>{session.kind}，本组已学 {session.done} / {session.total} 词</span>;
  if (!home.total) return <span>{today.total ? `今天学了 ${today.total} 个词` : '没有到期的词'}{home.nextIn && `，${home.nextIn === 1 ? '明天' : `${home.nextIn} 天后`}有词要复习`}</span>;
  if (variant === 'C') return <><span>已学 {today.total} 词</span><i /><span>还需约 {home.minutes} 分钟</span></>;
  return <><span>复习 <b>{home.reviews}</b></span><i /><span>新词 <b>{home.fresh}</b></span><i /><span>约 {home.minutes} 分钟</span></>;
}
function Actions({ home }) {
  const btn = (main, icon, text, on) => <button type="button" className={`btn ${main ? 'primary' : 'secondary'}`} onClick={on}><Icon name={icon} size={icon === 'play' ? 15 : 17} fill={icon === 'play'} />{text}</button>;
  const { session } = home;
  if (session) {
    return <>{btn(true, 'play', session.done === session.total ? '查看本组结果' : `继续${session.kind === '新词' ? '学新词' : '复习'}`, home.resume)}<button type="button" className="btn secondary" onClick={home.leave}>结束本组</button></>;
  }
  if (!home.total) return <>{btn(true, 'chart', '查看学习记录', () => home.openRecords())}{btn(false, 'switch', '换词书', home.openBooks)}</>;
  return <>{home.reviews > 0 && btn(true, 'play', '开始复习', home.review)}{home.fresh > 0 && btn(!home.reviews, 'book', '学新词', home.learn)}</>;
}

function BookBlock({ home }) {
  const { book, info } = home;
  return (
    <section className="reading block">
      <div className="heading flex"><h2>在学词书</h2><button type="button" className="minor" onClick={home.openBooks}><Icon name="switch" size={15} />换词书</button></div>
      <div className="readingBody">
        <button type="button" className="asCover" onClick={home.openBook} aria-label={`查看“${book.name}”的单词`}><Cover book={book} index={home.bookIndex} /></button>
        <div className="bookMeta">
          <button type="button" className="bookTitle" onClick={home.openBook}>{book.name}</button>
          <div className="bookStats flex"><span>已学 <b>{info.seen}</b> / {info.total} 词</span><strong>{Math.round(info.ratio * 100)}%</strong></div>
          <Band counts={info.levels} />
        </div>
      </div>
    </section>
  );
}
function ChartBlock({ home }) {
  return (
    <section className="trends block">
      <div className="heading flex"><h2>近 7 天学习</h2><button type="button" className="minor" onClick={() => home.openRecords()} aria-label="查看学习记录">共 {home.week.reduce((s, d) => s + d.total, 0)} 词</button></div>
      <WeekChart week={home.week} onPick={home.openRecords} />
    </section>
  );
}

export function ClassicHome({ home, variant }) {
  return (
    <div className="homePage max">
      <section className="hero">
        {(variant === 'A' || variant === 'D') && <Art kind={variant} />}
        <div className="heroContent">
          <div className="dateline"><Icon name={variant === 'D' ? 'wave' : 'calendar'} size={17} />{home.today.date}<span className="weekday">{home.today.weekday}</span></div>
          <Headline home={home} variant={variant} />
          <div className="heroDesc"><Detail home={home} variant={variant} /></div>
          <div className="heroActions"><Actions home={home} /></div>
        </div>
        {variant === 'C' && <Gauge ratio={home.progress} />}
      </section>
      <div className="lower">{variant === 'D' ? <><ChartBlock home={home} /><BookBlock home={home} /></> : <><BookBlock home={home} /><ChartBlock home={home} /></>}</div>
      {home.backlog > 0 && !home.session && <p className="reminder"><span>还有 {home.backlog} 个到期的词排在后面，今天先复习最容易忘的。</span></p>}
      {home.reminder}
    </div>
  );
}
