// 真 Chrome 測 PWA：安裝條件、斷網重開、版本更新。先行 node tools/stage.mjs。用臨時 profile。
import { serve, open } from './chrome.mjs';
let bump = '';
const start = port => serve('_site', port, (p, b) => bump && p.endsWith('/sw.js') ? b.toString().replace(/VERSION = '\w+'/, `VERSION = '${bump}'`) : b);
let srv = await start(0); const port = srv.address().port, url = `http://127.0.0.1:${port}/?sw`;
const { cmd, js, until, close } = await open();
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
ok('offline art + save', await js("Object.keys(Art.img).length===Art.names.length&&(document.querySelector('#start').click(),document.querySelector('#souls').textContent==='123')"));
ok('offline battle', await js("(document.querySelector('#fight').click(),document.querySelector('#auto').click(),await new Promise(r=>setTimeout(r,3000)),__b.units.length>0)"));
// 新版本上線
bump = 'nextversion1'; srv = await start(port); await cmd('Page.navigate', { url });
ok('update replaces old cache', await until(`${appKeys}==='demon-king-tower-app-nextversion1'`));
ok("other sites' caches untouched", await js("(await caches.keys()).includes('other-site')"));
await close(); srv.closeAllConnections(); srv.close();
process.exit(fail ? 1 : 0);
