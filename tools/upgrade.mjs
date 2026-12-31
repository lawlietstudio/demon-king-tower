// 升級效率：同一筆魂，擺落唔同地方，最多頂到幾強嘅敵人（1 = 冇升）。node tools/upgrade.mjs [層] [等級] [dream]
import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { cpus } from 'node:os';
import '../js/data.js'; import '../js/battle.js'; import '../js/auto.js';
const LO = +process.env.LO || 1.2, D = DATA, rngOf = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);
const DR = process.argv[4] === 'dream', F = +process.argv[2] || 69, LV = +process.argv[3] || 42;
const make = lv => { const s = D.newSave(); s.cleared = DR ? D.TOWER + 8 : F; s.lord = s.furnace = lv; for (const u of D.UNITS) s.units[u.id] = lv; for (const k of D.SKILLS) s.skills[k.id] = lv; return s; };
const base = (k, s) => k === 'lord' ? 45 : k === 'furnace' ? 50 : (D.UNITS.find(u => u.id === k) || D.SKILLS.find(x => x.id === k)).up;
const box = (k, s) => k === 'lord' || k === 'furnace' ? s : D.UNITS.some(u => u.id === k) ? s.units : s.skills;
function spend(s, keys, souls) { for (;;) { const [k, c] = keys.map(k => [k, D.upCost(base(k), box(k, s)[k])]).sort((a, b) => a[1] - b[1])[0]; if (c > souls || box(k, s)[k] >= D.MAX_LV) return; souls -= c; box(k, s)[k]++; } }
function power([keys, souls, prio, seeds]) {
  const s = make(LV); if (keys.length) spend(s, keys, souls);
  const win = k => { let w = 0; for (const seed of seeds) { const b = new Battle(F, s, rngOf(seed), DR); b.mul *= k; while (!b.over && b.t < 300) { b.step(1 / 30); b.ev.length = 0; autoPlay(b, prio); } w += b.over === 'win'; } return w / seeds.length; };
  // 逐格量勝率再加埋，好過二分法咁易俾運氣影響
  const x0 = Math.log(LO), d = .13; let a = 0; for (let i = 0; i < 12; i++) { const w = win(Math.exp(x0 + i * d)); a += w * d; if (!w && i > 2) break; } return Math.exp(x0 + a);
}
if (!isMainThread) parentPort.on('message', m => parentPort.postMessage(power(m)));
else {
  const idle = Array.from({ length: Math.max(2, Math.min(20, cpus().length - 6)) }, () => new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) })), wait = [];
  const next = () => { while (idle.length && wait.length) { const w = idle.pop(), [m, ok] = wait.shift(); w.once('message', x => { idle.push(w); ok(x); next(); }); w.postMessage(m); } };
  const run = (...m) => new Promise(ok => { wait.push([m, ok]); next(); });
  const avg = async (keys, souls, prio = {}) => { const a = await Promise.all([1, 2, 3, 4].map(i => run(keys, souls, prio, [i * 101, i * 211]))); return Math.exp(a.reduce((p, q) => p + Math.log(q), 0) / 4); };
  const U = D.deck(make(LV)).map(u => u.id), K = D.SKILLS.map(k => k.id), all = ['lord', 'furnace', ...U, ...K];
  const cost = all.reduce((a, k) => a + [0, 1].reduce((p, i) => p + D.upCost(base(k), LV + i), 0), 0);      // 夠全部升兩級咁多
  const only = ids => Object.fromEntries(U.map(u => [u, ids.includes(u) ? 2 : 0]));
  const b0 = await avg([], 0), row = {}; console.log(`第 ${F + 1} 層 Lv${LV}，${U.length} 種兵，魂 ${cost}，底 ${b0.toFixed(2)}`);
  const T = { '乜都最平先': all, '淨係兵': U, '淨係技能': K, ...Object.fromEntries(['lord', 'furnace', ...K, ...U].map(k => [k, [k]])), '魔王加兵': ['lord', ...U], '魔王加爐': ['lord', 'furnace'], '兵加技能': [...U, ...K], '魔王兵技能，唔升爐': ['lord', ...U, ...K] };
  await Promise.all(Object.entries(T).map(async ([n, k]) => { row[n] = await avg(k, cost) / b0; }));
  for (const [n, v] of Object.entries(row).sort((a, b) => b[1] - a[1])) console.log(v.toFixed(2), n);
  process.exit(0);
}
