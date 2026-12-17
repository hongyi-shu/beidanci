// 外观选择的首屏缓存。正式记录在设置里，这里只为打开时不闪色。
const KEY = 'beidanci-look';
export function readLook() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}
export function writeLook(look) {
  try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* 隐私模式下可能不可用，忽略 */ }
}
