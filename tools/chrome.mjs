// 測試共用：靜態伺服器 + 用臨時 profile 開無頭 Chrome（CDP）。
import http from 'node:http'; import { spawn } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, extname } from 'node:path';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export const serve = (root, port = 0, edit = (p, b) => b) => new Promise(r => {
  const s = http.createServer((q, a) => {
    let p = root + decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    if (p.includes('..') || !existsSync(p) || !statSync(p).isFile()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); a.end(edit(p, readFileSync(p)));
  }).listen(port, '127.0.0.1', () => r(s));
});
export async function open(limit = 60000) {
  const exe = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
  const dir = mkdtempSync(join(tmpdir(), 'dkt-'));
  const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--window-size=400,800', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const guard = setTimeout(() => { console.error('TIMEOUT'); chrome.kill(); process.exit(1); }, limit);
  const ws = await new Promise(r => { let s = ''; chrome.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
  const list = await (await fetch(`http://${new URL(ws).host}/json`)).json();
  const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => sock.onopen = r);
  let id = 0; const wait = {}; sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait[m.id](m.result ?? m); };
  const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; sock.send(JSON.stringify({ id, method, params })); });
  const js = async x => { const r = await cmd('Runtime.evaluate', { expression: `(async()=>(${x}))()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
  const until = async (x, ms = 12000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { if (await js(x)) return true; } catch { } await new Promise(r => setTimeout(r, 100)); } return false; };
  const close = async () => {
    clearTimeout(guard); cmd('Browser.close');
    await new Promise(r => { chrome.on('exit', r); setTimeout(r, 3000); }); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { }
  };
  return { cmd, js, until, close };
}
