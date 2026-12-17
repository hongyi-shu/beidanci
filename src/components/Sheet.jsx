import { useEffect, useRef } from 'react';
import { IconButton } from './Icon.jsx';

/**
 * 弹窗。用原生 dialog：自动锁定焦点、按 Esc 关闭、关闭后焦点回到原处。
 * 手机上 bottom 为 true 时从底部展开。
 */
export default function Sheet({ title, onClose, bottom = false, children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current, from = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => { if (from?.isConnected) from.focus({ preventScroll: true }); };
  }, []);
  return (
    <dialog ref={ref} className={`panel ${bottom ? 'fromBottom' : ''} ${className}`} aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="panelIn">
        <div className="heading flex"><h2>{title}</h2><IconButton icon="close" label="关闭" onClick={onClose} /></div>
        {children}
      </div>
    </dialog>
  );
}
/** 弹窗打开时，答题快捷键要暂停 */
export const sheetOpen = () => !!document.querySelector('dialog[open]');
