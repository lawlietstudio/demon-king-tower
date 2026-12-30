// 平衡模擬：node tools/sim.mjs [種子數] [起始種子]。用一個普通水平嘅 bot 由頭打到尾，數每層要打幾多次。
import '../js/data.js'; import '../js/battle.js'; import '../js/auto.js';
const D = globalThis.DATA, B = globalThis.Battle;
const rngOf = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);
export function play(floor, save, rng) {
  const b = new B(floor, save, rng);
  while (!b.over && b.t < 900) {
    b.step(1 / 30); b.ev.length = 0; globalThis.autoPlay(b);
    if (process.env.DBG && b.t % 10 < .5) console.log(b.t | 0, b.wave, b.units.length, b.foes.length, b.money | 0, b.lord.hp | 0, b.hero?.hp | 0);
  }
  return b;
}
function spend(s) {   // 平均咁升，偏好平嗰個
  for (;;) {
    const o = [['lord', s.lord, 45], ['furnace', s.furnace, 50]];
    for (const u of D.UNITS) if (u.floor <= s.cleared) o.push(['u' + u.id, s.units[u.id], u.up]);
    for (const k of D.SKILLS) if (k.floor <= s.cleared) o.push(['s' + k.id, s.skills[k.id], k.up]);
    const c = o.filter(x => x[1] < D.MAX_LV).map(x => [...x, D.upCost(x[2], x[1])]).sort((a, b) => a[3] - b[3])[0];
    if (!c || c[3] > s.souls) return; s.souls -= c[3];
    if (c[0] === 'lord' || c[0] === 'furnace') s[c[0]]++; else if (c[0][0] === 'u') s.units[c[0].slice(1)]++; else s.skills[c[0].slice(1)]++;
  }
}
const seeds = +process.argv[2] || 3, table = D.FLOORS.map(() => []);
const from = +process.argv[3] || 1;
for (let sd = from; sd < from + seeds; sd++) {
  const s = D.newSave(), rng = rngOf(sd * 7919);
  for (let f = 0; f < 24; f++) {
    let tries = 0, r, b;
    do { spend(s); tries++; b = play(f, s, rng); r = b.result(); s.souls += r.win ? r.base * 3 : r.base; } while (!r.win && tries < 15);
    table[f].push({ tries, t: b.t | 0, stars: r.stars, lord: s.lord, slime: s.units.slime, over: b.over });
    s.cleared = Math.max(s.cleared, f + 1);
  }
}
table.forEach((r, i) => console.log(`F${i + 1}`.padEnd(4), r.map(x => `${x.tries}次 ${x.t}s ${'*'.repeat(x.stars).padEnd(3)} L${x.lord}/s${x.slime}${x.over === 'win' ? '' : ' FAIL'}`).join('  |  ')));
