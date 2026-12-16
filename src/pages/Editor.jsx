import { useEffect, useRef, useState } from 'react';

export default function Editor({ card, onSave, onClose }) {
  const ref = useRef(null);
  const [v, setV] = useState({ phonetic: card.phonetic, meaning: card.meaning, example: card.example });
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  const field = (k, label, rows) => (
    <label>{label}<textarea rows={rows} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>
  );
  const save = async (e) => {
    e.preventDefault();
    const clean = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]));
    if (await onSave({ ...card, ...clean })) ref.current.close();
  };
  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={save}>
        <h2>{card.word}</h2>
        {field('phonetic', '音标', 1)}
        {field('meaning', '释义', 4)}
        {field('example', '例句', 3)}
        <div className="row end">
          <button type="button" onClick={() => ref.current.close()}>取消</button>
          <button className="primary" disabled={!v.meaning.trim()}>保存修改</button>
        </div>
      </form>
    </dialog>
  );
}
