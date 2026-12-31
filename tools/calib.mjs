// 難度校準：由試玩版存檔起，逐段搵一個 HARD 倍率，令普通水平嘅 bot 大約打 N 分鐘過到。node tools/calib.mjs [分鐘] [0=連第一部]，多核並行，大約兩三分鐘。出到嘅數字貼入 data.js 嘅 HARD。
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import '../js/data.js'; import '../js/battle.js'; import '../js/auto.js';
const D = DATA, PER = D.PER, target = +process.argv[2] || 58; let K = 1, CUR = 0, LAST = 1;
D.hard = n => n >= CUR ? K : LAST;
const P1 = [18, 25, 45, 50, 60, 65, 75], from = process.argv[3] === '0' ? 0 : 7;      // 第一部逐章目標分鐘
const rngOf = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);
// 真人手速：每秒諗一次，每次最多出一隻（遊戲嘅自動模式快過呢個）
const human = b => { if (b.t < (b.nextT || 0)) return; b.nextT = b.t + 1; b.autoT = 0; let n = 0; b.deploy = i => n++ < 1 && Battle.prototype.deploy.call(b, i); autoPlay(b); delete b.deploy; };
const play = (f, s, r, d) => { const b = new Battle(f, s, r, d); while (!b.over && b.t < 900) { b.step(1 / 30); b.ev.length = 0; human(b); } return b; };
const spend = s => { for (;;) { const o = [['lord', s.lord, 45], ['furnace', s.furnace, 50]]; for (const u of D.deck(s)) o.push(['u' + u.id, s.units[u.id], u.up]); for (const k of D.SKILLS) o.push(['s' + k.id, s.skills[k.id], k.up]);
  const c = o.map(x => [...x, D.upCost(x[2], x[1])]).sort((a, b) => a[3] - b[3])[0]; if (c[3] > s.souls) return; s.souls -= c[3]; if (c[0] === 'lord' || c[0] === 'furnace') s[c[0]]++; else if (c[0][0] === 'u') s.units[c[0].slice(1)]++; else s.skills[c[0].slice(1)]++; } };
function seg(s0, ch, dream, seed) {
  const s = structuredClone(s0), rng = rngOf(seed), P = dream ? s.dream : s; let min = 0, st = 0, tries = 0;
  for (let f = ch * PER; f < (ch + 1) * PER; f++) for (let n = 0; ; n++) {
    spend(s); const b = play(f, s, rng, dream), r = b.result(); tries++; min += (b.t + 15) / 60; s.souls += r.win ? r.base * 3 : r.base;
    if (r.win) { P.cleared = Math.max(P.cleared, f + 1); st += r.stars; if (!dream) D.join(s, f + 1); break; }
    if (min > 130 || n > 14) return { s, min: 999, st, tries };
    const q = play(f % PER ? f - 1 : !dream && ch < 7 ? Math.max(0, f - 1) : 55, s, rng, f % PER ? dream : false); min += (q.t + 15) / 60; tries++; s.souls += q.result().base;
  }
  return { s, min, st, tries };
}
if (!isMainThread) parentPort.on('message', m => { K = m.k; CUR = m.cur; LAST = m.last; parentPort.postMessage(seg(m.s, m.ch, m.dr, m.seed)); });
else {
const idle = Array.from({ length: Math.max(2, Math.min(20, cpus().length - 8)) }, () => new Worker(new URL(import.meta.url))), wait = [];
const next = () => { while (idle.length && wait.length) { const w = idle.pop(), [m, ok] = wait.shift(); w.once('message', x => { idle.push(w); ok(x); next(); }); w.postMessage(m); } };
const run = m => new Promise(ok => { wait.push([m, ok]); next(); });
const plan = [...D.CHAPTERS.map((_, i) => [i, false]), ...D.DREAMS.map((_, i) => [i, true])].sort((a, b) => D.at(a[0] * PER, a[1]) - D.at(b[0] * PER, b[1])).slice(from);
let S = [1, 2, 3].map(() => from ? D.trialSave() : D.newSave()), tot = 0; const out = [];
for (const [ch, dr] of plan) {
  const cur = D.at(ch * PER, dr), goal = !dr && ch < 7 ? P1[ch] : target; if (ch === 7 && !dr) { S = S.map(() => D.trialSave()); } let best = null;
  const scan = async (lo, hi, n) => { const ks = Array.from({ length: n }, (_, i) => Math.exp(lo + (hi - lo) * i / (n - 1))); const all = await Promise.all(ks.map(k => Promise.all(S.map((s, j) => run({ s, ch, dr, seed: 7919 * (j + 1) + ch, k, cur, last: LAST })))));
    all.forEach((r, i) => { const a = r.map(x => x.min).sort((p, q) => p - q)[1]; if (r.every(x => x.min < 900) && (!best || Math.abs(a - goal) < Math.abs(best.a - goal))) best = { a, k: ks[i], r }; }); };
  await scan(Math.log(.4), Math.log(14), 8); if (!best) throw new Error('冇一個倍率過到：' + ch + ' ' + dr);
  const m = Math.log(best.k); await scan(Math.max(Math.log(.4), m - .4), Math.min(Math.log(14), m + .4), 6);
  LAST = best.k; S = best.r.map(x => x.s); tot += best.a; out.push(+best.k.toFixed(2));
  console.log(dr ? D.DREAMS[ch].rule : '章' + (ch + 1), best.k.toFixed(2), best.r.map(x => `${x.min | 0}分/${x.tries}場/${x.st}★`).join(' '), 'L' + S[0].lord);
}
console.log('total h', (tot / 60).toFixed(1), JSON.stringify(out));
process.exit(0);
}
