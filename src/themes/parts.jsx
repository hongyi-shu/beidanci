// 「更多外观」共用的无样式零件
import { parseExample, parseSenses } from '../lib/text.js';
import { Highlight } from '../components/Word.jsx';
import { Choices, DetailExtras } from '../components/StudyParts.jsx';

export function Senses({ card }) {
  return (
    <ol className="senses">
      {parseSenses(card.meaning).map((s, i) => <li key={i} className={s.pos ? '' : 'nopos'}>{s.pos && <i lang="en" className="pos">{s.pos}</i>}<p className="zh">{s.zh}</p></li>)}
    </ol>
  );
}
export function Example({ card }) {
  const ex = parseExample(card.example);
  if (!ex) return null;
  return <div className="ex">{ex.en && <p className="ex-en" lang="en"><Highlight text={ex.en} word={card.word} /></p>}{ex.zh && <p className="ex-zh">{ex.zh}</p>}</div>;
}
export const HintText = ({ card, className }) => <p className={className} lang="en">{parseExample(card.example)?.en}</p>;

/** 单词下方的内容区：四选一，或释义详情 */
export function Answer({ study }) {
  if (study.phase === 'choice') return <Choices study={study} />;
  if (!study.open) return null;
  return <><Senses card={study.card} /><Example card={study.card} /><DetailExtras study={study} /></>;
}
export function bodyProps(study, className) {
  return { className, key: `${study.turn}${study.phase}${study.hint}`, ...(study.open ? { tabIndex: 0, role: 'region', 'aria-label': '释义' } : {}) };
}
export function SideLinks({ study, className }) {
  return (
    <>
      {study.showHint && <button type="button" className={className} onClick={study.showHint}>看例句提示（这次按没记住算）</button>}
      {study.tooEasy && <button type="button" className={className} onClick={study.tooEasy}>太简单，很久以后再见</button>}
    </>
  );
}
