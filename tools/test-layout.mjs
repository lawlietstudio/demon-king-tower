// 排版測試：每個尺寸 × 語言，主要掣要喺畫面內、冇俾嘢遮住；冇橫向爆版。node tools/test-layout.mjs [截圖資料夾] [分片/總片數，例如 1/3，可以並行]
import { serve, open } from './chrome.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const shots = process.argv[2]; if (shots) mkdirSync(shots, { recursive: true });
const srv = await serve(process.env.ROOT || '.'), { cmd, js, until, close } = await open(110000);
const [part, parts] = (process.argv[3] || '1/1').split('/').map(Number);
// 第三個數：iOS 主畫面 app 實際見到嘅高度細過 vh／media query 報嘅高度
const SIZES = [[844, 390], [740, 340], [667, 331], [568, 320], [932, 430], [375, 812], [375, 600], [320, 568], [768, 1024], [1280, 760], [844, 300], [1024, 600], [1180, 820], [844, 390, 310], [932, 430, 350], [667, 375, 300], [951, 669], [669, 951]].filter((_, i) => i % parts === part - 1);
await cmd('Page.enable'); await cmd('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/` });
if (!await until("document.querySelector('#start')&&!document.querySelector('#start').hidden")) throw Error('boot');
await js(`(Snd.mute=true, window.chk=(tag,sels)=>{const bad=[];
  if(document.documentElement.scrollWidth>innerWidth) bad.push(tag+' page overflow '+document.documentElement.scrollWidth);
  for(const s of sels) { const l=[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null); if(!l.length) bad.push(tag+' missing '+s);
    for(const e of l){const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1) bad.push(tag+' offscreen '+s+' '+[r.left,r.top,r.right,r.bottom].map(Math.round)); else {const h=document.elementFromPoint(x,y); if(!h||!(e.contains(h)||h.contains(e)&&h===e)) bad.push(tag+' covered '+s+' by '+(h&&(h.id||h.className||h.tagName)));}
      if(e.scrollWidth>e.clientWidth+2) bad.push(tag+' text overflow '+s+' '+e.textContent.trim().slice(0,24));}}
  return bad;}, window.__seen=__s.seen.push(...DATA.SCENES.map(x=>x.id)), window.go=s=>document.querySelector(s).click(), 1)`);
let bad = 0;
const save = async n => { if (shots) writeFileSync(`${shots}/${n}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
for (const [w, h, seen] of SIZES) {
  await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
  await js(`(${seen ? `Object.defineProperty(window,'innerHeight',{configurable:true,get:()=>${seen}})` : `Object.defineProperty(window,'innerHeight',{configurable:true,get:()=>document.documentElement.clientHeight})`},dispatchEvent(new Event('resize')),await new Promise(r=>setTimeout(r,900)),1)`);
  for (const l of ['zh-Hant', 'zh-Hans', 'en', 'es', 'fr', 'ja', 'ko']) {
    const snap = shots && (l === 'zh-Hant' || l === 'en' || l === 'es' || l === 'fr'), n = `${w}x${h}${seen ? 'ios' + seen : ''}-${l}`, out = [];
    const step = async (name, act, sels) => { await js(`(${act},await new Promise(r=>setTimeout(r,40)),1)`); out.push(...await js(`chk('${name}',${JSON.stringify(sels)})`)); if (snap) await save(`${n}-${name}`); };
    // 測試只用記憶體入面嘅狀態；臨時 profile，唔會掂真存檔
    await js(`(document.querySelector('#title').hidden=false,['tower','hall','album','battle','nav'].forEach(k=>document.querySelector('#'+k).hidden=true),1)`);
    await step('settings', `PWA.mode=()=>'ios',go('#title .settings'),go('[data-lang="${l}"]')`, ['#modal .btns button']);
    await step('title', "go('#modal [data-close]')", ['#start', '#title .settings']);
    await js("(document.querySelector('#start').click(),document.querySelector('#story').hidden||document.querySelector('[data-skip]').click(),document.querySelector('#modal').hidden||document.querySelector('#modal [data-close]').click(),1)");
    await step('tower', '1', ['#fight', '#nav button', '.chaps button', '.floor.on']);
    await step('hall', "go('[data-go=hall]')", ['#nav button']);
    await step('album', "go('[data-go=album]')", ['#nav button']);
    await js("(__s.cleared=56,1)");
    for (const [i, w] of [[1, 'dragon'], [2, 'paladin'], [3, 'h4']]) {
      await step('dex' + i, `go('[data-tab="${i}"]')`, ['#nav button', '.tabs button']);
      await step('who' + i, `go('[data-who="${w}"]')`, ['#modal .btns button']);
      await js("(go('#modal [data-close]'),1)");
    }
    // 第二部同發夢模式
    await js("(__s.cleared=112,__s.dream.cleared=104,1)");
    await step('ch8', "go('[data-go=tower]'),go('[data-part=\"1\"]'),go('[data-ch=\"7\"]')", ['#fight', '#nav button', '.parts button', '.chaps button', '.floor.on']);
    await step('ch8fight', "go('#fight'),__b.t=1,__b.spawnFoe('H'),['v','c','c'].forEach(c=>__b.spawnFoe(c)),__b.foes.forEach((f,i)=>f.x=500+i*90),__b.skills[4].cd=0,__b.cast(4),await new Promise(r=>setTimeout(r,500))", ['#cards button', '#skills button', '.tools button']);
    await js("(go('#pause'),go('[data-quit]'),1)");
    await step('dream', "go('[data-part=\"2\"]')", ['#fight', '.parts button', '#nav button', '.chaps button', '.floor.on']);
    await step('exam', "__s.dream.cleared=88,go('[data-ch=\"10\"]'),go('#fight'),__b.t=1", ['#cards button', '#skills button', '.tools button']);
    await js("(go('#pause'),go('[data-quit]'),__s.dream.cleared=0,__s.stars={},1)");
    await step('part2', "go('[data-part=\"1\"]')", ['#fight', '.parts button', '.chaps button', '.floor.on']);
    await step('team', "go('[data-go=hall]'),document.querySelector('[data-team=duck]').scrollIntoView({block:'center'})", ['#nav button', '[data-team=duck]']);
    await step('teamfull', "go('[data-team=duck]')", ['#modal .btns button']);
    await js("(go('#modal [data-close]'),go('[data-go=tower]'),go('[data-part=\"0\"]'),go('[data-go=album]'),1)");
    await js("(go('[data-tab=\"0\"]'),__s.cleared=0,1)");
    await step('story', "go('[data-pic]')", ['#story [data-more]', '#story [data-skip]']);
    await step('story2', "go('[data-more]'),go('[data-more]')", ['#story [data-more]', '#story .lines p:last-child']);
    await js("(go('[data-skip]'),1)");
    await step('battle', "go('[data-go=tower]'),go('#fight'),__b.t=1,await (async()=>{for(let i=0;i<20&&document.querySelector('#next').hidden;i++)await new Promise(r=>setTimeout(r,60))})()", ['#cards button', '#skills button', '#auto', '#next', '.tools button']);
    await step('hero', "__b.spawnFoe('H'),await new Promise(r=>setTimeout(r,500))", ['#hbar', '#cards button']);
    await step('pause', "go('#pause')", ['#modal .btns button']);
    await step('plan', "go('[data-plan]')", ['#modal .btns button', '#modal .plan li:first-child button:not(:disabled)']); await js("(go('[data-pok]'),1)");
    await js("(go('[data-quit]'),1)");
    await step('result', "go('#fight'),__b.wave=__b.waves.length,__b.queue=[],__b.foes=[],await new Promise(r=>setTimeout(r,20)),__b.over='win',__b.dealt={lord:3e6,slime:2e6,dragon:1e6,h1:5e5,mage:100},endNow()", ['#modal .btns button', '.dmg summary']);
    await js("(go('#modal [data-to=tower]'),1)");
    await step('evolve', "go('[data-go=hall]'),__s.souls=1e6,__s.units.slime=9,go('[data-go=hall]'),go('[data-up=\"u:slime\"]')", ['#modal .btns button']);
    await js("(go('#modal [data-close]'),__s.units.slime=1,1)");
    await step('reset', "go('#nav .settings'),go('[data-reset]')", ['#modal .btns button']);
    await js("(go('#modal [data-close]'),1)");
    if (out.length) { bad += out.length; console.log(n + '\n  ' + out.join('\n  ')); }
  }
}
await close(); srv.closeAllConnections(); srv.close();
console.log(bad ? bad + ' problems' : `OK: ${SIZES.length} sizes x 7 languages`); process.exit(bad ? 1 : 0);
