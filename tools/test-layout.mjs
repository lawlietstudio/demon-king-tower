// 排版測試：每個尺寸 × 語言，主要掣要喺畫面內、冇俾嘢遮住；冇橫向爆版。node tools/test-layout.mjs [截圖資料夾] [分片/總片數，例如 1/3，可以並行]
import { serve, open } from './chrome.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const shots = process.argv[2]; if (shots) mkdirSync(shots, { recursive: true });
const srv = await serve('.'), { cmd, js, until, close } = await open(110000);
const [part, parts] = (process.argv[3] || '1/1').split('/').map(Number);
const SIZES = [[844, 390], [740, 340], [667, 331], [568, 320], [932, 430], [375, 812], [375, 600], [320, 568], [768, 1024], [1280, 760]].filter((_, i) => i % parts === part - 1);
await cmd('Page.enable'); await cmd('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/` });
if (!await until("document.querySelector('#start')&&!document.querySelector('#start').hidden")) throw Error('boot');
await js(`(Snd.mute=true, window.chk=(tag,sels)=>{const bad=[];
  if(document.documentElement.scrollWidth>innerWidth) bad.push(tag+' page overflow '+document.documentElement.scrollWidth);
  for(const s of sels) { const l=[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null); if(!l.length) bad.push(tag+' missing '+s);
    for(const e of l){const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1) bad.push(tag+' offscreen '+s+' '+[r.left,r.top,r.right,r.bottom].map(Math.round)); else {const h=document.elementFromPoint(x,y); if(!h||!(e.contains(h)||h.contains(e)&&h===e)) bad.push(tag+' covered '+s+' by '+(h&&(h.id||h.className||h.tagName)));}
      if(e.scrollWidth>e.clientWidth+2) bad.push(tag+' text overflow '+s+' '+e.textContent.trim().slice(0,24));}}
  return bad;}, window.go=s=>document.querySelector(s).click(), 1)`);
let bad = 0;
const save = async n => { if (shots) writeFileSync(`${shots}/${n}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
for (const [w, h] of SIZES) {
  await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
  for (const l of ['zh-Hant', 'zh-Hans', 'en', 'ja', 'ko']) {
    const snap = shots && (l === 'zh-Hant' || l === 'en'), n = `${w}x${h}-${l}`, out = [];
    const step = async (name, act, sels) => { await js(`(${act},await new Promise(r=>setTimeout(r,40)),1)`); out.push(...await js(`chk('${name}',${JSON.stringify(sels)})`)); if (snap) await save(`${n}-${name}`); };
    // 測試只用記憶體入面嘅狀態；臨時 profile，唔會掂真存檔
    await js(`(document.querySelector('#title').hidden=false,['tower','hall','battle','nav'].forEach(k=>document.querySelector('#'+k).hidden=true),1)`);
    await step('settings', `PWA.mode=()=>'ios',go('#title .settings'),go('[data-lang="${l}"]')`, ['#modal .btns button']);
    await step('title', "go('#modal [data-close]')", ['#start', '#title .settings']);
    await step('tower', "go('#start')", ['#fight', '#nav button']);
    await step('hall', "go('[data-go=hall]')", ['#nav button']);
    await step('battle', "go('[data-go=tower]'),go('#fight'),__b.t=1,await new Promise(r=>setTimeout(r,60))", ['#cards button', '#skills button', '#furnace', '#auto', '#next', '.tools button']);
    await step('hero', "__b.spawnFoe('H'),await new Promise(r=>setTimeout(r,500))", ['#hbar', '#cards button']);
    await step('pause', "go('#pause')", ['#modal .btns button']);
    await js("(go('[data-quit]'),1)");
    await step('result', "go('#fight'),__b.wave=__b.waves.length,__b.queue=[],__b.foes=[],await new Promise(r=>setTimeout(r,20)),__b.over='win',endNow()", ['#modal .btns button']);
    await js("(go('#modal [data-to=tower]'),1)");
    if (out.length) { bad += out.length; console.log(n + '\n  ' + out.join('\n  ')); }
  }
}
await close(); srv.closeAllConnections(); srv.close();
console.log(bad ? bad + ' problems' : `OK: ${SIZES.length} sizes x 5 languages`); process.exit(bad ? 1 : 0);
