const PATHS = {
  today: 'M3 19h18M2 15h20M6 15a6 6 0 1 1 12 0M12 3v2M4 6l1.7 1.7M20 6l-1.7 1.7',
  book: 'M12 6c-4-3-7-2-10-2v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3 0-6-1-10 2v14',
  shelf: 'M3 4h4v16H3zM10 4h3v16h-3zM15 5l3-1 4 15-3 1z',
  chart: 'M4 20v-8m6 8V4m6 16V8m5 12H2',
  gear: 'M10 3l.5-1h3L15 5l2 .8 2.7-.4 1.7 2.8-1.9 2.5v2.6l1.9 2.5-1.7 2.8-2.7-.4-2 .8-1.5 3h-3L9 19l-2-.8-2.7.4-1.7-2.8 1.9-2.5v-2.6L2.6 8.2l1.7-2.8 2.7.4L9 5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M19 19l-1.4-1.4M5 19l1.4-1.4M19 5l-1.4 1.4M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon: 'M20.6 14A9.1 9.1 0 0 1 10 3a9.1 9.1 0 1 0 10.6 11Z',
  calendar: 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM7 3v4m10-4v4M3 10h18M8 14h2m4 0h2M8 17h2',
  play: 'M7 5q0-2 2-1l11 7q1.4 1 0 2L9 20q-2 1-2-1Z',
  switch: 'M4 7h16l-4-4M20 17H4l4 4',
  voice: 'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14',
  undo: 'M3 10l5-5M3 10l5 5M3 10h12a6 6 0 0 1 0 12h-3',
  close: 'M6 6l12 12M6 18L18 6',
  back: 'M15 5l-7 7 7 7',
  check: 'M4.5 12.5l5 5 10-11',
  maybe: 'M3 13q4-6 9-1t9-1',
  file: 'M4 17v3h16v-3M12 16V4m-5 5 5-5 5 5',
  save: 'M5 4Q5 3 6 3H18Q19 3 19 4V21l-7-5-7 5Z',
  bulb: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9H9Zm1 4h4',
  plus: 'M4 12h16M12 4v16',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  palette: 'M12 2a10 10 0 1 0 0 20c3 0 4-2 3-4s0-3 2-3q5 0 5-4a10 10 0 0 0-10-9M6 12h1m1-4h1m4-2h1m3 4h1',
  keyboard: 'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1M5 9h.5m4 0h.5m4 0h.5m4 0h.5M5 12h.5m4 0h.5m4 0h.5m4 0h.5M8 15.5h8',
  edit: 'M4 20h4L20 8l-4-4L4 16zM14 6l4 4M12 20h9',
  wave: 'M2 9q3-3 6 0t7 0 7 0M2 15q3-3 6 0t7 0 7 0',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  star: 'M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1L6.1 21l1.1-6.5-4.7-4.6L9 9Z',
};
export default function Icon({ name, size = 19, fill = false }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
export function IconButton({ icon, label, className = '', size = 20, fill, ...rest }) {
  return <button type="button" className={`ic ${className}`} aria-label={label} title={label} {...rest}><Icon name={icon} size={size} fill={fill} /></button>;
}
