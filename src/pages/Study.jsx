import { useEffect, useMemo, useRef, useState } from 'react';
import { answerCard, currentCard, makeChoices, undoAnswer } from '../lib/study.js';
import { isDifficult, Rating } from '../scheduler/memory.js';
import { commonMeanings } from '../lib/dict.js';
import { hush } from '../lib/speech.js';
import { parseExample } from '../lib/text.js';
import { sheetOpen } from '../components/Sheet.jsx';
import { useUI } from '../components/ui.js';
import Editor from './Editor.jsx';
import Spell from './Spell.jsx';
import Summary from './Summary.jsx';

// 流程：front 自己回忆 → check 核对释义；不认识 → choice 四选一（可关）→ learn 看释义。
// “不认识”在点下时就已存盘，后面的四选一不影响评分。
// 所有作答状态都在这个组件里；外观组件只负责显示，中途更换不会丢失任何东西。
export default function Study({ data, apply, finish, home, run, saveCard }) {
  const { theme, night, say } = useUI();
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

  useEffect(() => {
    commonMeanings().then((c) => setCommon(c.map(([word, meaning]) => ({ word, meaning })))).catch(() => {});
    return hush;
  }, []);
  // 只在翻到新词时自动朗读；更换外观不会触发
  useEffect(() => { if (card && step.name === 'front' && settings.autoSpeak) say(card.word); }, [turn, step.name]);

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

  const picked = step.name === 'choice' ? step.picked : null;
  const actions = {
    front: hint
      ? [{ id: 'see', label: '看释义', key: ' ', main: true, on: forgot }]
      : [{ id: 'know', label: '认识', icon: 'check', key: '1', main: true, on: () => claim(Rating.Good) }, { id: 'fuzzy', label: '模糊', icon: 'maybe', key: '2', on: () => claim(Rating.Hard) }, { id: 'no', label: '不认识', icon: 'close', key: '3', on: forgot }],
    check: [{ id: 'yes', label: '想对了', icon: 'check', key: '1', main: true, on: () => grade(step.grade) }, { id: 'wrong', label: '想错了', icon: 'close', key: '2', on: () => grade(Rating.Again) }],
    choice: picked === null ? [] : [{ id: 'more', label: '看详细释义', key: ' ', main: true, on: learn }],
    learn: [{ id: 'next', label: '记住了，下一个', key: ' ', main: true, on: front }],
  }[step.name];

  useEffect(() => {
    if (spelling || !card) return undefined;
    const onKey = (e) => {
      if (sheetOpen() || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      // 用 Tab 选中了某个按钮时，空格应当按下那个按钮
      if (e.key === ' ' && e.target.matches?.('button:focus-visible')) return;
      const k = e.key.toLowerCase();
      let f = k === 'z' ? undo : k === 'r' ? () => say(card.word) : actions.find((a) => a.key === k)?.on;
      if (!f && step.name === 'check' && k === ' ') f = actions[0].on;
      if (!f && step.name === 'front' && hint && k === '3') f = forgot;
      if (!f && step.name === 'choice' && picked === null && /^[1-4]$/.test(k)) f = () => pick(+k - 1);
      if (f) { e.preventDefault(); f(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (spelling) return <Spell words={Object.keys(group.summary).map((id) => cards.get(id))} day={group.day} run={run} exit={() => setSpelling(false)} done={finish} />;
  if (!card) return <Summary group={group} cards={cards} undo={undo} finish={finish} exit={home} spell={() => setSpelling(true)} />;

  const items = group.engine.items;
  const study = {
    card, turn, phase: step.name, hint, options: step.options, picked, pick, actions,
    open: step.name === 'check' || step.name === 'learn',
    done: items.filter((x) => x.status !== 'pending').length, total: items.length,
    scene: [...items[0].id].reduce((n, c) => n + c.charCodeAt(0), 0), // 同一组内不变，用来选背景
    label: group.kind === 'new' ? '学新词' : '到期复习',
    canUndo: !!group.undo, undo, exit: home, say: () => say(card.word), edit: () => setEditing(true), difficult: isDifficult(card),
    showHint: step.name === 'front' && !hint && parseExample(card.example)?.en ? () => setHint(true) : null,
    tooEasy: step.name === 'check' && step.grade === Rating.Good && current.first ? () => grade(Rating.Easy) : null,
  };
  return (
    <>
      <theme.Study study={study} night={night} />
      {editing && <Editor card={card} onSave={saveCard} onClose={() => setEditing(false)} />}
    </>
  );
}
