// 影低十五招同普通攻擊，用眼睇。node tools/shot-moves.mjs <截圖資料夾> [id,id…|fight]。先行 node tools/stage.mjs。
import { serve, open } from './chrome.mjs'; import { writeFileSync } from 'node:fs';
const S = process.argv[2], ids = (process.argv[3] || 'fight').split(','), srv = await serve('_site'), { cmd, js, until, close } = await open(110000), w = t => new Promise(r => setTimeout(r, t));
const snap = async n => writeFileSync(`${S}/m-${n}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
await cmd('Page.enable'); await cmd('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__slow=1;{const q=requestAnimationFrame.bind(window);let r=0,v=0;window.requestAnimationFrame=f=>q(t=>{if(r!==t){v+=(t-r)*__slow;r=t}f(v)})}' });      // __slow：慢鏡
 await cmd('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
await cmd('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/?trial` }); await until("document.querySelector('#start')&&!document.querySelector('#start').hidden");
await js("(window.__err=[],addEventListener('error',e=>__err.push(e.message)),Snd.mute=true,window.go=s=>document.querySelector(s).click(),__s.seen=DATA.SCENES.map(x=>x.id),__s.cleared=120,__s.auto=false,__s.speed=1,DATA.UNITS.forEach(u=>__s.units[u.id]=25),__s.lord=60,go('#start'),1)"); await w(700);
await js("(document.querySelector('#modal').hidden||document.querySelector('#modal [data-close]').click(),1)");
for (const id of ids) {
  await js(`(__s.deck=[...new Set(['${id === 'fight' ? 'slime' : id}','slime','skeleton','bat','mage','orc','golem','guard','dragon','vampire'])],go('[data-go=tower]'),go('[data-part="0"]'),go('[data-ch="3"]'),go('#fight'),1)`); await w(900);
  await js(`(()=>{const b=__b,U=k=>DATA.UNITS.find(u=>u.id===k);b.queue=[];b.wavesLeft>0&&(b.waveT=99);b.foes.length=b.units.length=0;
    for(const [i,k] of [...'wwtaklz'].entries()){b.spawnFoe(k);const f=b.foes.at(-1);f.x=620-i*34;f.hp=f.max=9e4}
    const L='${id}'==='fight'?['slime','skeleton','bat','orc','golem','mage','guard','dragon','vampire']:['${id}'];
    for(const [i,k] of L.entries()){const u=b.make(U(k),-1,'${id}'==='fight'?690+i*22:700,9e4,40,1);u.mv='${id}'==='fight'?99:.6;b.units.push(u)}return 1})()`);
  if (id === 'fight') { await w(3600); await js('__slow=.2'); for (let i = 0; i < 6; i++) { await snap('fight' + i); await w(500); } await js('__slow=1'); }
  else { await until(`__b.units[0]&&__b.units[0].st==='cast'`, 8000); await js('__slow=.12'); await w(1500); await snap(id + 0); await until(`__b.units[0].st!=='cast'`, 9000); for (let i = 1; i < 6; i++) { await w(750); await snap(id + i); } await js('__slow=1'); }
  console.log(id, await js("JSON.stringify([__b.foes.length,__b.units.length,__err])")); await js("(go('#pause'),go('[data-quit]'),1)"); await w(300);
}
const bad = await js('__err.length'); await close(); srv.closeAllConnections(); srv.close(); process.exit(bad ? 1 : 0);
