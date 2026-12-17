import { useEffect, useRef, useState } from 'react';
import { commit, uid } from '../lib/store.js';
import { wordKey } from '../lib/parse.js';
import Icon, { IconButton } from '../components/Icon.jsx';
import { SoundButton } from '../components/Word.jsx';
import { useUI } from '../components/ui.js';

/** 拼写练习：成绩单独记录，不影响复习日期 */
export default function Spell({ words, day, run, exit, done }) {
  const { say, openThemes } = useUI();
  const [queue, setQueue] = useState(words);
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null);
  const tried = useRef(new Set());
  const input = useRef(null);
  const card = queue[0];
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, [queue]);

  const submit = (e) => {
    e.preventDefault();
    if (result) {
      setQueue(([a, ...rest]) => (result === 'right' ? rest : [...rest, a]));
      setResult(null); setValue('');
      return;
    }
    if (!value.trim()) { input.current.focus(); return; }
    const ok = wordKey(value) === wordKey(card.word);
    const first = !tried.current.has(card.id);
    tried.current.add(card.id);
    setResult(ok ? 'right' : 'wrong');
    say(card.word);
    run(() => commit({ addLog: { id: uid(), cardId: card.id, day, at: Date.now(), kind: 'spell', ok, first } }));
  };

  if (!card) {
    return (
      <div className="empty final">
        <span className="doneIcon"><Icon name="check" size={27} /></span><h1>都拼对了</h1><p>拼写成绩不影响复习日期。</p>
        <button type="button" className="btn primary" onClick={done}>完成</button>
      </div>
    );
  }
  const finished = words.length - queue.length;
  return (
    <div className="studysheet spelling">
      <header className="studyBar flex">
        <button type="button" className="leave" onClick={exit} aria-label="退出拼写"><Icon name="close" size={22} /><span>退出</span></button>
        <div className="meter"><div className="flex"><span>拼写练习</span><span>{finished} / {words.length}</span></div><div className="track"><i style={{ width: `${(100 * finished) / words.length}%` }} /></div></div>
        <div className="flex toolset"><IconButton icon="palette" label="更换外观" onClick={openThemes} /></div>
      </header>
      <form className="spellForm" onSubmit={submit}>
        <h2 className={card.meaning.length > 60 ? 'small' : ''}>{card.meaning}</h2>
        <SoundButton word={card.word} text="听发音" />
        <input ref={input} lang="en" aria-label="输入英文拼写" placeholder="输入英文拼写" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck="false" enterKeyHint="go"
          value={value} readOnly={!!result} className={result ?? ''} onChange={(e) => setValue(e.target.value)} />
        <p role="status" className={result === 'wrong' ? 'error' : ''}>{result === 'right' ? '拼对了' : result === 'wrong' ? <>正确拼写：<b lang="en">{card.word}</b></> : `共 ${card.word.length} 个字符`}</p>
        <button className="btn primary">{!result ? '检查' : result === 'right' ? '下一个' : '稍后再拼一次'}</button>
      </form>
    </div>
  );
}
