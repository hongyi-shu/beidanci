export function speak(text, accent = 'en-US') {
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = accent;
  const voices = synth.getVoices().map((v) => [v, v.lang.replace('_', '-')]);
  const voice = voices.find(([, l]) => l === accent) ?? voices.find(([, l]) => l.startsWith('en'));
  if (voice) u.voice = voice[0];
  u.rate = 0.92;
  synth.speak(u);
}
