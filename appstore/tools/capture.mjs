// 影商店截圖用嘅真遊戲畫面。node appstore/tools/capture.mjs <輸出資料夾> <語言> <iphone|ipad> [劇院種子] [火山種子] [只影戰鬥]
import { serve, open } from '../../tools/chrome.mjs'; import { writeFileSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const [,, out, lang, dev, s1 = 1, s2 = 1, only] = process.argv, [w, h, k] = dev === 'ipad' ? [1032, 1376, 2] : [402, 874, 3];
mkdirSync(out, { recursive: true });
const srv = await serve(fileURLToPath(new URL('../../www', import.meta.url))), { cmd, js, until, close } = await open(110000);
await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: k, mobile: true });
const url = `http://127.0.0.1:${srv.address().port}/`, up = "document.querySelector('#start')&&!document.querySelector('#start').hidden";
const nap = ms => js(`(await new Promise(r=>setTimeout(r,${ms})),1)`), click = s => js(`(document.querySelector(${JSON.stringify(s)}).click(),1)`);
const shot = async n => writeFileSync(`${out}/${dev}-${lang}-${n}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
await cmd('Page.navigate', { url }); if (!await until(up)) throw Error('boot');
await js(`(()=>{const s={...__s,lang:'${lang}',mute:false,auto:true,speed:1,cleared:36,souls:48200,lord:22,furnace:14,stars:Object.fromEntries([...Array(36)].map((_,i)=>[i,i%5===3?2:3])),seen:DATA.SCENES.slice(0,5).map(x=>x.id)};
  s.units={...s.units};DATA.UNITS.forEach((u,i)=>s.units[u.id]=[24,23,22,21,20,19,18,16,14,12][i]);s.skills={...s.skills};DATA.SKILLS.forEach((x,i)=>s.skills[x.id]=12-i);localStorage.setItem('demon-king-tower-v1',JSON.stringify(s));return 1})()`);
await cmd('Page.navigate', { url: url + '?2' }); await until("location.search==='?2'&&" + up); await nap(900);
await js('(Snd.mute=true,1)'); await click('#start'); await nap(400); await js("(document.querySelector('#story').hidden||document.querySelector('[data-skip]').click(),document.querySelector('#modal').hidden||document.querySelector('#modal [data-close]')?.click(),1)"); await nap(300);
if (!only) {
  await shot('tower'); await click('[data-go=hall]'); await nap(400);
  await js("(document.querySelector('#hall').scrollTop=document.querySelector('#hall .grid').previousElementSibling.offsetTop-16,1)"); await nap(300); await shot('army');
  await click('[data-go=album]'); await until("[...document.querySelectorAll('#album img')].every(i=>i.complete)"); await nap(400); await shot('album');
}
// 用真引擎同自動戰鬥快轉到勇者蓄力，再即時影；種子固定，每種語言都係同一場
for (const [name, floor, seed, cast] of [['fight', 34, s1, 0], ['break', 31, s2, 1]]) {
  await js(`(__s.cleared=44,__s.auto=false,document.querySelector('[data-go=tower]').click(),document.querySelector('[data-ch="${floor / 8 | 0}"]').click(),document.querySelector('[data-f="${floor}"]').click(),(()=>{const o=Math.random;let a=${seed}*7919;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};document.querySelector('#fight').click();Math.random=o})(),1)`);
  console.log(lang, dev, name, seed, await js(`(()=>{const b=__b;let n=0,ok=0;while(!b.over&&n++<60*600){b.step(1/60);
    if(b.hero&&(!${cast}||b.skills[1].cd<=0)&&b.units.length>7&&b.hero.hp/b.hero.max<.97&&b.ev.some(e=>e.k==='charge')){b.ev=b.ev.filter(e=>e.k==='charge');ok=1;break}
    const r=b.skills[1],c=r.cd;if(b.hero)r.cd=Math.max(c,.01);autoPlay(b);if(b.hero&&c<=0)r.cd=0;b.ev.length=0}
    return JSON.stringify({ok,t:b.t|0,u:b.units.length,f:b.foes.length,roar:+b.skills[1].cd.toFixed(1),hp:b.hero&&+(b.hero.hp/b.hero.max).toFixed(2),over:b.over})})()`));
  await nap(700); if (cast) { await js("(document.querySelectorAll('#skills button')[1].click(),1)"); await nap(250); }
  await shot(name + '-a'); await nap(cast ? 60 : 450); await shot(name + '-b');
  await js("(document.querySelector('#pause').click(),document.querySelector('[data-quit]').click(),1)"); await nap(200);
}
await close(); srv.closeAllConnections(); srv.close(); process.exit(0);
