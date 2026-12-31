// 用真 Chrome 測 App Store 版：假扮 iOS 橋接同商店，測打賞、還原、退款、存檔備份同瀏海。先行 npm run app（免費版），或者 node tools/stage.mjs --app --tips（有打賞）。node tools/test-app.mjs [截圖資料夾] [淨係測呢個畫面，例如 landscape，可以並行]
import { serve, open } from './chrome.mjs'; import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
const shots = process.argv[2]; if (shots) mkdirSync(shots, { recursive: true });
const tips = existsSync('www/assets/tip_1.webp'); console.log('tips', tips ? 'on' : 'off');
const srv = await serve('www'), url = `http://127.0.0.1:${srv.address().port}/`, { cmd, js, until, close } = await open(110000);
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, v ? '' : x); if (!v) fail++; };
const shot = async n => { if (shots) writeFileSync(`${shots}/app-${n}.png`, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
await cmd('Page.enable');
// 假商店：狀態放喺 sessionStorage，重新載入都仲喺度
await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{
  const st=window.fake=JSON.parse(sessionStorage.fake||'{"own":[],"pref":{},"mode":"ok","net":true}'), keep=()=>sessionStorage.fake=JSON.stringify(st); window.keep=keep; window.calls=[];
  const m=(n,...a)=>({name:n,methods:[...a.map(x=>({name:x,rtype:'promise'})),{name:'addListener',rtype:'callback'},{name:'removeListener'}]});
  const api={Preferences:{get:({key})=>({value:st.pref[key]??null}),set:({key,value})=>{st.pref[key]=value;keep()}},
    NativePurchases:{getPurchases:o=>{if(!st.net)throw Error('offline');if(!o.onlyCurrentEntitlements)throw Error('must ask for current entitlements');return{purchases:st.own.map(p=>({productIdentifier:p}))}},
      getProducts:o=>({products:st.net?o.productIdentifiers.map((p,i)=>({identifier:p,priceString:['HK$8.00','HK$22.00','HK$58.00'][i]})):[]}),
      purchaseProduct:({productIdentifier:p})=>{if(st.mode==='cancel')throw Error('User cancelled');if(st.mode==='wait')throw Error('Transaction pending');if(st.mode==='fail')throw Error('boom');st.own.push(p);keep();return{productIdentifier:p}},
      restorePurchases:()=>{if(!st.net)throw Error('offline')}}};
  window.webkit={messageHandlers:{bridge:{postMessage(){}}}};
  window.Capacitor={PluginHeaders:[m('Preferences','get','set')].concat(${!tips}?[]:[m('NativePurchases','getPurchases','getProducts','purchaseProduct','restorePurchases')]),
    nativePromise:async(p,f,o)=>{calls.push(f);await 0;return api[p][f](o||{})}, nativeCallback:(p,f,o,cb)=>{if(f==='addListener')(window.heard??={})[o.eventName]=cb;return Promise.resolve('1')}};
})()` });
const boot = async () => { await cmd('Page.navigate', { url: url + '?' + Math.random() }); return until("document.querySelector('#start')&&!document.querySelector('#start').hidden"); };
const go = s => js(`(document.querySelector(${JSON.stringify(s)}).click(),await new Promise(r=>setTimeout(r,120)),1)`);
const inside = (t, l, r, b, sels) => js(`${JSON.stringify(sels)}.flatMap(s=>{const e=[...document.querySelectorAll(s)].filter(e=>e.offsetParent);return e.length?e.map(e=>[s,e.getBoundingClientRect()]).filter(([s,q])=>q.left<${l}-1||q.top<${t}-1||q.right>innerWidth-${r}+1||q.bottom>innerHeight-${b}+1).map(([s,q])=>s+[q.left,q.top,q.right,q.bottom].map(Math.round)):[s+' missing']})`);

ok('boot', await boot()); ok('detected as app', await js("Shell.app&&document.documentElement.classList.contains('native')"));
ok('no requests leave the app', await js("performance.getEntriesByType('resource').every(e=>e.name.startsWith(location.origin))"));
ok('no service worker or manifest', await js("!document.querySelector('[rel=manifest]')&&!(await navigator.serviceWorker.getRegistration())"));
await js("(Snd.mute=true,__s.lang='zh-Hant',1)");
if (tips) {
await go('#tip'); ok('prices from store', await until("[...document.querySelectorAll('[data-buy]')].map(x=>x.textContent).join()==='HK$8.00,HK$22.00,HK$58.00'"));
for (const [m, k] of [['cancel', ''], ['wait', 'tipWait'], ['fail', 'tipFail']]) { await js(`(fake.mode='${m}',1)`); await go('[data-buy=chicken]'); ok('purchase ' + m, await js(`document.querySelector('.note').textContent===${k ? `t('${k}')` : "''"}&&!Shell.owned.length&&!document.querySelector('[data-buy=chicken]').disabled`)); }
await js("(fake.mode='ok',1)"); await go('[data-buy=chicken]');
ok('gift story + outfit', await js("!document.querySelector('#story').hidden&&Art.skin==='robe'&&__s.skin==='robe'&&!__s.seen.includes('tip_2')"));
await shot('gift'); await go('[data-skip]'); ok('back to tips, owned', await js("!!document.querySelector('[data-wear=robe]')&&!document.querySelector('[data-buy=chicken]')"));
await go('[data-wear=robe]'); ok('take outfit off', await js("Art.skin===''")); await go('[data-wear=robe]');
await go('#modal [data-close]'); await go('#start'); await js("(document.querySelector('#story').hidden||document.querySelector('[data-skip]').click(),1)");
await go('[data-go=album]'); ok('gift art in album', await js("!!document.querySelector('[data-pic=tip_2]')&&!document.querySelector('[data-pic=tip_1]')"));
await boot(); ok('outfit after restart', await js("Art.skin==='robe'"));
await js("(fake.net=false,keep(),1)"); await boot(); ok('outfit offline', await js("Art.skin==='robe'"));
await go('#tip'); ok('store offline message', await until("document.querySelector('.note').textContent===t('tipOff')"));
await go('[data-restore]'); ok('restore offline message', await js("document.querySelector('.note').textContent===t('tipOff')"));
await js("(fake.net=true,fake.own=[],keep(),heard.transactionUpdated({}),await new Promise(r=>setTimeout(r,150)),1)"); ok('refund takes outfit back', await js("Art.skin===''&&!Shell.owned.length"));
await js("(fake.own=['demonkingtower.tip.bathtub'],keep(),1)"); await go('[data-restore]'); ok('restore', await js("document.querySelector('.note').textContent===t('restored',1)&&Shell.owned.join()==='bathtub'"));
await go('[data-wear=gold]');
} else {
  ok('no tips anywhere', await js("!Shell.tips&&document.querySelector('#tip').hidden&&(document.querySelector('.settings').click(),!document.querySelector('[data-tips]'))&&!calls.some(f=>/urchase|roduct/.test(f))")); await go('#modal [data-close]');
  ok('every picture loads', await js("(await Promise.all(performance.getEntriesByType('resource').map(e=>fetch(e.name).then(r=>r.ok)))).every(Boolean)"));
}
// 系統清走 localStorage 之後攞返存檔
await js("(__s.souls=4321,Shell.save(JSON.stringify(__s)),1)"); await js("(localStorage.clear(),1)"); await boot(); // 測試用臨時 profile
ok('save restored from system copy', await until(`__s.souls===4321&&Art.skin==='${tips ? 'gold' : ''}'`));
// 瀏海
for (const [n, w, h, t, r, b, l] of [['portrait', 393, 852, 59, 0, 34, 0], ['landscape', 852, 393, 0, 59, 21, 59], ['se', 375, 667, 20, 0, 0, 0], ['se-land', 667, 375, 0, 0, 0, 0], ['ipad', 1024, 768, 24, 0, 20, 0]].filter(x => !process.argv[3] || x[0] === process.argv[3])) {
  await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await cmd('Emulation.setSafeAreaInsetsOverride', { insets: { top: t, right: r, bottom: b, left: l } });
  const bad = [];
  for (const lang of ['zh-Hant', 'en', 'es', 'fr', 'ko', 'ja', 'zh-Hans']) {
    await js(`(__s.lang='${lang}',Shell.save=()=>{},1)`); await js(`(localStorage.setItem('demon-king-tower-v1',JSON.stringify({...__s,lang:'${lang}'})),1)`); await boot(); await js('(Snd.mute=true,await new Promise(r=>setTimeout(r,900)),1)');
    const see = async (name, sels) => { bad.push(...(await inside(t, l, r, b, sels)).map(x => lang + ' ' + name + ' ' + x)); if (lang === 'zh-Hant' || lang === 'en' || lang === 'es' || lang === 'fr') await shot(`${n}-${lang}-${name}`); };
    await see('title', ['#start', ...(tips ? ['#tip'] : []), '#title .settings', '#title h1']); if (t || l) ok(`${n} ${lang} inset applied`, await js(`getComputedStyle(document.querySelector('#app')).paddingTop==='${t}px'`));
    if (tips) {
    bad.push(...await js(`(()=>{const a=document.querySelector('#tip').getBoundingClientRect(),h=document.createRange();h.selectNodeContents(document.querySelector('#title h1'));const b=h.getBoundingClientRect();return a.left<b.right&&b.left<a.right&&a.top<b.bottom-8&&b.top+8<a.bottom?['${lang} title touches tip button']:[]})()`));
    await go('#tip'); await until("!!document.querySelector('[data-buy]:not(:disabled)')"); await see('tips', ['#modal .btns button', '.tips button']);
    bad.push(...await js(`[...document.querySelectorAll('.tips button')].filter(e=>innerHeight<500||innerHeight>800).filter(e=>e.getBoundingClientRect().bottom>document.querySelector('.mb').getBoundingClientRect().bottom+1).map(e=>'${lang} tip button needs scrolling '+e.textContent)`));
    ok(`${n} ${lang} tips text fits`, await js("[...document.querySelectorAll('.tips *')].every(e=>e.scrollWidth<=e.clientWidth+2||e.tagName==='B'||e.tagName==='SMALL')&&document.querySelector('.mb').scrollWidth<=document.querySelector('.mb').clientWidth+1"));
    await go('#modal [data-close]');
    }
    await go('#start'); await js("(document.querySelector('#story').hidden||document.querySelector('[data-skip]').click(),document.querySelector('#modal').hidden||document.querySelector('#modal [data-close]').click(),1)");
    await see('tower', ['#fight', '#nav button']); await go('#fight'); await see('battle', ['#cards button', '#furnace', '#pause', '#auto']); await go('#pause'); await see('pause', ['#modal .btns button']); await go('[data-quit]');
  }
  ok(n + ' inside safe area', !bad.length, bad.join('\n  '));
}
await close(); srv.closeAllConnections(); srv.close(); process.exit(fail ? 1 : 0);
