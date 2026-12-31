// 自動戰鬥：每半秒（戰場時間）諗一次。遊戲同 tools/sim.mjs 共用，所以難度就係照佢嘅水平調。
(function (g) {
  // prio：每種兵 0 至 3，0 唔出，數字大先出；冇寫就係 2
  g.autoPlay = function (b, prio = {}) {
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
    // 數字大先出，同數字由貴到平；前排夠兩隻先出遠程。數字大嘅未夠魔力，細數字就等佢，敵人逼近先有咩出咩
    const lv = c => prio[c.u.id] ?? 2, melee = b.units.filter(u => u.def.range < 140).length;
    const order = b.cards.map((c, i) => [c, i]).filter(x => lv(x[0]) > 0).sort((x, y) => lv(y[0]) - lv(x[0]) || y[0].u.cost - x[0].u.cost);
    const free = !order.some(x => x[0].u.range < 140); let save = 0;
    for (const [c, i] of order) {
      if (lv(c) < save) break;
      if (c.off || c.left === 0 || b.hold > 0 || c.cd > 0 || !(free || c.u.range < 140 || melee >= 2)) continue;
      if (b.money >= c.cost) b.deploy(i); else if (!near && c.cost <= b.cap) save = lv(c);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
