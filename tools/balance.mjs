// 兵種平衡：每隻單打，同埋逐對配搭，最多頂到幾強嘅敵人（倍率，越大越勁）。淨係魔王普攻加兵，冇技能。node tools/balance.mjs [duo|tune]。tune 會印出每隻血同攻擊要乘幾多先拉到差唔多。
import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { cpus } from 'node:os';
import '../js/data.js'; import '../js/battle.js'; import '../js/auto.js';
const D = DATA, rngOf = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);
const STAGE = [[27, 18], [53, 34], [93, 74]];      // [層, 等級]
function power([f, lv], ids, mult = {}) {
  for (const u of D.UNITS) { u.base ||= [u.hp, u.atk]; const m = mult[u.id] || 1; u.hp = u.base[0] * m; u.atk = u.base[1] * m; }
  const s = D.newSave(); s.cleared = 120; s.lord = s.furnace = lv; for (const u of D.UNITS) s.units[u.id] = lv; s.deck = ids;
  const win = k => { let w = 0; for (const seed of [11, 22, 33]) { const b = new Battle(f, s, rngOf(seed)); b.skills = []; b.cards = b.cards.filter(c => ids.includes(c.u.id)); b.mul = D.baseMul(D.at(f)) * k; b.sharp = 1; while (!b.over && b.t < 300) { b.step(1 / 30); b.ev.length = 0; autoPlay(b); } w += b.over === 'win'; } return w >= 2; };
  let lo = Math.log(.01), hi = Math.log(5); for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (win(Math.exp(m))) lo = m; else hi = m; } return Math.exp((lo + hi) / 2);
}
if (!isMainThread) parentPort.on('message', ([st, ids, m]) => parentPort.postMessage(power(st, ids, m)));
else {
  const idle = Array.from({ length: Math.max(2, Math.min(24, cpus().length - 6)) }, () => new Worker(new URL(import.meta.url))), wait = [];
  const next = () => { while (idle.length && wait.length) { const w = idle.pop(), [m, ok] = wait.shift(); w.once('message', x => { idle.push(w); ok(x); next(); }); w.postMessage(m); } };
  const run = (st, ids, mult) => new Promise(ok => { wait.push([[st, ids, mult], ok]); next(); }), U = D.UNITS.map(u => u.id), gm = a => Math.exp(a.reduce((x, y) => x + Math.log(y), 0) / a.length);
  if (process.argv[2] === 'tune') {
    const m = Object.fromEntries(U.map(u => [u, 1])), T = u => { const x = D.UNITS.find(q => q.id === u); return .3 * Math.min(1, (x.cost / x.cd / 30)) ** .35; };
    for (let n = 0; n < 5; n++) { const p = await Promise.all(U.map(u => Promise.all(STAGE.map(st => run(st, [u], m))).then(gm))); console.log(U.map((u, i) => `${u} ${p[i].toFixed(2)}/${T(u).toFixed(2)} ×${m[u].toFixed(2)}`).join(' | ')); if (n < 4) U.forEach((u, i) => m[u] *= Math.max(.6, Math.min(1.7, (T(u) / p[i]) ** .7))); }
    process.exit(0);
  }
  const none = await Promise.all(STAGE.map(st => run(st, []))), solo = await Promise.all(U.map(u => Promise.all(STAGE.map(st => run(st, [u])))));
  console.log('冇兵', none.map(x => x.toFixed(2)).join(' '));
  const duo = {}; if (process.argv[2] === 'duo') await Promise.all(U.flatMap((a, i) => U.slice(i + 1).map(async b => { duo[a + b] = duo[b + a] = await run(STAGE[1], [a, b]); })));
  U.forEach((u, i) => { const d = U.filter(x => x !== u && duo[u + x]).map(x => [x, duo[u + x]]).sort((p, q) => q[1] - p[1]); console.log(u.padEnd(9), solo[i].map(x => x.toFixed(2)).join(' '), '| 平均', gm(solo[i]).toFixed(2), d.length ? `| 配搭 平均 ${gm(d.map(x => x[1])).toFixed(2)} 最好 ${d.slice(0, 3).map(x => x[0] + ' ' + x[1].toFixed(2)).join(', ')}` : ''); });
  process.exit(0);
}
