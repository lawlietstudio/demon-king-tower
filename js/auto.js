// 自動戰鬥：每半秒（戰場時間）諗一次。遊戲同 tools/sim.mjs 共用，所以難度就係照佢嘅水平調。
(function (g) {
  // plan：玩家嘅自動設定 { off: [唔好出嘅兵], order: [優先次序] 或 null }，冇就跟預設
  g.autoPlay = function (b, plan) {
    if (b.over || b.t < (b.autoT || 0)) return;
    b.autoT = b.t + .5;
    const near = b.foes.some(f => f.x > 900), n = b.foes.length, boss = b.foes.some(f => f.boss);
    const charging = b.foes.some(f => f.st === 'special');
    // 勇者蓄力：優先用咆哮，未得就用魔雷；兩招唔會同時浪費
    const has = id => b.skills.findIndex(k => k.s.id === id && k.cd <= 0);
    let stopped = false;
    if (charging) for (const id of ['roar', 'bolt']) { const i = has(id); if (i >= 0 && b.cast(i)) { stopped = true; break; } }
    if (!stopped) b.skills.forEach((k, i) => {
      if (k.cd > 0) return;
      const id = k.s.id;
      if (id === 'blood' ? b.units.length >= 4 && n >= 2 : id === 'roar' ? near : n >= 4 || boss) b.cast(i);
    });
    // 預設由貴到平出兵，前排夠兩隻先出遠程。玩家排咗次序就跟佢：排先嘅未夠魔力會儲住等，敵人逼近先有咩出咩
    const rank = plan && plan.order, no = plan ? plan.off : [], pos = u => { const i = rank ? rank.indexOf(u.id) : 0; return i < 0 ? 99 : i; };
    const melee = b.units.filter(u => u.def.range < 140).length;
    const order = b.cards.map((c, i) => [c, i]).filter(x => !no.includes(x[0].u.id)).sort((x, y) => pos(x[0].u) - pos(y[0].u) || y[0].u.cost - x[0].u.cost);
    const free = rank || !order.some(x => x[0].u.range < 140);
    for (const [c, i] of order) {
      if (c.off || c.left === 0 || b.hold > 0 || c.cd > 0) continue;
      if (b.money < c.cost) { if (rank && !near && c.cost <= b.cap) break; continue; }
      if (free || c.u.range < 140 || melee >= 2) b.deploy(i);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
