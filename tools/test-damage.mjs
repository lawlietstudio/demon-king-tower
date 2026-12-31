// 傷害排名要同敵人實際扣嘅血啱數（每關模擬一場，連晒 14 個夢）。node tools/test-damage.mjs
import '../js/data.js'; import '../js/battle.js'; import '../js/auto.js';
const D = DATA; let bad = 0;
const rngOf = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);
const s = D.trialSave(); s.lord = 60; for (const u of D.UNITS) s.units[u.id] = 60; for (const k of D.SKILLS) s.skills[k.id] = 40; s.deck = ['slime', 'mimic', 'hen', 'shroom', 'mummy', 'duck', 'mage', 'orc', 'dragon', 'bat'];
const hurt = Battle.prototype.hurt; let real = 0;
Battle.prototype.hurt = function (e, d, o) { const h = e.hp, n = e.dir > 0; const seen = e.revived; const was = real; const r = hurt.call(this, e, d, o); if (n && h > 0) real += Math.max(0, h - (e.hp > 0 && e.revived !== seen ? 0 : Math.max(0, e.hp))); return r; };
for (const [f, dr] of [...D.CHAPTERS.map((_, i) => [i * D.PER + 7, false]), ...D.DREAMS.map((_, i) => [i * D.PER + 5, true])]) {
  real = 0; const b = new Battle(f, s, rngOf(f + 1), dr); while (!b.over && b.t < 400) { b.step(1 / 30); b.ev.length = 0; autoPlay(b); }
  const sum = Object.values(b.dealt).reduce((a, x) => a + x, 0), ok = Math.abs(sum - real) <= real * 1e-6 && b.dealt.lord > 0 | b.rule === 'nap'; if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', dr ? b.rule : '章' + (f / D.PER + 1 | 0), Math.round(sum), Math.round(real), Object.keys(b.dealt).length);
}
process.exit(bad ? 1 : 0);
