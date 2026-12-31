// 檢查譯本：每種語言嘅鍵、數量、參數都要同繁中一致。node tools/check-i18n.mjs
import '../js/data.js'; import '../js/i18n.js';
import { readFileSync, readdirSync } from 'node:fs';
for (const f of readdirSync(new URL('../js/lang/', import.meta.url))) await import('../js/lang/' + f);
for (const f of readdirSync(new URL('../js/lang2/', import.meta.url))) await import('../js/lang2/' + f);
const { packs, order } = globalThis.Lang, base = packs['zh-Hant'], bad = [];
for (const id of order) {
  const p = packs[id]; if (!p) { bad.push(id + ' missing'); continue; }
  for (const sec of ['ui', 'units', 'skills', 'heroes', 'chapters', 'floors', 'scenes', 'tips', 'lore', 'foes', 'dreams', 'moves', 'evo']) {
    const a = base[sec], b = p[sec];
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[k], y = b[k], at = `${id}.${sec}.${k}`;
      if (x === undefined || y === undefined) bad.push(at + ' key mismatch');
      else if (typeof x !== typeof y || (typeof x === 'function' ? x.length !== y.length : Array.isArray(x) ? x.length !== y.length || y.some(s => !s) : !y)) bad.push(at + ' shape mismatch');
    }
  }
}
// 程式用到嘅 t('key') 都要有
const src = ['main', 'render', 'battle'].map(f => readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')).join('\n') + readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/data-t="(\w+)"/g, "t('$1')");
const used = new Set([...src.matchAll(/\bt\('(\w+)'/g)].map(m => m[1]));
for (const k of used) if (!(k in base.ui)) bad.push(`t('${k}') undefined`);
// 程式碼入面唔應該再有寫死嘅中文（註解除外）
src.split('\n').forEach(l => { const c = l.replace(/<!--.*?-->|(^|\s)\/\/.*$/g, ''); if (/[\u4e00-\u9fff]/.test(c) && !/<title>|<meta|<h1/.test(c)) bad.push('hardcoded: ' + c.trim().slice(0, 90)); });
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`OK: ${order.length} languages, ${Object.keys(base.ui).length} UI strings, ${used.size} used directly`);
