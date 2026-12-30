// 遊戲數據：所有數值都喺呢度調。唔掂 DOM，node 模擬器都用同一份。
(function (g) {
  // 兵種。hp/atk 係 Lv1 數值；range/aoe/speed 用世界單位（戰場闊 1600）
  // names：三個形態，Lv10、Lv20 進化；tints：進化換色（魔塔傳統）
  const UNITS = [
    { id: 'slime', names: ['綠史萊姆', '紅史萊姆', '黑史萊姆王'], cost: 30, cd: 1.6, hp: 130, atk: 12, iv: 1.2, range: 50, speed: 55, kb: 2, h: 78, up: 18, floor: 0, trait: '便宜肉盾，頂住前排', tints: [['color', '#d81f2a', 1, '#ff8a80'], ['color', '#4b3a63', .85, '#8a78a8']] },
    { id: 'bat', names: ['小蝙蝠', '大蝙蝠', '紅蝙蝠'], cost: 50, cd: 2.4, hp: 95, atk: 20, iv: .8, range: 50, speed: 120, kb: 3, h: 84, fly: 46, up: 22, floor: 0, evade: .3, trait: '飛得快，三成機會閃避', tints: [['hue', '#2f7fe0', 1], ['hue', '#e02f3f', 1]] },
    { id: 'skeleton', names: ['骷髏人', '骷髏士兵', '骷髏隊長'], cost: 85, cd: 3.6, hp: 260, atk: 38, iv: 1.3, range: 62, speed: 60, kb: 2, h: 112, up: 30, floor: 1, revive: .4, trait: '死咗會砌返好一次', tints: [['color', '#6fb7d8', .45], ['color', '#d99a2b', .6]] },
    { id: 'mage', names: ['初級法師', '高級法師', '大法師'], cost: 140, cd: 5, hp: 150, atk: 58, iv: 2.4, range: 310, aoe: 75, speed: 45, kb: 2, h: 116, shot: '#8f7bff', up: 40, floor: 2, trait: '遠程範圍魔法', tints: [['hue', '#d9343f', 1], ['hue', '#9b35d9', 1]] },
    { id: 'golem', names: ['石頭人', '黑曜石人', '金剛石像'], cost: 180, cd: 7, hp: 1050, atk: 34, iv: 2.2, range: 62, speed: 34, kb: 1, h: 140, armor: .2, up: 46, floor: 4, trait: '超硬，受傷減兩成', tints: [['color', '#5a4a86', .7], ['color', '#58c8d8', .6]] },
    { id: 'ghost', names: ['幽靈', '怨靈', '冥靈'], cost: 160, cd: 6, hp: 270, atk: 46, iv: 1.6, range: 150, speed: 70, kb: 2, h: 112, fly: 16, up: 46, floor: 6, evade: .5, slow: 2.2, shot: '#7fe9ee', trait: '五成閃避，打中會減速', tints: [['color', '#a35bd6', .7], ['color', '#d8425a', .7]] },
    { id: 'orc', names: ['獸人', '獸人武士', '獸人酋長'], cost: 260, cd: 9, hp: 720, atk: 185, iv: 2.4, range: 78, aoe: 60, speed: 50, kb: 2, h: 138, heroMul: 1.5, up: 60, floor: 8, trait: '一棍掃一片，對勇者傷害 +50%', tints: [['hue', '#d0682a', 1], ['hue', '#b02a3a', 1, '#e08a80']] },
    { id: 'guard', names: ['金甲衛士', '金甲隊長', '冥甲隊長'], cost: 380, cd: 13, hp: 2100, atk: 115, iv: 1.7, range: 84, speed: 38, kb: 1, h: 142, armor: .3, steady: true, up: 78, floor: 11, trait: '重甲減傷三成，打唔退', tints: [['hue', '#d84a2a', 1], ['hue', '#7b45d0', 1]] },
    { id: 'vampire', names: ['吸血鬼', '血族伯爵', '血族大公'], cost: 480, cd: 16, hp: 1150, atk: 165, iv: 1, range: 72, speed: 88, kb: 3, h: 138, leech: .4, up: 95, floor: 14, trait: '快攻，傷害四成變回血', tints: [['hue', '#7a3be0', 1], ['hue', '#e0a92f', 1]] },
    { id: 'dragon', names: ['小魔龍', '魔龍', '滅世魔龍'], cost: 1000, cd: 34, hp: 2500, atk: 520, iv: 3.2, range: 340, aoe: 150, speed: 36, kb: 1, h: 200, shot: '#ff7a2a', up: 130, floor: 17, trait: '遠程龍息，大範圍毀滅', tints: [['hue', '#3b63e0', 1], ['color', '#4a2a6e', .8]] },
  ];

  // 冒險者。字母係關卡表用嘅代號
  const FOES = {
    w: { id: 'warrior', name: '劍士', hp: 180, atk: 22, iv: 1.3, range: 56, speed: 50, kb: 2, h: 116, gold: 14 },
    t: { id: 'thief', name: '盜賊', hp: 110, atk: 24, iv: .8, range: 50, speed: 108, kb: 3, h: 108, evade: .2, gold: 12 },
    a: { id: 'archer', name: '弓箭手', hp: 125, atk: 28, iv: 1.9, range: 270, speed: 48, kb: 2, h: 118, shot: '#ffe9b0', gold: 18 },
    p: { id: 'priest', name: '牧師', hp: 190, atk: 10, iv: 2.4, range: 230, speed: 44, kb: 2, h: 124, heal: 46, shot: '#fff2a8', gold: 24 },
    z: { id: 'wizard', name: '魔法師', hp: 160, atk: 44, iv: 2.8, range: 300, aoe: 80, speed: 40, kb: 2, h: 126, shot: '#ff9a3c', gold: 28 },
    k: { id: 'paladin', name: '聖騎士', hp: 850, atk: 42, iv: 1.8, range: 64, speed: 33, kb: 1, h: 132, armor: .25, gold: 42 },
    m: { id: 'monk', name: '武僧', hp: 420, atk: 30, iv: .65, range: 56, speed: 72, kb: 2, h: 114, gold: 30 },
  };

  // 每章一位勇者。sp：大招，會先蓄力，魔雷同咆哮可以打斷
  const HEROES = [
    { id: 'h1', img: 'h_1', name: '熱血勇者', hp: 2300, atk: 78, iv: 1.5, range: 92, aoe: 70, speed: 44, h: 168, armor: .05, sp: { name: '勇者斬', kind: 'slash', range: 240, mul: 2.6 }, rage: true, line: '魔王！今日就係你嘅末日！' },
    { id: 'h2', img: 'h_2', name: '冰劍勇者', hp: 2300, atk: 58, iv: 1, range: 96, aoe: 70, speed: 56, h: 168, evade: .15, armor: .05, sp: { name: '冰封領域', kind: 'freeze', range: 330, mul: 1.2 }, line: '冰與劍，會埋葬你嘅軍團。' },
    { id: 'h3', img: 'h_3', name: '屠龍勇者', hp: 2900, atk: 112, iv: 2.1, range: 110, aoe: 110, speed: 36, h: 196, armor: .2, sp: { name: '龍裂波', kind: 'wave', range: 560, mul: 1.9 }, line: '連龍我都劏，你算老幾？' },
    { id: 'h4', img: 'h_4', name: '聖光勇者', hp: 2350, atk: 95, iv: 1.5, range: 130, aoe: 100, speed: 44, h: 206, armor: .12, sp: { name: '天罰之光', kind: 'wave', range: 700, mul: 1.7 }, revive: .35, line: '光明，永不熄滅。' },
  ];

  const CHAPTERS = [
    { name: '苔蘚地牢', bg: 'bg_1' }, { name: '冰封書庫', bg: 'bg_2' },
    { name: '熔岩鍛造場', bg: 'bg_3' }, { name: '王座之巔', bg: 'bg_4' },
  ];

  // 24 層。每個字串係一波，字母=兵種，數字=數量；最後一波自動加勇者
  const F = (name, line, waves) => ({ name, line, waves: waves.split('|').map(s => s.trim()) });
  const FLOORS = [
    F('地牢入口', '呢座塔本來就係我嘅。逐層攞返嚟。', 'w2 | w3 | w2'),
    F('老鼠走廊', '有賊？喺我屋企偷嘢？', 't3 | w2 t2 | w3 t2 | t3'),
    F('滴水牢房', '射箭嗰個，企出嚟。', 'w3 | w2 a2 | t4 a1 | w3 a2'),
    F('食堂', '佢哋仲食埋我啲宵夜。', 'w4 | a3 t3 | w4 p1 | w3 a2 p1'),
    F('地下水道', '濕咗件披風，好嬲。', 't6 | w4 a2 | w3 a2 p1 | t5 a3 | w4 p1'),
    F('典獄長室', '第一把鎖匙，到手。', 'w5 a2 | t6 p1 | k1 w3 a2 | w4 a3 p2 | k1 w3 p1'),
    F('結霜樓梯', '凍到我隻角都結冰。', 'w5 | a4 w3 | z2 w4 | k1 a3 p1 | z2 w4'),
    F('閱覽室', '圖書館，請保持安靜地死。', 't8 | z2 w5 | k2 a3 | t6 z2 p1 | k1 z2 p1'),
    F('禁書區', '本《魔王戀愛日記》唔准掂！', 'k2 w3 | m3 a3 | z3 w5 | m3 p2 a3 | k2 z2'),
    F('冰柱長廊', '小心頭頂。我講緊佢哋。', 'm4 | a6 k1 | z3 m2 p1 | t8 z2 | k2 a4 p2 | m4 z2'),
    F('星象室', '占星話你今日冇運行。', 'k2 a4 | t10 | m4 z3 | k2 z2 p2 | a6 m3 | k2 m2 p2'),
    F('館長之間', '第二把鎖匙，到手。', 'm5 a3 | k3 p2 | z4 w6 | t8 m4 | k3 a4 z2 p1 | k2 m3 p2'),
    F('煤炭倉', '終於暖返少少。', 'w10 | k3 a4 | m6 p1 | z4 k2 | t10 a5 | k3 z2 p1'),
    F('風箱室', '熱辣辣，正。', 'm6 a4 | k3 z3 | t12 p2 | m5 z3 p1 | k4 a5 | m5 z2 p2'),
    F('鎖鏈橋', '跌落去唔好搵我。', 'k4 | a8 w6 | m6 z4 | t12 m3 | k4 p3 a4 | k3 m4 p1'),
    F('武器庫', '啲劍全部都係我出錢㗎！', 'w12 a5 | k4 z3 p1 | m8 | a8 k2 p2 | z5 m4 | k4 z3 p2'),
    F('熔爐核心', '出嚟，我條龍。佢肚餓。', 'k5 a4 | m8 p2 | z6 w8 | t14 m4 | k5 z3 p2 | m6 a6 | k4 z3 p2'),
    F('鑄劍師殿', '第三把鎖匙，到手。', 'm7 a4 | k4 z4 | t14 z2 | k4 p2 a5 | m6 z3 p1 | k3 m4 p1'),
    F('染血花園', '玫瑰係我種嘅，唔好踩。', 'k5 a6 | m8 p2 | z6 k3 | t15 a5 | k5 z4 p2 | m6 z3 p1'),
    F('肖像畫廊', '全部都係我。好靚仔。', 'm9 z3 | k6 p3 | a10 w10 | z7 m5 | t16 k3 | k6 a6 p3 | m7 z4 p2'),
    F('月光舞廳', '跳舞？你哋唔配。', 'k6 z4 | m10 a5 | t18 p3 | z7 k4 | m9 a7 p2 | k7 z4 p3 | k5 m6 p2'),
    F('四天王之間', '個個去咗度假，得我一個。', 'k7 a6 | m10 z5 | w16 p4 | k6 m6 | z8 a8 | t18 m6 | k7 z5 p3'),
    F('王座前廳', '我聞到王座嘅味。', 'm11 z4 | k8 p3 | a12 k4 | z9 m6 | t20 z4 | k8 a8 p3 | m10 k3 p3'),
    F('魔王寶座', '呢張櫈，係我嘅。', 'k8 a7 | m12 z4 | t20 a7 | k8 z5 p3 | m11 p3 z4 | k8 a8 p3 | k6 m7 z4 p2'),
  ];

  const SKILLS = [
    { id: 'meteor', name: '隕石術', cd: 16, floor: 0, up: 50, desc: '轟向敵人最密集嘅位置' },
    { id: 'roar', name: '魔王咆哮', cd: 24, floor: 3, up: 45, desc: '震退全場敵人並減速，打斷大招' },
    { id: 'blood', name: '血之盛宴', cd: 34, floor: 5, up: 55, desc: '全軍回血，兼且攻擊同速度大增' },
    { id: 'bolt', name: '滅世魔雷', cd: 45, floor: 9, up: 70, desc: '雷擊全場，暈眩敵人，打斷大招' },
  ];

  const MAX_LV = 30;
  const stageOf = lv => lv >= 20 ? 2 : lv >= 10 ? 1 : 0;
  const pow = Math.pow;
  g.DATA = {
    UNITS, FOES, HEROES, CHAPTERS, FLOORS, SKILLS, MAX_LV, stageOf,
    W: 1600, LORD_X: 1490,
    foeMul: n => pow(1.13, n),                                   // n 由 0 起
    unitStat: (u, lv) => { const m = pow(1.09, lv - 1) * pow(1.2, stageOf(lv)); return { hp: u.hp * m, atk: u.atk * m }; },
    lordStat: lv => ({ hp: 1500 * pow(1.1, lv - 1), atk: 34 * pow(1.1, lv - 1) }),
    skillStat: (id, lv, lord) => {
      const p = pow(1.07, lv - 1) * pow(1.1, lord - 1);
      return { meteor: { dmg: 260 * p, r: 170 }, roar: { dmg: 40 * p, push: 260 + 6 * lv, slow: 4 + .1 * lv }, blood: { heal: .3 + .01 * lv, dur: 7 + .15 * lv, atk: 1.4 + .015 * lv }, bolt: { dmg: 300 * p, stun: 2 + .05 * lv } }[id];
    },
    furnace: lv => ({ start: 90 + 12 * (lv - 1), rate: 13 + 1.1 * (lv - 1), cap: 220 + 30 * (lv - 1) }),
    upCost: (base, lv) => Math.round(base * pow(1.17, lv - 1)),
    reward: n => Math.round(90 * pow(1.15, n)),
    unlocks: n => ({ units: UNITS.filter(u => u.floor === n), skills: SKILLS.filter(s => s.floor === n) }),
    newSave: () => ({ v: 1, souls: 0, cleared: 0, stars: {}, lord: 1, furnace: 1, units: Object.fromEntries(UNITS.map(u => [u.id, 1])), skills: Object.fromEntries(SKILLS.map(s => [s.id, 1])), mute: false, speed: 1, auto: false }),
  };
})(typeof window !== 'undefined' ? window : globalThis);
