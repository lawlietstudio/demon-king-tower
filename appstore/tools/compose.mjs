// 合成商店截圖：Codex 背景 + 真遊戲畫面 + 標題。node appstore/tools/compose.mjs <capture.mjs 輸出資料夾> <iphone|ipad> [語言,語言]
import { open } from '../../tools/chrome.mjs'; import http from 'node:http'; import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const [,, raw, dev, only] = process.argv, root = fileURLToPath(new URL('../../', import.meta.url)), pad = dev === 'ipad';
const [W, H, top, fw, r, big] = pad ? [2064, 2752, 500, 1640, 60, 176] : [1206, 2622, 500, 912, 64, 126];
const T = {
  en: ['tc', ['Defend your tower', 'as the Demon King'], ['Break the heroes’', 'biggest attacks'], ['Take back', 'all 56 floors'], ['Raise 10 monsters', 'and evolve them'], ['Unlock the', 'illustrated story']],
  'zh-Hant': ['tc', ['化身魔王', '守住魔塔'], ['勇者一蓄力', '即刻打斷'], ['一層一層打', '奪回 56 層'], ['10 種魔物', '進化再進化'], ['一路打上去', '解鎖劇情']],
  'zh-Hans': ['sc', ['化身魔王', '守住魔塔'], ['勇者一蓄力', '立刻打断'], ['一层一层打', '夺回 56 层'], ['10 种魔物', '进化再进化'], ['一路打上去', '解锁剧情']],
  es: ['tc', ['Defiende tu torre', 'como Rey Demonio'], ['Interrumpe el gran', 'ataque del héroe'], ['Recupera', 'los 56 pisos'], ['Haz evolucionar', 'a 10 monstruos'], ['Desbloquea la', 'historia ilustrada']],
  fr: ['tc', ['Défendez votre tour', 'en Roi Démon'], ['Interrompez la grande', 'attaque du héros'], ['Reprenez', 'les 56 étages'], ['Faites évoluer', '10 monstres'], ['Débloquez', 'le récit illustré']],
  ja: ['ja', ['魔王になって', '塔を守れ'], ['勇者の大技を', '中断しろ'], ['56階すべてを', '奪い返せ'], ['10種の魔物を', '育てて進化'], ['塔を進んで', '物語を解放']],
  ko: ['ko', ['마왕이 되어', '탑을 지켜라'], ['용사의 필살기를', '끊어라'], ['56층을 모두', '되찾아라'], ['마물 10종을', '키우고 진화'], ['탑을 되찾고', '이야기를 열어라']],
};
const PIC = [['siege', 'fight-b'], ['siege', 'break-b', 1], ['tower', 'tower'], ['hall', 'army'], ['hall', 'album', 1]];
let page = ''; const srv = http.createServer((q, a) => {
  const p = new URL(q.url, 'http://x').pathname, f = p.startsWith('/raw/') ? `${raw}/${p.slice(5)}` : p.startsWith('/bg/') ? `${root}appstore/backgrounds/${p.slice(4)}` : `${root}fonts/${p.slice(7)}`;
  if (p === '/') { a.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }); return a.end(page); } if (!existsSync(f)) { a.writeHead(404); return a.end(); } a.end(readFileSync(f));
}); await new Promise(k => srv.listen(0, '127.0.0.1', k));
const { cmd, js, until, close } = await open(110000); let bad = 0, n = 0;
await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
for (const l of only ? only.split(',') : Object.keys(T)) for (const [i, [bg, s, flip]] of PIC.entries()) {
  const [font, ...lines] = T[l], [a, b] = lines[i]; mkdirSync(`${root}appstore/${l}/${dev}`, { recursive: true });
  page = `<!doctype html><html lang=${l}><meta charset=utf-8><style>@font-face{font-family:D;src:url(/fonts/disp-${font}.woff2)}*{box-sizing:border-box}body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;background:#1d1226}
    .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;${flip ? 'transform:scaleX(-1)' : ''}}.sh{position:absolute;inset:0 0 auto;height:620px;background:linear-gradient(#1d1226d9,#1d1226a6 60%,#1d122600)}
    h1{position:absolute;inset:0 0 auto;height:${top}px;margin:0;display:flex;flex-direction:column;justify-content:center;align-items:center;font:400 ${big}px/1.1 D;color:#fff1e6;-webkit-text-stroke:18px #1d1226;paint-order:stroke fill;white-space:nowrap}h1 b{font-weight:400;color:#f6bd45}
    .f{position:absolute;left:${(W - fw) / 2 - 14}px;top:${top}px;padding:14px;border-radius:${r + 14}px;background:linear-gradient(#ffd873,#c98a1c);box-shadow:0 0 0 10px #1d1226,0 34px 80px 10px #0009}.f img{display:block;width:${fw}px;border-radius:${r}px}</style>
    <img class=bg src=/bg/${bg}.png><div class=sh></div><h1><i style="font-style:normal">${a}</i><b>${b}</b></h1><div class=f><img src=/raw/${dev}-${l}-${s}.png></div>`;
  await cmd('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/?${l}${i}` });
  if (!await until(`location.search==='?${l}${i}'&&document.images.length===2&&[...document.images].every(x=>x.complete&&x.naturalWidth)`)) throw Error('load ' + l + i);
  await js("document.fonts.load('99px D').then(()=>1)");
  // 標題太闊就縮；逐個字用兩種後備字體畫，唔同即係字體冇呢個字
  const o = await js(`(()=>{const h=document.querySelector('h1');let z=${big};while(Math.max(...[...h.children].map(e=>e.offsetWidth))>${W - (pad ? 200 : 110)})h.style.fontSize=(z-=2)+'px';
    const c=document.createElement('canvas');c.width=c.height=80;const x=c.getContext('2d',{willReadFrequently:true}),d=(ch,f)=>{x.clearRect(0,0,80,80);x.font='60px D,'+f;x.fillText(ch,5,62);return x.getImageData(0,0,80,80).data.join()};
    const miss=[...new Set(h.textContent)].filter(ch=>ch.trim()&&(d(ch,'"Times New Roman","Songti SC","AppleMyungjo"')!==d(ch,'"Courier New","PingFang HK","Apple SD Gothic Neo"'))).join('');
    const f=document.querySelector('.f').getBoundingClientRect();return {z,miss,bottom:Math.round(${H}-f.bottom)}})()`);
  if (o.miss || o.bottom <= 0) { bad++; console.log('BAD', l, i + 1, JSON.stringify(o)); } if (o.z < big) console.log('shrunk', l, i + 1, o.z); n++;
  writeFileSync(`${root}appstore/${l}/${dev}/${i + 1}.jpg`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64'));
}
console.log(`${dev}: ${n} images, ${bad} bad`); await close(); srv.closeAllConnections(); srv.close(); process.exit(bad ? 1 : 0);
