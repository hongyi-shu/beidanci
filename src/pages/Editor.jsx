import { useState } from 'react';
import Sheet from '../components/Sheet.jsx';

export default function Editor({ card, onSave, onClose }) {
  const [v, setV] = useState({ phonetic: card.phonetic, meaning: card.meaning, example: card.example });
  const field = (k, label, rows) => (
    <label className="lineInput">{label}<textarea rows={rows} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>
  );
  const save = async (e) => {
    e.preventDefault();
    const clean = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]));
    if (await onSave({ ...card, ...clean })) onClose();
  };
  return (
    <Sheet title={card.word} onClose={onClose}>
      <form className="editor" onSubmit={save}>
        {field('phonetic', '音标', 1)}{field('meaning', '释义', 4)}{field('example', '例句（译文可以写在下一行）', 3)}
        <div className="acts"><button type="button" className="btn secondary" onClick={onClose}>取消</button><button className="btn primary" disabled={!v.meaning.trim()}>保存修改</button></div>
      </form>
    </Sheet>
  );
}
