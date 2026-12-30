// 真 Chrome 測 PWA：安裝條件、斷網重開、版本更新。先行 node tools/stage.mjs。用臨時 profile。
import http from 'node:http'; import { spawn } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, extname } from 'node:path';
const CH = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let bump = '';
const start = port => new Promise(r => {
  const s = http.createServer((q, a) => {
    let p = '_site' + decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    if (!existsSync(p) || !statSync(p).isFile()) { a.writeHead(404); return a.end(); }
    let b = readFileSync(p); if (bump && p.endsWith('/sw.js')) b = b.toString().replace(/VERSION = '\w+'/, `VERSION = '${bump}'`);
    a.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); a.end(b);
  }).listen(port, '127.0.0.1', () => r(s));
});
let srv = await start(0); const port = srv.address().port, url = `http://127.0.0.1:${port}/?sw`;
const dir = mkdtempSync(join(tmpdir(), 'dkt-'));
const chrome = spawn(CH, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--window-size=400,800', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const guard = setTimeout(() => { console.error('TIMEOUT'); chrome.kill(); process.exit(1); }, 60000);
const ws = await new Promise(r => { let s = ''; chrome.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
const list = await (await fetch(`http://${new URL(ws).host}/json`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => sock.onopen = r);
let id = 0; const wait = {}; sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait[m.id](m.result ?? m); };
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; sock.send(JSON.stringify({ id, method, params })); });
const js = async x => { const r = await cmd('Runtime.evaluate', { expression: `(async()=>(${x}))()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails.exception?.description)); return r.result.value; };
const until = async (x, ms = 12000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { if (await js(x)) return true; } catch { } await new Promise(r => setTimeout(r, 150)); } return false; };
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) fail++; };
const appKeys = "(await caches.keys()).filter(k=>k.includes('-app-')).join()", booted = "document.querySelector('#start')&&!document.querySelector('#start').hidden";
await cmd('Page.enable'); await cmd('Page.navigate', { url });
ok('online boot', await until(booted));
ok('service worker active', await until("(await navigator.serviceWorker.getRegistration())?.active?.state==='activated'"));
await js("caches.open('other-site').then(()=>1)");
const inst = await cmd('Page.getInstallabilityErrors'); ok('installable', !inst.installabilityErrors?.length, JSON.stringify(inst.installabilityErrors));
const k1 = await js(appKeys); ok('all files precached', await js(`(await (await caches.open(${JSON.stringify(k1)})).keys()).length`) >= 49, k1);
await cmd('Page.navigate', { url }); await until(booted); await until("document.fonts.status==='loaded'");
await js("localStorage.setItem('demon-king-tower-v1',JSON.stringify({...DATA.newSave(),lang:'zh-Hant',souls:123})),1");
// 斷網
srv.closeAllConnections(); await new Promise(r => srv.close(r));
await cmd('Page.navigate', { url: 'about:blank' }); await cmd('Page.navigate', { url: url + '&offline' });
ok('offline boot', await until(booted));
ok('offline art + save', await js("Object.keys(Art.img).length===31&&(document.querySelector('#start').click(),document.querySelector('#souls').textContent==='123')"));
ok('offline battle', await js("(document.querySelector('#fight').click(),document.querySelector('#auto').click(),await new Promise(r=>setTimeout(r,3000)),__b.units.length>0)"));
// 新版本上線
bump = 'nextversion1'; srv = await start(port); await cmd('Page.navigate', { url });
ok('update replaces old cache', await until(`${appKeys}==='demon-king-tower-app-nextversion1'`));
ok("other sites' caches untouched", await js("(await caches.keys()).includes('other-site')"));
clearTimeout(guard); await cmd('Browser.close').catch?.(() => { }); srv.closeAllConnections(); srv.close();
await new Promise(r => chrome.exitCode !== null ? r() : (chrome.on('exit', r), setTimeout(r, 3000))); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { }
process.exit(fail ? 1 : 0);
