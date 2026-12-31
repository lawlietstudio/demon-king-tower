// 真 Chrome 開晒 14 個夢同第 8 至 15 章，有錯誤就失敗。node tools/test-rules.mjs <截圖資料夾> <0-3 分片>。先行 node tools/stage.mjs。
import { serve, open } from './chrome.mjs'; import { writeFileSync } from 'node:fs';
const S = process.argv[2], mod = +process.argv[3], srv = await serve('_site'), { cmd, js, until, close } = await open(100000), w = t => new Promise(r => setTimeout(r, t));
await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
await cmd('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/?trial` }); await until("document.querySelector('#start')&&!document.querySelector('#start').hidden");
await js("(window.__err=[],addEventListener('error',e=>__err.push(e.message)),Snd.mute=true,window.go=s=>document.querySelector(s).click(),document.querySelector('#nav .settings'),__s.seen=DATA.SCENES.map(x=>x.id),__s.cleared=120,__s.dream.cleared=112,__s.auto=true,__s.speed=3,DATA.UNITS.forEach(u=>__s.units[u.id]=100),__s.lord=100,__s.furnace=100,Object.keys(__s.skills).forEach(k=>__s.skills[k]=100),__s.deck=['hen','mimic','shroom','mummy','duck','slime','bat','golem','dragon','mage'],Lang.use('zh-Hant'),go('#start'),1)");
await js("(document.querySelector('#modal').hidden||document.querySelector('#modal [data-close]').click(),1)");
let fail = 0;
for (let i = mod; i < 22; i += 4) {
  const d = i < 14, c = d ? i : i - 14 + 7, n = d ? 'd' + (c + 1) : 'c' + (c + 1);
  await js(`(go('[data-go=tower]'),go('[data-part="${d ? 2 : 1}"]'),go('[data-ch="${c}"]'),go('#fight'),1)`); await w(4500);
  await js("(__b.spawnFoe('H'),1)"); await w(2800);
  writeFileSync(`${S}/r-${n}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  if (await js('__err.length')) fail++;
  console.log(n, await js("JSON.stringify([__b.rule,__b.t|0,__b.units.length,__b.foes.length,__b.over,__err])")); await js("(go('#pause'),go('[data-quit]'),1)");
}
await close(); srv.closeAllConnections(); srv.close(); process.exit(fail ? 1 : 0);
