// 砌 _site：抄要上線嘅檔案，填好 sw.js 嘅檔案清單同版本。node tools/stage.mjs
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const out = '_site', items = ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets', 'icons'];
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const i of items) cpSync(i, `${out}/${i}`, { recursive: true });
// 未畫好嘅圖先用現有圖頂住；真圖一放入 assets/ 就會自動用真圖
const STAND_IN = {
  key_wide: 'title_wide', key_tall: 'title', bg_5: 'bg_1', bg_6: 'bg_4', bg_7: 'bg_2', e_lancer: 'e_paladin', e_gunner: 'e_wizard', i_album: 'i_horn', i_seal: 'i_gear',
  st_0: 'title_wide', st_1: 'bg_1', st_2: 'bg_2', st_3: 'bg_1', st_4: 'bg_3', st_5: 'bg_4', st_6: 'title_wide', end_1: 'bg_4', end_2: 'bg_hall', end_3: 'title_wide',
};
const missing = Object.entries(STAND_IN).filter(([k]) => !existsSync(`assets/${k}.webp`));
for (const [k, v] of missing) cpSync(`assets/${v}.webp`, `${out}/assets/${k}.webp`);
if (missing.length) console.log(`頂位圖 ${missing.length} 張: ${missing.map(m => m[0]).join(' ')}`);
const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter(d => d.isFile())
  .map(d => `${d.parentPath}/${d.name}`.replaceAll('\\', '/').slice(out.length + 1)).sort();
for (const i of JSON.parse(readFileSync('manifest.webmanifest', 'utf8')).icons) if (!existsSync(`${out}/${i.src}`)) throw Error('missing icon ' + i.src);
const src = readFileSync('sw.js', 'utf8'), h = createHash('sha256').update(src);
for (const f of files) h.update(f).update(readFileSync(`${out}/${f}`));
const mark = "const VERSION = 'dev', FILES = [];";
if (!src.includes(mark)) throw Error('sw.js marker missing');
const version = h.digest('hex').slice(0, 12);
writeFileSync(`${out}/sw.js`, src.replace(mark, `const VERSION = '${version}', FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])};`));
console.log(`${out}: ${files.length + 1} files, version ${version}`);
