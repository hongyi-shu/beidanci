import Icon, { IconButton } from '../components/Icon.jsx';
import { firstLine } from '../lib/text.js';
import { useUI } from '../components/ui.js';

export default function Summary({ group, cards, undo, finish, exit, spell }) {
  const { openThemes } = useUI();
  const rows = Object.entries(group.summary).map(([id, s]) => ({ card: cards.get(id), ...s })).sort((a, b) => b.wrong - a.wrong);
  const open = new Set(group.engine.items.filter((x) => x.status !== 'completed').map((x) => x.id));
  const when = (c) => { const n = open.has(c.id) ? 1 : c.dueDay - group.day; return n === 1 ? '明天再见' : `${n} 天后再见`; };
  const ok = rows.filter((r) => !r.wrong).length;
  return (
    <div className="summary subpage">
      <div className="flex"><span className="doneIcon"><Icon name="check" size={27} /></span><div><h1>这组学完了</h1><p className="quiet">{ok} 个一次记住{rows.length > ok && `，${rows.length - ok} 个忘过`}</p></div>
        <div className="flex toolset sumTools"><IconButton icon="undo" label="撤销上一次" disabled={!group.undo} onClick={undo} /><IconButton icon="palette" label="更换外观" onClick={openThemes} /><IconButton icon="close" label="先回首页" onClick={exit} /></div>
      </div>
      <div className="block sumlist">
        {rows.map(({ card, wrong }) => (
          <div className="sumrow" key={card.id}>
            <div className="sumword"><strong lang="en">{card.word}</strong><span>{firstLine(card.meaning)}</span></div>
            <small className={wrong ? 'forgotten' : ''}>{wrong > 0 && <span>忘了 {wrong} 次</span>}<span>{when(card)}</span></small>
          </div>
        ))}
      </div>
      <div className="acts"><button type="button" className="btn primary" onClick={finish}>完成</button><button type="button" className="btn secondary" onClick={spell}><Icon name="keyboard" size={18} />拼写这组词</button></div>
    </div>
  );
}
