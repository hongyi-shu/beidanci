import Icon from '../components/Icon.jsx';
import { Gauge } from '../components/Charts.jsx';
import Sheet from '../components/Sheet.jsx';
import { useUI } from '../components/ui.js';
import { THEMES } from './index.js';

function Thumb({ theme }) {
  return (
    <span className={`thumb thumb-${theme.id}`} data-theme={theme.variant ? theme.id : undefined} aria-hidden="true">
      {theme.variant === 'C' ? <Gauge ratio={0.33} /> : theme.variant ? <span className={`art art${theme.variant}`}><i /></span> : null}
      {theme.id === 'blank' && <b lang="en">word</b>}
    </span>
  );
}
export function ThemeGrid() {
  const { theme, setTheme, night, toggleNight } = useUI();
  const list = (items) => (
    <div className="themeGrid">
      {items.map((t) => (
        <button type="button" key={t.id} role="radio" aria-checked={t.id === theme.id} className={t.id === theme.id ? 'selected' : ''} onClick={() => setTheme(t.id)}>
          <Thumb theme={t} /><b>{t.name}{t.id === theme.id && <Icon name="check" size={16} />}</b>
        </button>
      ))}
    </div>
  );
  return (
    <>
      <div role="radiogroup" aria-label="外观">
        {list(THEMES.filter((t) => t.main))}
        <h3 className="themeMore">更多外观</h3>
        {list(THEMES.filter((t) => !t.main))}
      </div>
      {theme.night && <button type="button" role="switch" aria-checked={night} className="optionLine" onClick={toggleNight}><span>夜间版本</span><i className={`toggle ${night ? 'on' : ''}`} /></button>}
    </>
  );
}
export default function ThemePicker({ onClose }) {
  return <Sheet title="外观" bottom onClose={onClose} className="themeSheet"><ThemeGrid /></Sheet>;
}
