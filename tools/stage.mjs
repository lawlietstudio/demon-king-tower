// 砌 _site：抄要上線嘅檔案，填好 sw.js 嘅檔案清單同版本。node tools/stage.mjs
// 加 --app 就砌 www/ 畀 Capacitor：冇 sw.js，加 capacitor.js，畫面鋪滿到瀏海
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const app = process.argv.includes('--app'), out = app ? 'www' : '_site', items = ['index.html', 'css', 'js', 'assets', 'icons', 'fonts', ...(app ? [] : ['manifest.webmanifest', 'privacy.html'])];
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const i of items) cpSync(i, `${out}/${i}`, { recursive: true });
if (app) {
  let h = readFileSync('index.html', 'utf8');
  const sub = (a, b) => { if (h.split(a).length !== 2) throw Error('index.html marker: ' + a); h = h.replace(a, b); };
  sub('initial-scale=1"', 'initial-scale=1,viewport-fit=cover"'); sub('<link rel="manifest" href="manifest.webmanifest">\n', ''); sub('<script src="js/data.js">', '<script src="js/capacitor.js"></script>\n<script src="js/data.js">');
  writeFileSync(out + '/index.html', h.replace(/\r?\n<meta name="claude:search"[^\n]*/, '')); cpSync('node_modules/@capacitor/core/dist/capacitor.js', out + '/js/capacitor.js');
  console.log('www ready'); process.exit(0);
}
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
