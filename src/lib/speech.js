import { isNative, nativeHush, nativeSpeak } from './native.js';

/** onState(true/false) 用来显示正在朗读；onFail 在读不出来时调用 */
export function speak(text, accent = 'en-US', onState = () => {}, onFail = () => {}) {
  if (isNative()) {
    onState(true);
    nativeSpeak(text, accent).catch((e) => { console.warn('朗读失败', e); onFail(); }).finally(() => onState(false));
    return;
  }
  const synth = window.speechSynthesis;
  if (!synth) { onFail(); return; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = accent;
  const voices = synth.getVoices().map((v) => [v, v.lang.replace('_', '-')]);
  const voice = voices.find(([, l]) => l === accent) ?? voices.find(([, l]) => l.startsWith('en'));
  if (voice) u.voice = voice[0];
  u.rate = 0.92;
  u.onstart = () => onState(true);
  u.onend = () => onState(false);
  u.onerror = () => onState(false);
  synth.speak(u);
}
export const hush = () => (isNative() ? nativeHush() : window.speechSynthesis?.cancel());
