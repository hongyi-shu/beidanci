// 词书封面与掌握程度条
import { coverText } from '../lib/text.js';
import { useUI } from './ui.js';

const LEVELS = [
  ['记牢', (c) => c.memory?.stability >= 30],
  ['渐熟', (c) => c.memory?.stability >= 7],
  ['刚学', (c) => c.memory],
  ['未学', () => true],
];
const levelOf = (card) => LEVELS.findIndex(([, f]) => f(card));
export const levelName = (card) => LEVELS[levelOf(card)][0];
export function levels(cards) {
  const n = [0, 0, 0, 0];
  for (const c of cards) n[levelOf(c)]++;
  return n;
}
export function bookInfo(book, cards) {
  const own = book.cardIds.map((id) => cards.get(id)).filter(Boolean), n = levels(own), total = own.length;
  return { own, levels: n, total, seen: total - n[3], ratio: total ? (total - n[3]) / total : 0 };
}

export function Band({ counts, legend = true }) {
  const sum = counts.reduce((a, b) => a + b, 0);
  return (
    <>
      <div className="band" role="img" aria-label={counts.map((n, i) => `${LEVELS[i][0]} ${n} 词`).join('，')}>
        {sum ? counts.map((n, i) => n > 0 && <i key={i} className={`seg c${i}`} style={{ width: `${(n / sum) * 100}%` }} />) : <i className="seg c3" style={{ width: '100%' }} />}
      </div>
      {legend && <div className="legend">{counts.map((n, i) => <span key={i}><i className={`c${i}`} />{LEVELS[i][0]} <b>{n}</b></span>)}</div>}
    </>
  );
}

const LIBRARY = (
  <>
    <circle cx="51" cy="48" r="35" /><circle cx="51" cy="48" r="32" />
    <path d="M8 85h85M14 81h75M21 76h60V52H21zM18 51l33-19 34 19ZM27 52v24m4 0V52m8 0v24m4 0V52m15 0v24m4 0V52m9 0v24m4 0V52M46 37V23h10v14M49 23v-6h4v6M48 76V60h6v16" />
    <path strokeWidth="2" d="M18 80h66M21 54h60" />
  </>
);
const SQUARES = Array.from({ length: 9 }, (_, i) => <rect key={i} transform={`rotate(${i * 10} 50 51)`} x={14 + i} y={15 + i} width={72 - 2 * i} height={72 - 2 * i} />);
const HILLS = Array.from({ length: 18 }, (_, i) => <path key={i} d={`M5 ${45 + i * 3} Q32 ${55 - i * 2} 48 ${74 - i}T96 ${45 + i * 2}`} />);

export function Cover({ book, index, large = false }) {
  const { theme } = useUI();
  if (theme.Cover) return <theme.Cover book={book} index={index} large={large} />;
  const kind = index % 4, title = coverText(book.name);
  return (
    <span className={`cover cv${kind} ${large ? 'large' : ''}`} aria-hidden="true">
      <span className="cvl">
        <b style={title.length > 5 ? { fontSize: '.78em' } : undefined}>{title}</b><small>{book.cardIds.length} words</small>
        <svg viewBox="0 0 100 104" fill="none" stroke="currentColor" strokeWidth=".86">{kind === 0 ? LIBRARY : kind === 1 ? SQUARES : HILLS}</svg>
        <i>Vocabulary</i>
      </span>
    </span>
  );
}
