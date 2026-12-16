// 把用户的文本 / CSV 解析成行，再映射成单词。纯函数，便于测试。
export const FIELDS = { word: '单词', phonetic: '音标', meaning: '释义', example: '例句', skip: '忽略' };
const CJK = /[\u3400-\u9fff]/;
const HEADERS = {
  word: /^(word|words|term|english|单词|词组|英文|英语|词汇|拼写)$/i,
  phonetic: /^(phonetic|ipa|pronunciation|音标|发音)$/i,
  meaning: /^(meaning|translation|definition|chinese|释义|中文|翻译|意思|解释|含义)$/i,
  example: /^(example|sentence|examples|例句|例子)$/i,
};

/** 优先按 UTF-8 解码，失败则按国标编码（Windows 记事本、Excel 导出的 CSV 常见） */
export function decodeText(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('gb18030').decode(bytes); }
}

function parseDelimited(text, sep) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell); rows.push(row);
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

/** “abandon v. 放弃”“give up 放弃”：在词性或第一个中文处断开 */
function splitPlainLine(line) {
  const s = line.trim().replace(/^\d+\s*[.、)]\s*/, '');
  const bracket = s.match(/^([^[/]+?)\s*(\[[^\]]+\]|\/[^/]+\/)\s*(.*)$/);
  if (bracket) return [bracket[1].trim(), bracket[2].replace(/^[[/]|[\]/]$/g, ''), bracket[3].trim()];
  const pos = s.search(/\s(?:n|v|vt|vi|adj|adv|a|ad|prep|conj|pron|int|num|art|phr)\.(?=\s|[\u3400-\u9fff&/])/i);
  const cjk = s.search(/[（(【]?[\u3400-\u9fff]/);
  const cut = [pos, cjk].filter((x) => x > 0).sort((a, b) => a - b)[0];
  return cut ? [s.slice(0, cut).replace(/[\s:：\-–—=,，]+$/, ''), '', s.slice(cut).trim()] : [s, '', ''];
}

/** 返回 { rows, columns }，columns 是对每一列用途的猜测 */
export function parseTable(input) {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!text) return { rows: [], columns: [] };
  const lines = text.split('\n').filter((x) => x.trim());
  const share = (sep) => lines.filter((l) => l.includes(sep)).length / lines.length;
  const csvHeader = lines[0].split(',').filter((x) => Object.values(HEADERS).some((re) => re.test(x.trim().replace(/^"|"$/g, '')))).length >= 2;
  const sep = share('\t') > 0.5 ? '\t' : csvHeader || share(',') > 0.5 ? ',' : null;
  if (!sep) {
    const rows = lines.map(splitPlainLine);
    if (HEADERS.word.test(rows[0][0]) && rows.length > 1) rows.shift();
    return { rows, columns: ['word', 'phonetic', 'meaning'] };
  }
  const rows = parseDelimited(text, sep);
  const width = Math.max(...rows.map((r) => r.length));
  const guess = (cell) => Object.keys(HEADERS).find((k) => HEADERS[k].test(cell ?? ''));
  const head = Array.from({ length: width }, (_, i) => guess(rows[0][i]));
  if (head.includes('word')) {
    rows.shift();
    return { rows, columns: head.map((x) => x ?? 'skip') };
  }
  const used = new Set();
  const columns = Array.from({ length: width }, (_, i) => {
    const cells = rows.slice(0, 50).map((r) => r[i] ?? '').filter(Boolean);
    const most = (f) => cells.length > 0 && cells.filter(f).length > cells.length / 2;
    let kind = 'skip';
    if (most((c) => /^[[/].*[\]/]$/.test(c) || /[əɪʊɔæʌθðʃʒŋɑɛˈˌ]/.test(c))) kind = 'phonetic';
    else if (most((c) => /[A-Za-z]/.test(c) && !CJK.test(c) && c.split(/\s+/).length <= 5)) kind = 'word';
    else if (most((c) => CJK.test(c) && !/[A-Za-z]+\s+[A-Za-z]+\s+[A-Za-z]+/.test(c))) kind = 'meaning';
    else if (most((c) => /[A-Za-z]+\s+[A-Za-z]+\s+[A-Za-z]+/.test(c))) kind = 'example';
    if (used.has(kind)) kind = 'skip';
    used.add(kind);
    return kind;
  });
  if (!columns.includes('word')) columns[0] = 'word';
  return { rows, columns };
}

export const wordKey = (word) => word.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

export function toEntries({ rows, columns }) {
  const at = (r, f) => { const i = columns.indexOf(f); return i < 0 ? '' : (r[i] ?? '').trim(); };
  return rows.map((r) => ({
    word: at(r, 'word').replace(/\s+/g, ' '),
    phonetic: at(r, 'phonetic').replace(/^[[/]|[\]/]$/g, ''),
    meaning: at(r, 'meaning'),
    example: at(r, 'example'),
  }));
}

/** 合并重复的词：不同的释义都保留 */
export function mergeDuplicates(entries) {
  const seen = new Map();
  let merged = 0;
  for (const e of entries) {
    const key = wordKey(e.word);
    if (!key) continue;
    const old = seen.get(key);
    if (!old) { seen.set(key, { ...e }); continue; }
    merged++;
    if (e.meaning && !old.meaning.split('\n').includes(e.meaning)) old.meaning = [old.meaning, e.meaning].filter(Boolean).join('\n');
    old.example ||= e.example;
    old.phonetic ||= e.phonetic;
  }
  return { list: [...seen.values()], merged };
}
