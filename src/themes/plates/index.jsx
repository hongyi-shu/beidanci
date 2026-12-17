// 画页：一本正在读的插图书。回忆时插图盖着护页薄纸，核对时掀开。
import { useEffect } from 'react';
import { BookOpen, CaretLeft, SpeakerHigh } from '@phosphor-icons/react';
import { longest } from '../../lib/text.js';
import { usePlate } from '../../lib/plates.js';
import { StudyTools } from '../../components/StudyParts.jsx';
import { Answer, bodyProps, HintText, SideLinks } from '../parts.jsx';
import hero from '../../assets/extra/hero.webp';
import night_ from '../../assets/extra/night.webp';
import education from '../../assets/extra/topic-education.webp';
import travel from '../../assets/extra/topic-travel.webp';
import thinking from '../../assets/extra/topic-thinking.webp';
import daily from '../../assets/extra/topic-daily.webp';

const CLOTH = ['navy', 'sage', 'clay', 'ochre'];
const TOPICS = [education, travel, thinking, daily];
const clothOf = (s) => CLOTH[[...s].reduce((n, c) => n + c.charCodeAt(0), 0) % 4];

export const Backdrop = () => null;

export function Cover({ book, index, large }) {
  return (
    <span className={`A-jacket ${CLOTH[index % 4]} ${large ? 'large' : ''}`} aria-hidden="true">
      <img src={TOPICS[index % 4]} alt="" width="640" height="640" /><strong>{book.name}</strong>
    </span>
  );
}

function Plate({ card, open, src }) {
  return (
    <figure className={`A-plate ${open ? 'open' : ''}`}>
      <div className="A-art">
        {/* 回忆阶段不放图片，薄纸下面什么也没有 */}
        {open && (src ? <img src={src} width="360" height="360" alt="" /> : <div className={`A-initial ${clothOf(card.word)}`} aria-hidden="true"><span lang="en">{card.word[0]}</span></div>)}
      </div>
      <div className="A-tissue" aria-hidden="true" />
    </figure>
  );
}

export function Study({ study }) {
  const { card, phase, open } = study;
  const src = usePlate(card.word);
  useEffect(() => { if (src) new Image().src = src; }, [src]); // 预载，掀开时不闪
  return (
    <div className="A A-study">
      <header className="A-bar">
        <button type="button" className="ic" onClick={study.exit} aria-label="退出，稍后可以接着学"><CaretLeft size={22} /></button>
        <span className="A-folio" aria-label={`本组完成 ${study.done} / ${study.total}`}>{study.done} <i>/</i> {study.total}</span>
        <StudyTools study={study} />
      </header>
      <div className="A-spread">
        <section className="A-leaf left"><Plate key={`${card.id}${phase === 'front'}${study.turn}`} card={card} open={open} src={src} /></section>
        <section className="A-leaf right">
          <div className="A-head">
            <h1 lang="en" style={{ '--len': longest(card.word) }} className={card.word.includes(' ') ? 'multi' : ''}>{card.word}</h1>
            <button type="button" className="A-say" onClick={study.say} aria-label={`朗读 ${card.word}`}><SpeakerHigh size={18} weight="fill" /><span className="ipa">{card.phonetic ? `/${card.phonetic}/` : '听发音'}</span></button>
          </div>
          <div {...bodyProps(study, 'A-body')}>
            {phase === 'front' && (study.hint ? <HintText card={card} className="A-hint" /> : <p className="A-prompt">先在心里说出它的意思，<br />再翻开这一页。</p>)}
            <Answer study={study} />
          </div>
          <footer className="A-actions">
            <SideLinks study={study} className="A-link" />
            <div className="A-btns">{study.actions.map((a) => <button type="button" key={a.id} className={a.main ? 'main' : ''} onClick={a.on}>{a.label}</button>)}</div>
          </footer>
        </section>
      </div>
    </div>
  );
}

export function Home({ home, night }) {
  const { book, info, session, reviews, fresh } = home;
  return (
    <div className="A A-home">
      <section className="A-cover"><img src={night ? night_ : hero} alt="" width="1800" height="1200" /></section>
      <section className="A-today">
        <div className="A-title"><button type="button" onClick={home.openBook}><h1>{book.name}</h1></button><button type="button" className="A-swap" onClick={home.openBooks}><BookOpen size={18} />换一本</button></div>
        <div className="A-edge" role="img" aria-label={`这本书 ${info.total} 词，已学 ${info.seen}`} style={{ '--p': info.ratio }}><i /></div>
        <p className="A-read">读到第 {info.seen} 词，全书 {info.total} 词</p>
        <div className="A-tasks">
          {session ? <><button type="button" className="main" onClick={home.resume}><span>接着上次那组</span><b>{session.done}/{session.total}</b></button><button type="button" onClick={home.leave}><span>结束这一组</span></button></> : (
            <>
              <button type="button" className={reviews ? 'main' : ''} disabled={!reviews} onClick={home.review}><span>温习旧词</span><b>{reviews}</b></button>
              <button type="button" className={reviews ? '' : 'main'} disabled={!fresh} onClick={home.learn}><span>翻开新词</span><b>{fresh}</b></button>
            </>
          )}
        </div>
        <p className="A-note">{session ? '上次这组还没读完。' : reviews ? `都做完大约 ${home.minutes} 分钟。先温习，再看新词。` : fresh ? `旧词都温习过了，可以看新词，大约 ${home.minutes} 分钟。` : '今天读完了，明天再翻开。'}</p>
        {home.reminder}
      </section>
    </div>
  );
}
