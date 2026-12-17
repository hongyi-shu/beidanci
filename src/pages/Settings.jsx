import { useEffect, useRef, useState } from 'react';
import * as store from '../lib/store.js';
import { isNative, saveBackup } from '../lib/native.js';
import Sheet from '../components/Sheet.jsx';
import { ThemeGrid } from '../themes/Picker.jsx';

export default function Settings({ data, run, reload, saveSettings, at }) {
  const { settings: s, lastBackup } = data;
  const [pending, setPending] = useState(null);
  const [note, setNote] = useState('');
  const [credits, setCredits] = useState('');
  const showCredits = () => run(async () => setCredits(await (await fetch(`${import.meta.env.BASE_URL}CREDITS.txt`)).text()));
  const backupRef = useRef(null);
  useEffect(() => { if (at === 'backup') backupRef.current.scrollIntoView(); }, [at]);

  const number = (key, label, min, max, unit) => {
    const save = (e) => {
      const n = Math.round(Number(e.target.value));
      const v = e.target.value === '' || !Number.isFinite(n) ? s[key] : Math.min(max, Math.max(min, n));
      e.target.value = v;
      if (v !== s[key]) saveSettings({ [key]: v });
    };
    return <label className="optionLine">{label}<span className="numberBox"><input type="number" inputMode="numeric" min={min} max={max} defaultValue={s[key]} key={s[key]} onBlur={save} />{unit}</span></label>;
  };
  const select = (key, label, options) => (
    <label className="optionLine">{label}
      <select value={s[key]} onChange={(e) => saveSettings({ [key]: options.find(([v]) => String(v) === e.target.value)[0] })}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
  const toggle = (key, label) => (
    <button type="button" role="switch" aria-checked={s[key]} className="optionLine" onClick={() => saveSettings({ [key]: !s[key] })}><span>{label}</span><i className={`toggle ${s[key] ? 'on' : ''}`} /></button>
  );

  const backup = () => run(async () => {
    const d = await store.exportBackup();
    const now = new Date(), pad = (n) => String(n).padStart(2, '0');
    const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const clock = isNative() ? `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}` : '';
    const name = `背单词备份-${date}${clock}.json`, text = JSON.stringify(d);
    const file = new File([text], name, { type: 'application/json' });
    // 手机上用系统的分享面板，可以直接存到“文件”或网盘；不支持时改为下载
    const phone = window.matchMedia('(pointer: coarse)').matches;
    let done = '备份文件已导出。放到网盘或 U 盘里更保险。';
    if (isNative()) {
      const how = await saveBackup(name, text);
      if (!how) throw new Error('备份没有保存成功，请在分享面板里选一个应用');
      done = how === 'saved' ? `备份已存到手机的 Documents（文档）文件夹：${name}` : '备份已分享出去。';
    } else if (phone && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); }
      catch (e) { if (e.name === 'AbortError') return; throw new Error('没能打开分享面板，请再点一次备份'); }
    } else {
      const url = URL.createObjectURL(file);
      Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    await store.setMeta('lastBackup', Date.now());
    await reload();
    setNote(done);
  });
  const choose = (file) => file && run(async () => {
    setNote('');
    let d;
    try { d = JSON.parse(await file.text()); } catch { throw new Error('这个文件不是有效的备份'); }
    setPending({ d, counts: store.checkBackup(d) });
  });
  const restore = () => run(async () => {
    await store.restoreBackup(pending.d);
    await reload();
    setPending(null); setNote('已从备份恢复。');
  });

  return (
    <div className="subpage listpage settingsPage">
      <div className="flex subTitle"><h1>设置</h1></div>
      <section className="block"><h2>外观</h2><ThemeGrid /></section>
      <section className="block"><h2>每天学多少</h2>
        {number('maxNew', '新词最多', 0, 500, '个')}{number('maxReviews', '复习最多', 10, 2000, '个')}{number('minutes', '时间大约', 5, 300, '分钟')}{number('groupSize', '每组', 5, 50, '个')}
        <p className="quiet">复习多或时间不够时，会自动少学新词。</p>
      </section>
      <section className="block"><h2>怎么学</h2>
        {select('retention', '记忆目标', [[0.85, '日常积累（85%）'], [0.9, '重点掌握（90%）']])}
        {select('order', '新词顺序', [['book', '按词书顺序'], ['random', '打乱']])}
        {toggle('choices', '不认识时用四选一帮助学习')}{toggle('autoSpeak', '自动朗读')}
        {select('accent', '口音', [['en-US', '美式'], ['en-GB', '英式']])}
      </section>
      <section className="block" ref={backupRef}><h2>备份</h2>
        <p className="quiet">{isNative() ? '词书和学习记录只保存在这台手机里，卸载 App 或清除它的数据会一起删掉。' : '词书和学习记录只保存在这台设备的浏览器里，清理浏览器数据会一起删掉。'}{lastBackup ? `上次备份：${new Date(lastBackup).toLocaleDateString('zh-CN')}。` : '还没有备份过。'}</p>
        <div className="acts">
          <button type="button" className="btn primary" onClick={backup}>导出备份</button>
          <label className="btn secondary filePick">从备份恢复<input type="file" accept={isNative() ? undefined : '.json,application/json'} onChange={(e) => { choose(e.target.files[0]); e.target.value = ''; }} /></label>
        </div>
        {note && <p role="status" className="quiet">{note}</p>}
      </section>
      <p className="quiet credits">词典数据来自 ECDICT，复习间隔使用 FSRS-6。“画页”的插画来自 Word Atlas（词光），按 CC BY 4.0 使用，有压缩；“山野”的照片来自 Unsplash。<button type="button" className="textLink" onClick={showCredits}>完整致谢与许可</button></p>
      {credits && <Sheet title="致谢与许可" onClose={() => setCredits('')}><p className="quiet creditText">{credits}</p></Sheet>}
      {pending && (
        <Sheet title="从备份恢复？" onClose={() => setPending(null)}>
          <p className="quiet">备份里有 {pending.counts.books} 本词书、{pending.counts.cards} 个单词、{pending.counts.logs} 条学习记录。恢复会替换现在的全部数据，无法撤销。</p>
          <div className="acts"><button type="button" className="btn secondary" onClick={() => setPending(null)}>取消</button><button type="button" className="btn danger" onClick={restore}>替换并恢复</button></div>
        </Sheet>
      )}
    </div>
  );
}
