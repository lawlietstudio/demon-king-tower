// 自動戰鬥：每半秒（戰場時間）諗一次。遊戲同 tools/sim.mjs 共用，所以難度就係照佢嘅水平調。
(function (g) {
  g.autoPlay = function (b) {
    if (b.over || b.t < (b.autoT || 0)) return;
    b.autoT = b.t + .5;
    const near = b.foes.some(f => f.x > 900), n = b.foes.length, boss = b.foes.some(f => f.boss);
    const charging = b.foes.some(f => f.st === 'special');
    // 有兵頂住先投資魔力爐
    const calm = b.fLv < 5 && !near && b.units.length >= Math.max(b.fLv + 1, n);
    if (calm && b.money >= b.fCost) b.upFurnace();
    const saving = calm && b.fLv < 5 && b.fCost <= b.cap;
    // 勇者蓄力：優先用咆哮，未得就用魔雷；兩招唔會同時浪費
    const has = id => b.skills.findIndex(k => k.s.id === id && k.cd <= 0);
    let stopped = false;
    if (charging) for (const id of ['roar', 'bolt']) { const i = has(id); if (i >= 0 && b.cast(i)) { stopped = true; break; } }
    if (!stopped) b.skills.forEach((k, i) => {
      if (k.cd > 0) return;
      const id = k.s.id;
      if (id === 'blood' ? b.units.length >= 4 && n >= 2 : id === 'roar' ? near : n >= 4 || boss) b.cast(i);
    });
    if (saving) return;      // 前線穩陣，儲魔力升爐
    // 由貴到平出兵；前排夠兩隻先出遠程
    const melee = b.units.filter(u => u.def.range < 140).length;
    const order = b.cards.map((c, i) => [c, i]).sort((x, y) => y[0].u.cost - x[0].u.cost);
    for (const [c, i] of order) if (c.cd <= 0 && b.money >= c.u.cost && (c.u.range < 140 || melee >= 2)) b.deploy(i);
  };
})(typeof window !== 'undefined' ? window : globalThis);
