import { useId } from 'react';

/** 近 7 天学习曲线。点日期或数据点查看当天 */
export function WeekChart({ week, selected = 6, onPick, full = false }) {
  const id = useId().replace(/\W/g, '');
  const v = week.map((d) => d.total), top = Math.max(...v), m = Math.max(10, top) * 1.1;
  const x = (i) => 14 + 52 * i, y = (i) => +(88 - (66 * v[i]) / m).toFixed(2);
  let d = `M${x(0)} ${y(0)}`;
  for (let i = 1; i < v.length; i++) { const a = x(i) - 26; d += `C${a},${y(i - 1)} ${a},${y(i)} ${x(i)},${y(i)}`; }
  return (
    <div className={`chart ${full ? 'bigchart' : ''}`}>
      <svg className="curve" viewBox="0 0 340 96" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".28" /><stop offset="1" stopColor="currentColor" stopOpacity=".005" /></linearGradient></defs>
        {[25, 55, 85].map((a) => <path key={a} d={`M14 ${a}H326`} stroke="currentColor" strokeDasharray="3 4" opacity=".17" />)}
        <path d={`${d}V94H14Z`} fill={`url(#${id})`} />
        <path d={d} fill="none" strokeWidth={full ? 3 : 2.6} stroke="currentColor" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="points">
        {week.map((p, i) => (
          <button type="button" key={p.day} onClick={() => onPick(i)} style={{ left: `${x(i) / 3.4}%`, '--y': `${y(i) / 0.96}%` }}
            className={`dataPoint ${i === selected ? 'current' : ''} ${top > 0 && v.indexOf(top) === i ? 'peak' : ''}`}
            aria-pressed={full ? i === selected : undefined} aria-label={`${p.date}，学习 ${p.total} 词`}>
            <i /><b>{p.total}</b><span>{p.isToday ? '今天' : p.short}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** 刻度进度环 */
export function Gauge({ ratio, label = '今日进度' }) {
  return (
    <div className="gauge" role="img" aria-label={`${label} ${Math.round(ratio * 100)}%`}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M100 6v${i % 5 === 0 ? 17 : 12}`} strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${i * 6} 100 100)`} stroke={i < Math.round(ratio * 60) ? 'var(--accent)' : 'var(--line)'} />)}
      </svg>
      <div aria-hidden="true"><b>{Math.round(ratio * 100)}<small>%</small></b><span>{label}</span></div>
    </div>
  );
}
