import { useEffect, useRef, useState } from 'react';
import { commit, uid } from '../lib/store.js';
import { wordKey } from '../lib/parse.js';
import { speak } from '../lib/speech.js';

/** 拼写练习：成绩单独记录，不影响复习日期 */
export default function Spell({ words, day, settings, run, done }) {
  const [queue, setQueue] = useState(words);
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null);
  const tried = useRef(new Set());
  const input = useRef(null);
  const card = queue[0];
  useEffect(() => { input.current?.focus(); }, [queue]);

  const submit = (e) => {
    e.preventDefault();
    if (result) {
      setQueue(([a, ...rest]) => (result === 'right' ? rest : [...rest, a]));
      setResult(null); setValue('');
      return;
    }
    if (!value.trim()) return;
    const ok = wordKey(value) === wordKey(card.word);
    const first = !tried.current.has(card.id);
    tried.current.add(card.id);
    setResult(ok ? 'right' : 'wrong');
    speak(card.word, settings.accent);
    run(() => commit({ addLog: { id: uid(), cardId: card.id, day, at: Date.now(), kind: 'spell', ok, first } }));
  };

  if (!card) {
    return (
      <main className="page center">
        <h1>都拼对了</h1><p>拼写成绩不影响复习日期。</p><button className="primary" onClick={done}>完成</button>
      </main>
    );
  }
  return (
    <main className="page study">
      <header className="bar">
        <button className="link" onClick={done}>结束拼写</button>
        <progress max={words.length} value={words.length - queue.length} aria-label="拼写进度" /><span />
      </header>
      <form className="spell" onSubmit={submit}>
        <p className="meaning">{card.meaning}</p>
        <input ref={input} lang="en" aria-label="拼写单词" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false"
          value={value} readOnly={!!result} className={result ?? ''} onChange={(e) => setValue(e.target.value)} />
        <p className="verdict" role="status">
          {result === 'right' ? '拼对了' : result === 'wrong' ? <>正确拼写：<b lang="en">{card.word}</b></> : `共 ${card.word.length} 个字符`}
        </p>
        <div className="three">
          <button className="primary">{!result ? '检查' : result === 'right' ? '下一个' : '稍后再拼一次'}</button>
          {!result && <button type="button" onClick={() => speak(card.word, settings.accent)}>听发音</button>}
        </div>
      </form>
    </main>
  );
}
