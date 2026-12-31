// 平衡模擬：node tools/sim.mjs [種子數] [起始種子] [v=逐層]。用一個普通水平嘅 bot 由頭打到尾，睇每日（每章）要打幾耐、輸幾多次。
import '../js/data.js'; import '../js/battle.js'; import '../js/auto.js';
const D = globalThis.DATA, B = globalThis.Battle;
const rngOf = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);
export function play(floor, save, rng, dream) {
  const b = new B(floor, save, rng, dream);
  while (!b.over && b.t < 900) { b.step(1 / 30); b.ev.length = 0; globalThis.autoPlay(b); }
  return b;
}
function spend(s) {   // 平均咁升，偏好平嗰個
  for (;;) {
    const o = [['lord', s.lord, 45], ['furnace', s.furnace, 50]];
    for (const u of D.deck(s)) o.push(['u' + u.id, s.units[u.id], u.up]);
    for (const k of D.SKILLS) if (k.floor <= s.cleared) o.push(['s' + k.id, s.skills[k.id], k.up]);
    const c = o.filter(x => x[1] < D.MAX_LV).map(x => [...x, D.upCost(x[2], x[1])]).sort((a, b) => a[3] - b[3])[0];
    if (!c || c[3] > s.souls) return; s.souls -= c[3];
    if (c[0] === 'lord' || c[0] === 'furnace') s[c[0]]++; else if (c[0][0] === 'u') s.units[c[0].slice(1)]++; else s.skills[c[0].slice(1)]++;
  }
}
const seeds = +process.argv[2] || 3, from = +process.argv[3] || 1, detail = process.argv[4] === 'v', MAX = 25;
// 每日一段：先打晒所有章，再打發夢。START=trial 由試玩版存檔開始
const plan = [...D.CHAPTERS.map((_, i) => [i, false]), ...D.DREAMS.map((_, i) => [i, true])].sort((a, b) => D.at(a[0] * D.PER, a[1]) - D.at(b[0] * D.PER, b[1])).slice(process.env.START ? D.TOWER / D.PER : 0, +process.env.STOP || 99);
const days = plan.map(() => []), floors = plan.flatMap(([c, dr]) => [...Array(D.PER)].map((_, k) => [(dr ? '夢' : 'F') + (c * D.PER + k + 1)]));
for (let sd = from; sd < from + seeds; sd++) {
  const s = process.env.START ? D.trialSave() : D.newSave(), rng = rngOf(sd * 7919);
  for (let n = 0; n < plan.length; n++) {
    const [ch, dream] = plan[n], P = dream ? s.dream : s;
    const day = { sec: 0, tries: 0, stars: 0, stuck: 0 };
    s.souls += D.tribute(s.cleared, 12);
    for (let f = ch * D.PER; f < (ch + 1) * D.PER; f++) {
      let tries = 0, r, b;
      do {
        spend(s); tries++; b = play(f, s, rng, dream); r = b.result(); s.souls += r.win ? r.base * 3 : r.base; day.sec += b.t + 15;   // 15 秒：入場、升級
        if (!r.win && f) { b = play(dream ? D.TOWER - 1 : f - 1, s, rng); day.sec += b.t + 15; day.tries++; const q = b.result(); s.souls += q.base; }   // 輸咗就返落一層儲靈魂
      } while (!r.win && tries < MAX);
      day.tries += tries; day.stars += r.stars; if (!r.win) day.stuck++;
      floors[n * D.PER + f % D.PER].push(`${tries}次 ${b.t | 0}s ${'*'.repeat(r.stars).padEnd(3)} L${s.lord}`);
      P.cleared = Math.max(P.cleared, f + 1); if (!dream) D.join(s, f + 1);
    }
    day.lv = `L${s.lord}/s${s.units.slime}/爐${s.furnace}/技${s.skills.bolt}/龍${s.units.dragon}`; days[n].push(day);
  }
}
if (detail) floors.forEach(r => console.log(r.join('  |  ')));
let bad = 0;
days.forEach((d, i) => { bad += d.reduce((a, x) => a + x.stuck, 0); console.log(`${plan[i][1] ? '夢' + D.DREAMS[plan[i][0]].rule : '章'}${plan[i][0] + 1}`, d.map(x => `${Math.round(x.sec / 60)}分 ${x.tries}場 ${x.stars}★ ${x.lv}${x.stuck ? ' 卡關' + x.stuck : ''}`).join('  |  ')); });
process.exit(bad ? 1 : 0);
