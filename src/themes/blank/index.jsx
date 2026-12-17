// 留白：只有字。首页是一句能点的话；三个答案在同一个位置合并成下一步。
import { ArrowRight, CaretLeft, SpeakerHigh } from '@phosphor-icons/react';
import { longest } from '../../lib/text.js';
import { keyName, StudyTools } from '../../components/StudyParts.jsx';
import { Answer, bodyProps, HintText, SideLinks } from '../parts.jsx';

export const Backdrop = () => null;

export function Cover({ book, index, large }) {
  return <span className={`C-cover c${index % 3} ${large ? 'large' : ''}`} aria-hidden="true"><strong>{book.name}</strong><i>{book.cardIds.length}</i></span>;
}

export function Study({ study }) {
  const { card, phase, actions } = study;
  return (
    <div className="C C-study">
      <div className="C-line" role="progressbar" aria-label="本组进度" aria-valuemin={0} aria-valuemax={study.total} aria-valuenow={study.done}><i style={{ scale: `${study.done / study.total} 1` }} /></div>
      <header className="C-bar">
        <button type="button" className="ic" onClick={study.exit} aria-label="退出，稍后可以接着学"><CaretLeft size={22} /></button>
        <StudyTools study={study} />
      </header>
      <div className="C-stage">
        <div className="C-head" key={study.turn}>
          <h1 lang="en" style={{ '--len': longest(card.word) }} className={card.word.includes(' ') ? 'multi' : ''}>{card.word}</h1>
          <button type="button" className="C-say" onClick={study.say} aria-label={`朗读 ${card.word}`}><SpeakerHigh size={17} weight="fill" /><span className="ipa">{card.phonetic ? `/${card.phonetic}/` : '听发音'}</span></button>
        </div>
        <div {...bodyProps(study, 'C-body')}>{phase === 'front' && study.hint && <HintText card={card} className="C-hint" />}<Answer study={study} /></div>
      </div>
      <footer className="C-foot">
        <div className="C-aside"><SideLinks study={study} /></div>
        <div className={`C-acts n${actions.length}`}>
          {[0, 1, 2].map((i) => {
            const a = actions[i];
            return <button type="button" key={i} className={a ? (a.main ? 'main' : '') : 'gone'} disabled={!a} aria-hidden={!a} tabIndex={a ? undefined : -1} onClick={a?.on}>{a && <><span key={a.id}>{a.label}</span><kbd>{keyName(a.key)}</kbd></>}</button>;
          })}
        </div>
      </footer>
    </div>
  );
}

export function Home({ home }) {
  const { reviews, fresh, session, ahead } = home;
  const max = Math.max(...ahead, 1);
  const start = session ? home.resume : reviews ? home.review : home.learn;
  return (
    <div className="C C-home">
      <section className="C-say-it">
        {session ? <p>上次那组还没学完，<br /><span><button type="button" onClick={home.resume}>接着学</button>，</span>或者<span><button type="button" onClick={home.leave}>结束它</button>。</span></p>
          : home.total ? (
            <p>今天{reviews > 0 && <>复习<span><button type="button" onClick={home.review}>{reviews} 个词</button>{fresh ? '，' : '。'}</span></>}{fresh > 0 && <>{reviews > 0 && <><br />再</>}学<span><button type="button" onClick={home.learn}>{fresh} 个新的</button>。</span></>}</p>
          ) : <p>今天的都学完了。</p>}
        <p className="C-min"><button type="button" onClick={home.openBooks}>{home.book.name}</button><span>{home.total && !session ? `大约 ${home.minutes} 分钟` : `今天学了 ${home.today.total} 个词`}</span></p>
      </section>
      <section className="C-week" aria-label="未来一周要复习的词数">
        {ahead.map((n, i) => <div key={i} className={i ? '' : 'now'}><b>{n}</b><i style={{ height: `${Math.max(3, (n / max) * 64)}px` }} /><span>{['今天', '明天'][i] ?? `${i} 天后`}</span></div>)}
      </section>
      <footer className="C-foot"><button type="button" className="C-start" disabled={!session && !home.total} onClick={start}><span>{session ? '继续' : reviews ? '开始复习' : '学新词'}</span><ArrowRight size={20} weight="bold" /></button>{home.reminder}</footer>
    </div>
  );
}
