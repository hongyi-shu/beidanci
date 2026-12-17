import { createRoot } from 'react-dom/client';
import './styles/selected.css';
import './styles/app.css';
import './styles/more.css';
import './themes/plates/style.css';
import './themes/wild/style.css';
import './themes/blank/style.css';
import './themes/tide/style.css';
import App from './App.jsx';
import { isNative } from './lib/native.js';

if (import.meta.env.PROD && 'serviceWorker' in navigator && !isNative()) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
    const warm = () => reg.active?.postMessage('warm'); // 空闲时缓存其余外观，断网也能切换
    (window.requestIdleCallback ?? setTimeout)(() => setTimeout(warm, 5000));
  }).catch((e) => console.warn('离线功能未启用', e));
}

createRoot(document.getElementById('root')).render(<App />);
