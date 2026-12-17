// 山野：整屏实景。回忆时镜头停在天空，核对时镜头下移到山水，单词位置不动。
import { CaretLeft, SpeakerSimpleHigh } from '@phosphor-icons/react';
import { longest } from '../../lib/text.js';
import { StudyTools } from '../../components/StudyParts.jsx';
import { Answer, bodyProps, HintText, SideLinks } from '../parts.jsx';
import tree from '../../assets/extra/477.webp';
import coast from '../../assets/extra/849.webp';
import ridges from '../../assets/extra/830.webp';
import starlake from '../../assets/extra/827.webp';
import aurora from '../../assets/extra/901.webp';
import dusk from '../../assets/extra/769.webp';
import louise from '../../assets/extra/873.webp';
import highland from '../../assets/extra/1018.webp';
import peaks from '../../assets/extra/450.webp';

// [图片, 摄影者, 横向取景位置 %]
const DAY = [[tree, 'Jasper van der Meij', 22], [coast, 'Rob Bye', 30], [ridges, 'Luca Zanon', 50]];
const NIGHT = [[starlake, 'kazuend', 50], [aurora, 'Marcelo Quinan', 60], [dusk, 'Blake Richard Verdoorn', 50]];
const COVERS = [[louise, 62], [coast, 66], [highland, 50], [peaks, 60]];

function Scene({ night, n, low, className = '' }) {
  const [src, by, x] = (night ? NIGHT : DAY)[n % 3];
  return (
    <div className={`B-scene ${low ? 'low' : ''} ${className}`}>
      <img key={src} src={src} alt="" style={{ objectPosition: `${x}% 50%` }} /><span className="B-credit">摄影 {by}</span>
    </div>
  );
}
/** 首页清晰，其他页面压暗，保证文字读得清 */
export const Backdrop = ({ page, night }) => <div className="B B-back">{page !== 'study' ? <Scene night={night} n={0} className={page === 'home' ? 'home' : 'home dim'} /> : <Scene night={night} n={2} low />}</div>;

export function Cover({ book, index, large }) {
  const [src, y] = COVERS[index % 4];
  return <span className={`B-cover ${large ? 'large' : ''}`} aria-hidden="true"><img src={src} alt="" style={{ objectPosition: `50% ${y}%` }} /><strong>{book.name}</strong></span>;
}

export function Study({ study, night }) {
  const { card, phase } = study, low = phase !== 'front';
  return (
    <div className={`B B-study ${low ? 'low' : ''}`}>
      <Scene night={night} n={study.scene} low={low} />
      <header className="B-bar">
        <button type="button" className="ic" onClick={study.exit} aria-label="退出，稍后可以接着学"><CaretLeft size={22} /></button>
        <div className="B-count" aria-label={`本组完成 ${study.done} / ${study.total}`}><span style={{ '--r': study.done / study.total }} />{study.done} / {study.total}</div>
        <StudyTools study={study} />
      </header>
      <div className="B-head">
        <h1 lang="en" style={{ '--len': longest(card.word) }} className={card.word.includes(' ') ? 'multi' : ''}>{card.word}</h1>
        <button type="button" className="B-say" onClick={study.say} aria-label={`朗读 ${card.word}`}><span className="ipa">{card.phonetic ? `/${card.phonetic}/` : '听发音'}</span><SpeakerSimpleHigh size={18} /></button>
      </div>
      <div {...bodyProps(study, 'B-body')}>{phase === 'front' && study.hint && <HintText card={card} className="B-hint" />}<Answer study={study} /></div>
      <footer className="B-foot">
        <SideLinks study={study} className="B-link" />
        <div className="B-seg">{study.actions.map((a) => <button type="button" key={a.id} className={a.main ? 'main' : ''} onClick={a.on}>{a.label}</button>)}</div>
      </footer>
    </div>
  );
}

export function Home({ home }) {
  const { reviews, fresh, session } = home;
  return (
    <div className="B B-home">
      <section className="B-now">
        <h1>{session ? <>上次那组<br />还没走完</> : reviews ? <>有 {reviews} 个词<br />在等你回来</> : fresh ? <>旧词都见过了，<br />去认识几个新的</> : <>今天到这里，<br />去看看风景吧</>}</h1>
        <p><button type="button" onClick={home.openBooks}>{home.book.name}</button><span>{session ? `已学 ${session.done} / ${session.total}` : home.total ? `大约 ${home.minutes} 分钟` : home.nextIn ? `${home.nextIn === 1 ? '明天' : `${home.nextIn} 天后`}有词要复习` : ''}</span></p>
        <div className="B-go">
          {session ? <><button type="button" className="main" onClick={home.resume}>接着走</button><button type="button" onClick={home.leave}>结束本组</button></> : (
            <>
              <button type="button" className={reviews ? 'main' : ''} disabled={!reviews} onClick={home.review}>复习 <b>{reviews}</b></button>
              <button type="button" className={reviews ? '' : 'main'} disabled={!fresh} onClick={home.learn}>学新词 <b>{fresh}</b></button>
            </>
          )}
        </div>
        {home.reminder}
      </section>
    </div>
  );
}
