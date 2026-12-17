// 单词、发音、释义、例句、收藏：学习页、详情弹窗共用
import { parseExample, parseSenses, splitAround } from '../lib/text.js';
import Icon, { IconButton } from './Icon.jsx';
import { useUI } from './ui.js';

export function SoundButton({ word, phonetic, text }) {
  const { say, speaking } = useUI();
  return (
    <button type="button" className={`sound ${speaking === word ? 'playing' : ''}`} onClick={() => say(word)} aria-label={`朗读 ${word}`}>
      <Icon name="voice" size={18} />{text ?? (phonetic ? <span className="ipa" lang="en">/{phonetic}/</span> : '朗读')}
    </button>
  );
}
export function WordHead({ card }) {
  const n = card.word.length;
  return (
    <div className="vocab">
      <h1 className={n > 19 ? 'longer' : n > 11 ? 'long' : ''} lang="en">{card.word}</h1>
      <SoundButton word={card.word} phonetic={card.phonetic} />
    </div>
  );
}
export function Highlight({ text, word }) {
  const [a, b, c] = splitAround(text, word);
  return <>{a}{b && <strong>{b}</strong>}{c}</>;
}
export function Example({ card, hint = false }) {
  const ex = parseExample(card.example);
  if (!ex || (hint && !ex.en)) return null;
  return (
    <div className="example">
      {ex.en && <p lang="en"><Highlight text={ex.en} word={card.word} /></p>}
      {ex.zh && !hint && <p>{ex.zh}</p>}
    </div>
  );
}
export function Definition({ card }) {
  const senses = parseSenses(card.meaning);
  return (
    <div className="def">
      <div className={`meaning ${senses.length > 1 || card.meaning.length > 34 ? 'many' : ''}`}>
        {senses.map((s, i) => <p key={i}>{s.pos && <em lang="en">{s.pos}</em>}<span>{s.zh}</span></p>)}
      </div>
      <Example card={card} />
    </div>
  );
}
export function FavoriteButton({ id, className = '' }) {
  const { favorites, toggleFavorite } = useUI();
  const on = favorites.has(id);
  return <IconButton icon="save" size={21} fill={on} label={on ? '取消收藏' : '收藏单词'} aria-pressed={on} className={`mark ${on ? 'marked' : ''} ${className}`} onClick={() => toggleFavorite(id)} />;
}
