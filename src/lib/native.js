// 安卓安装包里才会用到的原生功能。网页版不会下载这些模块。
export const isNative = () => window.Capacitor?.isNativePlatform?.() ?? false;

/** 内置网页组件不支持网页朗读，改用系统的文字转语音 */
export async function nativeSpeak(text, lang) {
  const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
  await TextToSpeech.stop().catch(() => {});
  await TextToSpeech.speak({ text, lang, rate: 0.92 });
}
export const nativeHush = () => import('@capacitor-community/text-to-speech').then(({ TextToSpeech }) => TextToSpeech.stop()).catch(() => {});

/**
 * 先存进手机的“文档”文件夹，卸载后也还在；再打开分享面板，方便另存到网盘。
 * 返回 'saved' 已存到文档，'shared' 没能存到文档但已分享出去，null 表示都没有成功。
 */
export async function saveBackup(name, text) {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const write = (directory) => Filesystem.writeFile({ path: name, data: text, directory, encoding: Encoding.UTF8 });
  const saved = await write(Directory.Documents).then(() => true, (e) => { console.warn('没能存到文档文件夹', e); return false; });
  const { uri } = await write(Directory.Cache);
  // 取消分享时系统不一定报错，所以看有没有真的选中某个应用
  const shared = await Share.share({ title: name, files: [uri], dialogTitle: '再存一份到…' }).then((r) => !!r.activityType, () => false);
  return saved ? 'saved' : shared ? 'shared' : null;
}

/** 返回键。handler 返回 false 时退到后台 */
export async function onBackButton(handler) {
  const { App } = await import('@capacitor/app');
  const sub = await App.addListener('backButton', () => { if (handler() === false) App.minimizeApp(); });
  return () => sub.remove();
}
let look;
/** 状态栏底色跟随外观，图标选看得清的深浅 */
export async function setBars(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const { registerPlugin, SystemBars, SystemBarsStyle } = await import('@capacitor/core');
  look ??= registerPlugin('Look');
  await SystemBars.setStyle({ style: r * 0.3 + g * 0.6 + b * 0.1 < 140 ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  await look.setColor({ color }); // 上一步会把底色重置成系统默认，所以放在后面
}
