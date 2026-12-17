// 潮汐：记忆会退潮，复习就是把潮水再推回来。
// 单词立在水线上，答案沉在水下；核对时潮水退去，释义留在沙滩上。
import { useEffect, useId, useState } from 'react';
import { CaretLeft, SpeakerHigh } from '@phosphor-icons/react';
import { longest } from '../../lib/text.js';
import { StudyTools } from '../../components/StudyParts.jsx';
import { Answer, bodyProps, HintText, SideLinks } from '../parts.jsx';

// 4800 宽，漂移 1200 后仍能盖满大屏
const wave = (amp, len, phase) => {
  let d = `M0 ${40 + amp * Math.sin(phase)}`;
  for (let x = 12; x <= 4800; x += 12) d += `L${x} ${(40 + amp * Math.sin((x / len) * 2 * Math.PI + phase) + amp * 0.35 * Math.sin((x / len) * 4 * Math.PI + phase * 2)).toFixed(1)}`;
  return `${d}V90H0Z`;
};
const PATHS = [wave(9, 600, 0), wave(7, 400, 2), wave(5, 300, 4)];

/** 三层套色的海。水面变化后涌动几秒，随后静止 */
function Sea({ stirKey }) {
  const [stir, setStir] = useState(true);
  useEffect(() => { setStir(true); const t = setTimeout(() => setStir(false), 4600); return () => clearTimeout(t); }, [stirKey]);
  return (
    <div className={`D-sea ${stir ? 'stir' : ''}`} aria-hidden="true">
      {PATHS.map((d, i) => <div key={i} className={`D-wave w${i}`}><svg viewBox="0 0 4800 90" preserveAspectRatio="none"><path d={d} /></svg></div>)}
    </div>
  );
}
/** 太阳（夜里是月亮）沿弧线走完一组 */
const Sun = ({ ratio }) => <div className="D-sun" style={{ '--x': ratio, '--y': Math.sin(Math.PI * (0.12 + ratio * 0.76)) }} aria-hidden="true" />;

export const Backdrop = ({ page }) => <div className={`D D-back low ${page}`}>{page === 'study' && <Sea stirKey="" />}</div>;

export function Cover({ book, index, large }) {
  return (
    <span className={`D-bay ${large ? 'large' : ''}`} aria-hidden="true">
      <span className="D-water">{[0, 1].map((k) => <svg key={k} viewBox="0 0 4800 90" preserveAspectRatio="none" style={{ left: `${-60 * index - 40 * k}px` }}><path d={PATHS[k]} /></svg>)}</span>
      <strong>{book.name}</strong>
    </span>
  );
}

export function Study({ study }) {
  const { card, phase } = study;
  const id = useId().replace(/\W/g, '');
  const multi = card.word.includes(' ') ? 'multi' : '', len = { '--len': longest(card.word) };
  return (
    <div className={`D D-study ${phase === 'front' ? 'high' : 'low'} ${study.tooEasy ? 'easy' : ''}`}>
      <Sun ratio={study.done / study.total} />
      <header className="D-bar">
        <button type="button" className="ic" onClick={study.exit} aria-label="退出，稍后可以接着学"><CaretLeft size={22} weight="bold" /></button>
        <span className="D-count" aria-label={`本组完成 ${study.done} / ${study.total}`}>{study.done} / {study.total}</span>
        <StudyTools study={study} />
      </header>
      <div className="D-sky">
        <button type="button" className="D-say" onClick={study.say} aria-label={`朗读 ${card.word}`}><SpeakerHigh size={18} weight="fill" /><span className="ipa">{card.phonetic ? `/${card.phonetic}/` : '听发音'}</span></button>
        <h1 lang="en" style={len} className={multi}>{card.word}</h1>
      </div>
      <div className="D-sand"><div {...bodyProps(study, 'D-body')}><Answer study={study} /></div></div>
      <Sea stirKey={study.turn + phase} />
      <svg width="0" height="0" className="D-defs" aria-hidden="true"><filter id={id} x="-10%" width="120%"><feTurbulence type="fractalNoise" baseFrequency=".004 .075" numOctaves="1" seed="4" /><feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G" /></filter></svg>
      <div className="D-mirror" aria-hidden="true"><span lang="en" style={{ ...len, filter: `url(#${id})` }} className={multi}>{card.word}</span></div>
      {phase === 'front' && study.hint && <HintText card={card} className="D-hint" />}
      <footer className="D-foot">
        <SideLinks study={study} className="D-link" />
        <div className="D-btns">{study.actions.map((a) => <button type="button" key={a.id} className={a.main ? 'main' : ''} onClick={a.on}>{a.label}</button>)}</div>
      </footer>
    </div>
  );
}

/** 未来一周的复习量就是海面的形状 */
function TideChart({ ahead }) {
  const max = Math.max(...ahead, 1);
  const pts = ahead.map((n, i) => [((i + 0.5) / 7) * 700, 150 - (n / max) * 108]);
  const all = [[-12, pts[0][1] + 12], ...pts, [712, pts[6][1] + 16]];
  const curve = (dy) => all.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y + dy}`;
    const [px, py] = all[i - 1], mx = (px + x) / 2;
    return `${d}C${mx} ${py + dy} ${mx} ${y + dy} ${x} ${y + dy}`;
  }, '');
  return (
    <div className="D-chart">
      <svg viewBox="0 0 700 190" preserveAspectRatio="none" aria-hidden="true"><path className="t0" d={`${curve(-9)}V190H-12Z`} /><path className="t1" d={`${curve(4)}V190H-12Z`} /><path className="t2" d={`${curve(26)}V190H-12Z`} /></svg>
      <ol aria-label="未来一周要复习的词数">{ahead.map((n, i) => <li key={i} className={i ? '' : 'now'} style={{ '--t': `${(pts[i][1] / 190) * 100}%` }}><b>{n}</b><span>{['今天', '明天', '后天'][i] ?? `${i} 天后`}</span></li>)}</ol>
    </div>
  );
}

export function Home({ home }) {
  const { reviews, fresh, session } = home;
  return (
    <div className="D D-home">
      <Sun ratio={0.24} />
      <section className="D-lead">
        <button type="button" className="D-book" onClick={home.openBooks}>{home.book.name}<span>换</span></button>
        <h1>{session ? <>上次那组<br />还没捡完。</> : reviews ? <>{reviews} 个词快忘了，<br />趁退潮捡回来。</> : fresh ? <>旧词都捡回来了，<br />再认识几个新的。</> : <>风平浪静，<br />明天再来。</>}</h1>
      </section>
      <TideChart ahead={home.ahead} />
      <section className="D-deep">
        {session ? <><button type="button" className="main" onClick={home.resume}>接着学</button><button type="button" onClick={home.leave}>结束本组</button></> : (
          <>
            <button type="button" className={reviews ? 'main' : ''} disabled={!reviews} onClick={home.review}>复习 {reviews} 个词</button>
            <button type="button" className={reviews ? '' : 'main'} disabled={!fresh} onClick={home.learn}>学 {fresh} 个新词</button>
          </>
        )}
        <p>{session ? `本组已学 ${session.done} / ${session.total}` : home.total ? `全部做完大约 ${home.minutes} 分钟` : `今天学了 ${home.today.total} 个词`}</p>
        {home.reminder}
      </section>
    </div>
  );
}
