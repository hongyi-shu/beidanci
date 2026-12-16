import { useEffect, useMemo, useRef, useState } from 'react';
import { answerCard, currentCard, makeChoices, undoAnswer } from '../lib/study.js';
import { isDifficult, Rating } from '../scheduler/memory.js';
import { commonMeanings } from '../lib/dict.js';
import { speak } from '../lib/speech.js';
import Editor from './Editor.jsx';
import Spell from './Spell.jsx';

const KEY_HELP = { front: '1 认识，2 模糊，3 不认识', check: '1 想对了，2 想错了', choice: '1–4 选择，空格继续', learn: '空格继续' };

// 流程：front 自己回忆 → check 核对释义；不认识 → choice 四选一（可关）→ learn 看释义。
// “不认识”在点下时就已存盘，后面的四选一不影响评分。
export default function Study({ data, apply, finish, home, run, saveCard }) {
  const { session: group, cards, settings, books } = data;
  const current = currentCard(group);
  const [step, setStep] = useState({ name: 'front' });
  const [hint, setHint] = useState(false);
  const [editing, setEditing] = useState(false);
  const [spelling, setSpelling] = useState(false);
  const [common, setCommon] = useState([]);
  const since = useRef(Date.now());
  const busy = useRef(false);

  const cardId = step.cardId ?? current?.id;
  const card = cards.get(cardId);
  const turn = `${group.engine.position}:${cardId}`;
  const say = () => card && speak(card.word, settings.accent);

  useEffect(() => {
    commonMeanings().then((c) => setCommon(c.map(([word, meaning]) => ({ word, meaning })))).catch(() => {});
  }, []);
  useEffect(() => { if (step.name === 'front' && settings.autoSpeak) say(); }, [turn, step.name]);

  const pool = useMemo(() => {
    const book = books.find((b) => b.cardIds.includes(cardId));
    const own = (book?.cardIds ?? []).map((id) => cards.get(id)).filter(Boolean);
    return own.length >= 20 ? own : [...own, ...common];
  }, [cardId, common]);

  const once = async (fn) => {
    if (busy.current) return;
    busy.current = true;
    try { await fn(); } finally { busy.current = false; }
  };
  const front = () => { setStep({ name: 'front' }); setHint(false); };
  const grade = (g, after) => once(async () => {
    const now = Date.now();
    const change = answerCard({ group, cards, cardId: current.id, grade: g, settings, ms: now - since.current, usedHint: hint });
    if (!await apply(change)) return;
    since.current = now;
    setHint(false);
    setStep(after ?? { name: 'front' });
  });
  const forgot = () => {
    const options = current.first && settings.choices ? makeChoices(card, pool) : null;
    return grade(Rating.Again, options ? { name: 'choice', cardId: card.id, options, picked: null } : { name: 'learn', cardId: card.id });
  };
  const claim = (g) => (hint ? forgot() : setStep({ name: 'check', grade: g }));
  const undo = () => once(async () => {
    if (group.undo && await apply(undoAnswer(group))) { since.current = Date.now(); front(); }
  });
  const pick = (i) => setStep((s) => (s.picked === null && s.options[i] ? { ...s, picked: i } : s));
  const learn = () => setStep({ name: 'learn', cardId });

  const keys = {
    front: { 1: () => claim(Rating.Good), 2: () => claim(Rating.Hard), 3: forgot },
    check: { 1: () => grade(step.grade), ' ': () => grade(step.grade), 2: () => grade(Rating.Again) },
    choice: step.picked == null ? { 1: () => pick(0), 2: () => pick(1), 3: () => pick(2), 4: () => pick(3) } : { ' ': learn },
    learn: { ' ': front },
  }[step.name];
  useEffect(() => {
    if (editing || spelling || !card) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      // 用 Tab 选中了某个按钮时，空格应当按下那个按钮
      if (e.key === ' ' && e.target.matches?.('button:focus-visible')) return;
      const k = e.key.toLowerCase();
      const f = k === 'z' ? undo : k === 'r' ? say : keys[k];
      if (f) { e.preventDefault(); f(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (spelling) return <Spell words={Object.keys(group.summary).map((id) => cards.get(id))} day={group.day} settings={settings} run={run} done={finish} />;
  if (!card) return <Summary group={group} cards={cards} undo={undo} finish={finish} spell={() => setSpelling(true)} />;

  const items = group.engine.items;
  const done = items.filter((x) => x.status !== 'pending').length;
  return (
    <main className="page study">
      <header className="bar">
        <button className="link" onClick={home}>退出</button>
        <progress max={items.length} value={done} aria-label={`本组完成 ${done} / ${items.length}`} />
        <button className="link" disabled={!group.undo} onClick={undo}>撤销</button>
      </header>

      <section className="word">
        <h1 lang="en" className={card.word.length > 16 ? 'long' : ''}>{card.word}</h1>
        <button className="sound" onClick={say} aria-label={`朗读 ${card.word}`}>{card.phonetic ? `/${card.phonetic}/` : '朗读'}</button>

        {step.name === 'front' && hint && <p className="example" lang="en">{card.example}</p>}
        {step.name === 'choice' && (
          <div className="choices">
            <p className="muted">选一个你觉得最像的，帮助加深印象</p>
            {step.options.map((o, i) => (
              <button key={i} disabled={step.picked !== null} onClick={() => pick(i)}
                className={step.picked === null ? '' : o.right ? 'right' : i === step.picked ? 'wrong' : ''}>
                {o.text}{step.picked !== null && (o.right ? '（正确）' : i === step.picked ? '（你选的）' : '')}
              </button>
            ))}
          </div>
        )}
        {(step.name === 'check' || step.name === 'learn') && (
          <div className="detail">
            <p className="meaning">{card.meaning}</p>
            {card.example && <p className="example" lang="en">{card.example}</p>}
            {isDifficult(card) && <p className="reminder">这个词最近总忘。换个学法：写一句和自己有关的例句，比多刷几遍管用。</p>}
            <button className="link" onClick={() => setEditing(true)}>{card.example ? '修改释义或例句' : '修改释义，或加一句例句'}</button>
          </div>
        )}
      </section>

      <footer className="answers">
        {step.name === 'front' && card.example && !hint && <button className="link" onClick={() => setHint(true)}>看例句提示（这次按没记住算）</button>}
        {step.name === 'check' && step.grade === Rating.Good && current.first && <button className="link" onClick={() => grade(Rating.Easy)}>太简单，很久以后再见</button>}
        <div className="three">
          {step.name === 'front' && (hint ? <button className="primary" onClick={forgot}>看释义</button> : (
            <>
              <button className="primary" onClick={() => claim(Rating.Good)}>认识</button>
              <button onClick={() => claim(Rating.Hard)}>模糊</button>
              <button onClick={forgot}>不认识</button>
            </>
          ))}
          {step.name === 'check' && (
            <>
              <button className="primary" onClick={() => grade(step.grade)}>想对了</button>
              <button onClick={() => grade(Rating.Again)}>想错了</button>
            </>
          )}
          {step.name === 'choice' && step.picked !== null && <button className="primary" onClick={learn}>看详细释义</button>}
          {step.name === 'learn' && <button className="primary" onClick={front}>记住了，下一个</button>}
        </div>
        <p className="keys">键盘：{KEY_HELP[step.name]}，R 朗读，Z 撤销</p>
      </footer>
      {editing && <Editor card={card} onSave={saveCard} onClose={() => setEditing(false)} />}
    </main>
  );
}

function Summary({ group, cards, undo, finish, spell }) {
  const rows = Object.entries(group.summary).map(([id, s]) => ({ card: cards.get(id), ...s })).sort((a, b) => b.wrong - a.wrong);
  const open = new Set(group.engine.items.filter((x) => x.status !== 'completed').map((x) => x.id));
  const when = (c) => { const n = open.has(c.id) ? 1 : c.dueDay - group.day; return n === 1 ? '明天' : `${n} 天后`; };
  return (
    <main className="page">
      <header className="bar"><span /><h1>这组学完了</h1><button className="link" disabled={!group.undo} onClick={undo}>撤销</button></header>
      <ul className="words">
        {rows.map(({ card, wrong }) => (
          <li key={card.id}><div><b>{card.word}</b><span>{card.meaning.split('\n')[0]}</span><small>{wrong > 0 && `忘了 ${wrong} 次，`}{when(card)}再见</small></div></li>
        ))}
      </ul>
      <div className="three sticky"><button className="primary" onClick={finish}>完成</button><button onClick={spell}>拼写这组词</button></div>
    </main>
  );
}
