// 把用户写的释义、例句整理成界面需要的结构。只影响显示，不改动存储内容。
const CJK = /[\u3400-\u9fff]/;
const POS = /^(?:\d+[.、]\s*)?((?:n|v|vt|vi|adj|adv|a|ad|prep|conj|pron|int|num|art|aux|phr|suf|pref|abbr|pl)\.(?:\s*[&/]\s*(?:n|v|vt|vi|adj|adv|a|ad)\.)*)\s*(.+)$/i;

export function parseSenses(meaning) {
  return meaning.split('\n').map((x) => x.trim()).filter(Boolean).map((line) => {
    const m = line.match(POS);
    return m ? { pos: m[1], zh: m[2] } : { pos: '', zh: line };
  });
}

/** 例句里常把译文写在同一行或下一行，分开显示 */
export function parseExample(example) {
  const en = [], zh = [];
  for (const line of (example ?? '').split('\n').map((x) => x.trim()).filter(Boolean)) {
    const at = line.search(CJK);
    if (at < 0) en.push(line);
    else if (at === 0 || !/[A-Za-z]/.test(line.slice(0, at))) zh.push(line);
    else { en.push(line.slice(0, at).replace(/[\s（(【“"]+$/, '')); zh.push(line.slice(at).replace(/[）)】]+$/, '')); }
  }
  return en.length || zh.length ? { en: en.join(' '), zh: zh.join('') } : null;
}

const IRREGULAR = { give: 'ga?i?ve[ns]?|giving', take: 'ta?o?o?ke?[ns]?|taking', get: 'g[eo]t(?:s|ten|ting)?', make: 'ma(?:ke|kes|de|king)', go: 'go(?:es|ne|ing)?|went', come: 'c[ao]m(?:e|es|ing)', run: 'r[au]n(?:s|ning)?', set: 'set(?:s|ting)?', put: 'put(?:s|ting)?', break: 'br(?:eak|eaks|oke|oken|eaking)', bring: 'br(?:ing|ings|ought|inging)' };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 返回 [前文, 命中的词, 后文]，能认出常见词形变化 */
export function splitAround(text, word) {
  const parts = word.toLowerCase().split(/\s+/).map((p) => {
    if (IRREGULAR[p]) return `(?:${IRREGULAR[p]})`;
    return p.length < 4 ? esc(p) : `${esc(p.replace(/(?:e|y)$/, ''))}[a-z]*`;
  });
  const m = text.match(new RegExp(`(?<![A-Za-z])${parts.join('\\s+')}(?![A-Za-z])`, 'i'));
  return m ? [text.slice(0, m.index), m[0], text.slice(m.index + m[0].length)] : [text, '', ''];
}
export const longest = (word) => Math.max(...word.split(/\s+/).map((x) => x.length));
export const firstLine = (meaning) => meaning.split('\n')[0];

/** 从词书名得出封面文字 */
export function coverText(name) {
  const known = [[/雅思|ielts/i, 'IELTS'], [/托福|toefl/i, 'TOEFL'], [/六级|cet-?6/i, 'CET-6'], [/四级|cet-?4/i, 'CET-4'], [/\bgre\b/i, 'GRE'], [/gmat/i, 'GMAT'], [/计算机|编程|程序|代码|\bcode\b/i, 'CODE']];
  const hit = known.find(([re]) => re.test(name));
  if (hit) return hit[1];
  const latin = name.match(/[A-Za-z][A-Za-z0-9-]{1,7}(?![A-Za-z])/);
  if (latin) return latin[0].toUpperCase();
  return name.replace(/[^\u3400-\u9fffA-Za-z0-9]/g, '').slice(0, 4) || 'WORDS';
}
