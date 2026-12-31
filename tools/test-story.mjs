// 真 Chrome 行一次第二部：舊存檔、發夢、編隊、最終章、真・真結局、圖鑑。先行 node tools/stage.mjs。用臨時 profile。
import { serve, open } from './chrome.mjs';
const srv = await serve('_site'), { cmd, js, until, close } = await open(100000), url = `http://127.0.0.1:${srv.address().port}/`;
let fail = 0; const ok = (n, v) => { console.log(v ? 'PASS' : 'FAIL', n); if (!v) fail++; }, wait = ms => new Promise(r => setTimeout(r, ms)), boot = async u => { await cmd('Page.navigate', { url: u }); await wait(300); await until("document.querySelector('#start')&&!document.querySelector('#start').hidden"); await js("(window.go=s=>document.querySelector(s).click(),Snd.mute=true,1)"); };
const title = () => js("document.querySelector('#story').hidden?'':document.querySelector('#story h2').textContent"), modal = () => js("document.querySelector('#modal').hidden?'':document.querySelector('#modal').textContent");
const skip = () => js("(document.querySelector('#story').hidden||go('[data-skip]'),1)"), tower = () => js("(go('#modal [data-to=tower]'),1)");
const win = async (sel = '#fight') => { await js(`(go('${sel}'),1)`); await skip(); await js("(__b.over='win',__b.wave=__b.waves.length,endNow(),1)"); await wait(100); };
const seed = o => js(`(()=>{const s=DATA.newSave();Object.assign(s,${JSON.stringify(o)},{lang:'en',lord:40});for(let i=0;i<s.cleared;i++)s.stars[i]=3;localStorage.setItem('demon-king-tower-v1',JSON.stringify(s));return 1})()`);
await cmd('Page.enable'); await boot(url);
await seed({ cleared: 56, seen: ['st_0', 'end_3'], dream: undefined }); await boot(url); await js("(go('#start'),1)"); await wait(150);
ok('old save opens part two', (await title()) === 'Part Two: Locked Out'); await skip(); ok('at 8-1', (await js("document.querySelector('#info h2').textContent")).includes('8-1'));
ok('three parts shown', await js("document.querySelectorAll('[data-part]').length===3&&document.querySelectorAll('[data-ch]').length===8"));
await js("(go('[data-part=\"2\"]'),1)"); await wait(100); ok('first dream story', (await title()) === 'Slime Day'); await skip();
ok('dream 1 open, dream 2 locked', await js("!document.querySelector('[data-ch=\"0\"]').disabled&&document.querySelector('[data-ch=\"1\"]').disabled"));
await js("(__s.dream.cleared=7,go('[data-ch=\"0\"]'),1)"); await win(); ok('no next into a locked dream', !(await modal()).includes('Next')); await tower();
ok('note says what opens next dream', (await js("document.querySelector('#info').textContent")).includes('Beat chapter 8'));
await js("(go('[data-part=\"1\"]'),__s.cleared=63,go('[data-ch=\"7\"]'),1)"); await win(); ok('chapter 8 story', (await title()) === 'Lost and Found'); await skip();
ok('mimic joins at army level', (await modal()).includes('Mimic') && await js("__s.units.mimic===38")); ok('next goes to 9-1', (await modal()).includes('Next')); await tower();
await js("(go('[data-go=hall]'),1)"); ok('no picking on the upgrade page', await js("!document.querySelector('#hall [data-team],#hall [data-plan]')"));
// 圖鑑：五階任揀
await js("(go('[data-go=album]'),go('[data-tab=\"1\"]'),go('[data-who=slime]'),1)"); ok('five forms', await js("document.querySelectorAll('[data-form]').length===5")); await js("(go('[data-form=\"4\"]'),1)");
ok('form 5 picked', await js("document.querySelector('[data-form=\"4\"]').getAttribute('aria-pressed')==='true'&&document.querySelector('#modal h2').textContent==='Cosmic Slime'")); await js("(go('#modal [data-close]'),go('[data-go=tower]'),go('#fight'),1)");
ok('every monster can fight', await js("__b.cards.length===11"));
// 自動：撳隻兵轉 0 至 3，0 唔出，3 先出；自動關住先係撳落去出兵
await js("(__s.auto=false,__b.units.length=0,__b.money=__b.cap,window.card=k=>document.querySelectorAll('#cards button')[__b.cards.findIndex(c=>c.u.id===k)],card('skeleton').click(),1)");
ok('auto off: tap sends the monster', await js("__b.units.some(u=>u.def.id==='skeleton')&&__s.prio.skeleton===undefined&&card('skeleton').dataset.p===undefined"));
await js("(__b.money=0,go('#auto'),__b.cards.map(c=>c.u.id).forEach(k=>{const n=k==='skeleton'?1:k==='mimic'?0:2;for(let i=0;i<n;i++)card(k).click()}),1)");
ok('auto on: tap cycles 0-3', await js("__s.prio.skeleton===3&&__s.prio.bat===0&&(__s.prio.mimic??2)===2&&card('skeleton').dataset.p==='3'&&card('bat').dataset.p==='0'"));
await js("(__b.units.length=0,__b.cards.forEach(c=>c.cd=0),__b.money=__b.cap,1)"); await wait(3500);
ok('auto sends only the picked two, 3 first', await js("(()=>{const k=new Set(__b.units.map(u=>u.def.id));return k.size===2&&k.has('mimic')&&k.has('skeleton')&&__b.units[0].def.id==='skeleton'})()"));
await js("(go('#auto'),__s.prio={},1)"); ok('numbers hidden with auto off', await js("!document.querySelector('#cards [data-p]')"));
await js("(go('#pause'),go('[data-quit]'),1)");
await js("(__s.cleared=112,__s.dream.cleared=111,__s.seen=DATA.SCENES.map(x=>x.id).filter(x=>!/^fin/.test(x)),go('[data-part=\"1\"]'),1)");
ok('final chapter locked with note', (await js("document.querySelector('#info').textContent")).includes('111/112') && await js("document.querySelector('[data-ch=\"14\"]').disabled"));
await js("(go('[data-part=\"2\"]'),1)"); await win(); ok('last dream finds the key', (await title()) === 'There All Along'); await skip(); await tower();
await js("(go('[data-part=\"1\"]'),1)"); ok('final chapter open', await js("!document.querySelector('[data-ch=\"14\"]').disabled&&document.querySelector('#info h2').textContent.includes('15-1')"));
await js("(__s.cleared=119,go('[data-ch=\"14\"]'),1)"); await win(); ok('finale', (await title()) === 'Behind the Zip'); await skip(); ok('home at last', (await modal()).includes('Home at last')); await tower();
await js("(DATA.FLOORS.forEach((_,i)=>__s.stars[i]=3),DATA.DREAMS.forEach((_,d)=>{for(let k=0;k<8;k++)__s.dream.stars[d*8+k]=3}),__s.stars[119]=2,1)"); await win(); ok('truest ending', (await title()).startsWith('The Truest Ending')); await skip(); await tower();
await js("(go('[data-go=album]'),1)"); ok('album complete', await js("!document.querySelector('#album .lock')"));
for (const i of [1, 2, 3]) { await js(`(go('[data-tab="${i}"]'),1)`); ok('dex ' + i + ' complete', await js("!document.querySelector('#album .lock')&&[...document.querySelectorAll('#album [data-who]')].every(e=>e.querySelector('canvas').getContext('2d').getImageData(0,0,240,240).data.some(v=>v))&&!document.querySelector('#album').textContent.includes('undefined')")); }
await boot(url); await js("(go('#start'),1)"); ok('reload keeps progress', await js("__s.cleared===120&&__s.dream.cleared===112") && (await title()) === '');
await boot(url + '?trial'); ok('trial save apart', await js("__s.cleared===56"));
await close(); srv.closeAllConnections(); srv.close(); process.exit(fail ? 1 : 0);
