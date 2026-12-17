import Icon, { IconButton } from './Icon.jsx';
import { useUI } from './ui.js';

const PAGES = [['home', '今日', 'today'], ['books', '词书', 'shelf'], ['records', '记录', 'chart']];

function Nav({ className, size }) {
  const { page, go } = useUI();
  return (
    <nav className={className} aria-label="主导航">
      {PAGES.map(([id, label, icon]) => {
        const on = page === id || (id === 'books' && ['words', 'import'].includes(page));
        return <button type="button" key={id} className={on ? 'sel' : ''} aria-current={on ? 'page' : undefined} onClick={() => go(id)}><Icon name={icon} size={size} />{label}</button>;
      })}
    </nav>
  );
}
export function Logo() {
  return (
    <>
      <span className="brandMark"><svg width="35" height="33" viewBox="0 0 36 34" aria-hidden="true">
        <path d="M1 6Q10 6 16.8 13V31Q10 24 1 24ZM35 6Q26 6 19.2 13V31Q26 24 35 24Z" fill="currentColor" />
        <path d="M6 2Q13 2 17 7V10Q11 5 6 5ZM30 2Q23 2 19 7V10Q25 5 30 5Z" fill="currentColor" opacity=".68" />
        <path d="M23 10L28 8V22l-2.5-1.2L23 24Z" fill="var(--ribbon)" />
      </svg></span>
      <strong>背单词</strong>
    </>
  );
}
export function TopBar() {
  const { go, openThemes, page } = useUI();
  return (
    <header className="top"><div className="max flex">
      <button type="button" className="brand" onClick={() => go('home')} aria-label="背单词，返回今日"><Logo /></button>
      <Nav className="wideNav" size={18} />
      <div className="flex tools">
        <button type="button" className={`fav ${page === 'favorites' ? 'on' : ''}`} onClick={() => go('favorites')} aria-label="收藏的单词"><Icon name="save" /><span>收藏</span></button>
        <i />
        <IconButton icon="palette" label="更换外观" onClick={openThemes} />
        <IconButton icon="gear" label="设置" className={page === 'settings' ? 'on' : ''} onClick={() => go('settings')} />
      </div>
    </div></header>
  );
}
export const MobileNav = () => <Nav className="mobileNav" size={21} />;
