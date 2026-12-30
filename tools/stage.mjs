// 砌 _site：抄要上線嘅檔案，填好 sw.js 嘅檔案清單同版本。node tools/stage.mjs
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const out = '_site', items = ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets', 'icons'];
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const i of items) cpSync(i, `${out}/${i}`, { recursive: true });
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
