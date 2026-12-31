// 遊戲數據：所有數值都喺呢度調。唔掂 DOM，node 模擬器都用同一份。
(function (g) {
  // 兵種。hp/atk 係 Lv1 數值；range/aoe/speed 用世界單位（戰場闊 1600）
  // names：三個形態，Lv10、Lv20 進化，圖係 u_id、u_id_1、u_id_2
  const UNITS = [
    { id: 'slime', names: ['綠史萊姆', '紅史萊姆', '黑史萊姆王'], cost: 30, cd: 1.6, hp: 390, atk: 36, iv: 1.2, range: 50, aoe: 45, speed: 55, kb: 2, h: 78, up: 18, floor: 0, trait: '便宜肉盾，頂住前排' },
    { id: 'bat', names: ['小蝙蝠', '大蝙蝠', '紅蝙蝠'], cost: 50, cd: 2.4, hp: 153, atk: 32, iv: .8, range: 50, aoe: 45, speed: 120, kb: 3, h: 84, fly: 46, up: 22, floor: 0, evade: .3, trait: '飛得快，三成機會閃避' },
    { id: 'skeleton', names: ['骷髏人', '骷髏士兵', '骷髏隊長'], cost: 85, cd: 3.6, hp: 380, atk: 56, iv: 1.3, range: 62, aoe: 55, speed: 60, kb: 2, h: 112, up: 30, floor: 1, revive: .4, trait: '死咗會砌返好一次' },
    { id: 'mage', names: ['初級法師', '高級法師', '大法師'], cost: 140, cd: 5, hp: 189, atk: 73, iv: 2.4, range: 310, aoe: 75, speed: 45, kb: 2, h: 116, shot: '#8f7bff', up: 40, floor: 3, trait: '遠程範圍魔法' },
    { id: 'golem', names: ['石頭人', '黑曜石人', '金剛石像'], cost: 180, cd: 7, hp: 1290, atk: 42, iv: 2.2, range: 62, aoe: 65, speed: 34, kb: 1, h: 140, armor: .2, up: 46, floor: 8, trait: '超硬，受傷減兩成' },
    { id: 'ghost', names: ['幽靈', '怨靈', '冥靈'], cost: 160, cd: 6, hp: 198, atk: 34, iv: 1.6, range: 150, aoe: 60, speed: 70, kb: 2, h: 112, fly: 16, up: 46, floor: 12, evade: .5, slow: 2.2, shot: '#7fe9ee', trait: '五成閃避，打中會減速' },
    { id: 'orc', names: ['獸人', '獸人武士', '獸人酋長'], cost: 260, cd: 9, hp: 720, atk: 185, iv: 2.4, range: 78, aoe: 75, speed: 50, kb: 2, h: 138, heroMul: 1.5, up: 60, floor: 16, trait: '一棍掃一片，對勇者傷害 +50%' },
    { id: 'guard', names: ['金甲衛士', '金甲隊長', '冥甲隊長'], cost: 380, cd: 13, hp: 1200, atk: 66, iv: 1.7, range: 84, aoe: 65, speed: 38, kb: 1, h: 142, armor: .3, steady: true, up: 78, floor: 24, trait: '重甲減傷三成，打唔退' },
    { id: 'dragon', names: ['小魔龍', '魔龍', '滅世魔龍'], cost: 1000, cd: 34, hp: 870, atk: 181, iv: 3.2, range: 340, aoe: 150, speed: 36, kb: 1, h: 200, shot: '#ff7a2a', up: 130, floor: 32, trait: '遠程龍息，大範圍毀滅' },
    { id: 'vampire', names: ['吸血鬼', '血族伯爵', '血族大公'], cost: 480, cd: 16, hp: 550, atk: 79, iv: 1, range: 72, aoe: 70, speed: 88, kb: 3, h: 138, leech: .4, up: 95, floor: 40, trait: '快攻，傷害四成變回血' },
    // 第二部加入嘅魔物，名喺 js/lang2/
    { id: 'mimic', cost: 120, cd: 5, hp: 590, atk: 75, iv: 1.5, range: 60, aoe: 55, speed: 62, kb: 2, h: 104, up: 44, floor: 64, bounty: 30 },
    { id: 'hen', cost: 75, cd: 4.5, hp: 146, atk: 32, iv: .7, range: 48, aoe: 40, speed: 100, kb: 2, h: 70, up: 26, floor: 72, pack: 3 },
    { id: 'shroom', cost: 110, cd: 5, hp: 360, atk: 68, iv: 1.6, range: 58, aoe: 60, speed: 48, kb: 1, h: 98, up: 40, floor: 80, burst: 3.5 },
    { id: 'mummy', cost: 300, cd: 10, hp: 1070, atk: 78, iv: 1.5, range: 70, aoe: 60, speed: 42, kb: 1, h: 128, armor: .1, up: 64, floor: 88, wrap: .3 },
    { id: 'duck', cost: 850, cd: 30, hp: 2570, atk: 80, iv: 2.2, range: 100, aoe: 90, speed: 30, kb: 1, h: 210, steady: true, up: 120, floor: 96, bump: 90 },
  ];

  // 每隻魔物一招：打緊交先會儲，儲滿就自動出。cd 秒數；名同介紹喺 js/lang2/ 嘅 moves
  const MOVES = { slime: { cd: 8, mul: 2.6, r: 90 }, bat: { cd: 7, mul: .8, r: 230 }, skeleton: { cd: 9, mul: 1.3, r: 260 }, mage: { cd: 11, mul: 1.7, r: 130 }, golem: { cd: 10, mul: 2, r: 210 }, ghost: { cd: 9, mul: .9, r: 220 }, orc: { cd: 10, mul: .5, r: 130 }, guard: { cd: 12, mul: 0, r: 240 }, dragon: { cd: 13, mul: .8, r: 460 }, vampire: { cd: 9, mul: 1.7, r: 190 }, mimic: { cd: 9, mul: 3.4, r: 110 }, hen: { cd: 7, mul: 1.6, r: 150 }, shroom: { cd: 9, mul: .5, r: 170 }, mummy: { cd: 10, mul: .7, r: 240 }, duck: { cd: 12, mul: 1.1, r: 380 } };
  // 每次普通攻擊嘅樣：cut 斬、claw 爪、smash 砸地、thrust 突刺、bite 咬、punch 拳；遠程嘅寫飛咩過去
  const LOOK = { slime: 'splat', bat: 'claw', skeleton: 'cut', mage: 'orb', golem: 'smash', ghost: 'wisp', orc: 'smash', guard: 'cut', dragon: 'fire', vampire: 'claw', mimic: 'bite', hen: 'punch', shroom: 'punch', mummy: 'roll', duck: 'smash',
    warrior: 'cut', thief: 'cut', archer: 'arrow', priest: 'holy', wizard: 'fire', paladin: 'smash', monk: 'punch', ninja: 'cut', lancer: 'thrust', gunner: 'ball', villager: 'thrust', chicken: 'punch', clerk: 'paper', bather: 'smash', student: 'cut', sales: 'punch', bailiff: 'smash', fake: 'cut',
    h1: 'cut', h2: 'cut', h5: 'thrust', h3: 'smash', h6: 'thrust', h7: 'cut', h4: 'cut', h8: 'smash', h9: 'roll', h10: 'smash', h11: 'thrust', h12: 'punch', h13: 'smash', h14: 'smash', h15: 'smash' };
  const GAP = 30;      // 近戰企開啲打，唔好疊住

  // 冒險者。字母係關卡表用嘅代號
  const FOES = {
    w: { id: 'warrior', name: '劍士', hp: 180, atk: 22, iv: 1.3, range: 56, speed: 50, kb: 2, h: 116, gold: 14 },
    t: { id: 'thief', name: '盜賊', hp: 110, atk: 24, iv: .8, range: 50, speed: 108, kb: 3, h: 108, evade: .2, gold: 12 },
    a: { id: 'archer', name: '弓箭手', hp: 125, atk: 28, iv: 1.9, range: 270, speed: 48, kb: 2, h: 118, shot: '#ffe9b0', gold: 18 },
    p: { id: 'priest', name: '牧師', hp: 190, atk: 10, iv: 2.4, range: 230, speed: 44, kb: 2, h: 124, heal: 46, shot: '#fff2a8', gold: 24 },
    z: { id: 'wizard', name: '魔法師', hp: 160, atk: 44, iv: 2.8, range: 300, aoe: 80, speed: 40, kb: 2, h: 126, shot: '#ff9a3c', gold: 28 },
    k: { id: 'paladin', name: '聖騎士', hp: 850, atk: 42, iv: 1.8, range: 64, speed: 33, kb: 1, h: 132, armor: .25, gold: 42 },
    m: { id: 'monk', name: '武僧', hp: 420, atk: 30, iv: .65, range: 56, speed: 72, kb: 2, h: 114, gold: 30 },
    n: { id: 'ninja', name: '忍者', hp: 240, atk: 56, iv: 1.1, range: 54, speed: 118, kb: 2, h: 112, evade: .35, gold: 28 },
    l: { id: 'lancer', name: '重槍兵', hp: 640, atk: 92, iv: 2, range: 120, aoe: 40, speed: 60, kb: 1, h: 138, armor: .1, gold: 42 },
    g: { id: 'gunner', name: '炮手', hp: 300, atk: 84, iv: 3.2, range: 380, aoe: 95, speed: 36, kb: 2, h: 118, shot: '#ffb13c', gold: 40 },
    v: { id: 'villager', hp: 330, atk: 34, iv: 1.6, range: 88, speed: 46, kb: 2, h: 116, gold: 20 },
    c: { id: 'chicken', hp: 120, atk: 26, iv: .6, range: 48, speed: 96, kb: 3, h: 74, flock: true, gold: 8 },   // 死一隻，其他會嬲
    o: { id: 'clerk', hp: 170, atk: 30, iv: 2, range: 250, speed: 44, kb: 2, h: 118, slow: 2.5, shot: '#fff', gold: 24 },
    s: { id: 'bather', hp: 900, atk: 58, iv: 1.7, range: 66, speed: 40, kb: 1, h: 134, regen: .025, gold: 38 },
    e: { id: 'student', hp: 105, atk: 21, iv: .8, range: 50, speed: 92, kb: 3, h: 88, gold: 8 },
    b: { id: 'sales', hp: 330, atk: 36, iv: 1.2, range: 60, speed: 66, kb: 2, h: 122, steal: .02, gold: 34 },     // 打中偷魔力
    j: { id: 'bailiff', hp: 1350, atk: 74, iv: 2, range: 72, speed: 32, kb: 1, h: 146, armor: .3, steady: true, seal: 3, gold: 52 },      // 打中令一張卡遲啲先用得
    x: { id: 'fake', img: 'u_slime', hp: 420, atk: 48, iv: 1.3, range: 60, speed: 55, kb: 2, h: 100, gold: 30 },      // 山寨魔物：出場時隨機扮成我哋一隻
  };

  // 每章一位勇者。sp：大招，會先蓄力，魔雷同咆哮可以打斷
  const HEROES = [
    { id: 'h1', img: 'h_1', name: '熱血勇者', hp: 2300, atk: 78, iv: 1.5, range: 92, aoe: 70, speed: 44, h: 168, armor: .05, sp: { name: '勇者斬', kind: 'slash', range: 240, mul: 2.6 }, rage: true, line: '魔王！今日就係你嘅末日！' },
    { id: 'h2', img: 'h_2', name: '冰劍勇者', hp: 2300, atk: 58, iv: 1, range: 96, aoe: 70, speed: 56, h: 168, evade: .15, armor: .05, sp: { name: '冰封領域', kind: 'freeze', range: 330, mul: 1.2 }, line: '冰與劍，會埋葬你嘅軍團。' },
    { id: 'h5', img: 'h_5', name: '花劍勇者', hp: 2300, atk: 74, iv: .9, range: 104, aoe: 60, speed: 58, h: 172, evade: .2, armor: .05, sp: { name: '荊棘汲取', kind: 'drain', range: 300, mul: 1.5 }, line: '玫瑰有刺，我把劍都係。' },
    { id: 'h3', img: 'h_3', name: '屠龍勇者', hp: 2900, atk: 112, iv: 2.1, range: 110, aoe: 110, speed: 36, h: 196, armor: .2, sp: { name: '龍裂波', kind: 'wave', range: 560, mul: 1.9 }, line: '連龍我都劏，你算老幾？' },
    { id: 'h6', img: 'h_6', name: '假面勇者', hp: 2500, atk: 88, iv: 1.2, range: 120, aoe: 80, speed: 50, h: 180, evade: .15, armor: .08, sp: { name: '群演登場', kind: 'summon', range: 260, mul: 1.1 }, line: '今晚呢場戲，由你壓軸仆低。' },
    { id: 'h7', img: 'h_7', name: '時鐘勇者', hp: 2800, atk: 104, iv: 1.7, range: 140, aoe: 110, speed: 38, h: 192, armor: .18, sp: { name: '時間停頓', kind: 'time', range: 460, mul: 1 }, line: '你嘅時間，淨返三分鐘。' },
    { id: 'h4', img: 'h_4', name: '聖光勇者', hp: 2250, atk: 90, iv: 1.5, range: 130, aoe: 100, speed: 44, h: 206, armor: .12, sp: { name: '天罰之光', kind: 'wave', range: 700, mul: 1.7 }, revive: .35, line: '光明，永不熄滅。' },
    // 第二部「反攻人間」
    { id: 'h8', img: 'h_8', hp: 3000, atk: 76, iv: 1.8, range: 130, aoe: 90, speed: 34, h: 150, armor: .1, sp: { kind: 'sleep', range: 520, mul: .4, adds: 'cccc' } },
    { id: 'h9', img: 'h_9', hp: 2500, atk: 84, iv: 1.2, range: 150, aoe: 70, speed: 44, h: 172, evade: .1, armor: .08, sp: { kind: 'queue', range: 480, mul: .7 } },
    { id: 'h10', img: 'h_10', hp: 2700, atk: 92, iv: 1.5, range: 120, aoe: 100, speed: 42, h: 176, armor: .1, sp: { kind: 'splash', range: 420, mul: 1.3 } },
    { id: 'h11', img: 'h_11', hp: 2500, atk: 88, iv: 1.6, range: 180, aoe: 70, speed: 40, h: 196, armor: .08, sp: { kind: 'exam', range: 700, mul: .4, adds: 'eeee' } },
    { id: 'h12', img: 'h_12', hp: 3000, atk: 86, iv: 1.6, range: 120, aoe: 90, speed: 46, h: 176, armor: .15, sp: { kind: 'tax', range: 460, mul: .8 } },
    { id: 'h13', img: 'h_13', hp: 2900, atk: 120, iv: 2.2, range: 130, aoe: 120, speed: 34, h: 170, armor: .2, sp: { kind: 'gavel', range: 300, mul: 2.4 } },
    { id: 'h14', img: 'h_14', hp: 2900, atk: 94, iv: 1.4, range: 130, aoe: 90, speed: 40, h: 186, armor: .15, sp: { kind: 'order', range: 380, mul: .8, adds: 'klk' } },
    { id: 'h15', img: 'h_15', hp: 3300, atk: 104, iv: 1.4, range: 200, aoe: 110, speed: 36, h: 214, armor: .15, sp: { kind: 'copy', range: 600, mul: 1.1 } },
  ];

  // 每章 PER 層，最後一層係「真」勇者。份量以每日玩約一個鐘、一日一章去調，但冇任何時間限制
  const PER = 8;
  const CHAPTERS = [
    { name: '苔蘚地牢', bg: 'bg_1' }, { name: '冰封書庫', bg: 'bg_2' }, { name: '荊棘溫室', bg: 'bg_5' }, { name: '熔岩鍛造場', bg: 'bg_3' },
    { name: '幽魂劇院', bg: 'bg_6' }, { name: '星辰鐘樓', bg: 'bg_7' }, { name: '王座之巔', bg: 'bg_4' },
    ...[8, 9, 10, 11, 12, 13, 14, 15].map(n => ({ bg: 'bg_' + n })),
  ];
  const TOWER = 56;      // 第一部（奪塔）嘅層數；之後係第二部，文字喺 js/lang2/

  // 每個字串係一波，字母=兵種，數字=數量；最後一波自動加勇者
  const F = (name, line, waves) => ({ name, line, waves: waves.split('|').map(s => s.trim()) });
  const FLOORS = [
    F('地牢入口', '呢座塔本來就係我嘅。逐層攞返嚟。', 'w2 | w3 | w2'),
    F('老鼠走廊', '有賊？喺我屋企偷嘢？', 't3 | w2 t2 | w3 t2 | t3'),
    F('滴水牢房', '射箭嗰個，企出嚟。', 'w3 | w2 a2 | t4 a1 | w3 a2'),
    F('食堂', '佢哋仲食埋我啲宵夜。', 'w4 | a3 t3 | w4 p1 | w3 a2 p1'),
    F('地下水道', '濕咗件披風，好嬲。', 't6 | w4 a2 | w3 a2 p1 | t5 a3 | w4 p1'),
    F('發霉儲物室', '啲冬菇唔係畀你哋打邊爐㗎。', 'w5 | t5 a2 | w4 p2 | a4 w3 | w4 a2 p1'),
    F('鐵閘迴廊', '道閘係向外開。唔好再推喇。', 'w4 a3 | t7 | k1 w3 | a4 p1 w2 | t5 w3 p1'),
    F('典獄長室', '第一把鎖匙，到手。', 'w5 a2 | t6 p1 | k1 w3 a2 | w4 a3 p2 | k1 w3 p1'),

    F('結霜樓梯', '凍到我隻角都結冰。', 'w5 | a4 w3 | z2 w4 | k1 a3 p1 | z2 w4'),
    F('閱覽室', '圖書館，請保持安靜地死。', 't8 | z2 w5 | k2 a3 | t6 z2 p1 | k1 z2 p1'),
    F('禁書區', '本《魔王戀愛日記》唔准掂！', 'k2 w3 | m3 a3 | z3 w5 | m3 p2 a3 | k2 z2'),
    F('冰柱長廊', '小心頭頂。我講緊佢哋。', 'm4 | a6 k1 | z3 m2 p1 | t8 z2 | k2 a4 p2 | m4 z2'),
    F('冰封閣樓', '我細個啲玩具…喂，放低隻熊仔！', 'z4 | k2 w4 | a5 p2 | m4 z2 | t9 a2 | k2 z2 p1'),
    F('星象室', '占星話你今日冇運行。', 'k2 a4 | t10 | m4 z3 | k2 z2 p2 | a6 m3 | k2 m2 p2'),
    F('無聲長廊', '噓。死都要細聲啲死。', 'm5 | z4 w4 | k3 a3 | t10 p2 | m4 z3 | k2 a4 p2'),
    F('館長之間', '第二把鎖匙，到手。', 'm5 a3 | k3 p2 | z4 w6 | t8 m4 | k3 a4 z2 p1 | k2 m3 p2'),

    F('玻璃門廳', '入嚟記得抹腳。', 'n3 | w7 a3 | k2 n2 | t8 n2 | m4 z2 | n3 k2 p1'),
    F('食人花圃', '佢哋今朝未食早餐。', 'n4 a3 | k3 z2 | t10 n2 | m5 p2 | z4 w5 | n4 k2 p1'),
    F('藤蔓迷宮', '行錯路？係我設計㗎。', 't12 | n5 p1 | k3 a4 | m5 z3 | n4 a5 | k3 z2 p2'),
    F('毒菇暖房', '唔好試食。算，試啦。', 'z5 | k3 p2 | n5 w5 | a7 k2 | m6 z2 p1 | n5 k2 p1'),
    F('蜂巢溫室', '啲蜜糖係我搽多士用嘅！', 'n6 | t12 a3 | k4 z2 | m6 n2 | a8 p2 | k3 n4 p1'),
    F('噴水池庭', '邊個攞咗我啲許願錢？', 'k3 a5 | n5 z3 | w12 p3 | m7 a3 | t12 n3 | k4 z3 p2'),
    F('荊棘王庭', '行慢啲，啲刺好鋒利。', 'n7 | k4 a4 | z5 m4 | t14 p2 | n5 k3 | m6 z3 p2'),
    F('花劍決鬥場', '第三把鎖匙，到手。', 'm7 a3 | k4 z3 | n8 p2 | t13 z2 | k4 a5 p2 | n5 m4 p1'),

    F('煤炭倉', '終於暖返少少。', 'l2 w6 | k3 a4 | m6 p1 | l3 z3 | t10 a5 | l2 k2 p1'),
    F('風箱室', '熱辣辣，正。', 'm6 a4 | l3 p1 | t12 p2 | k3 z4 | l4 a3 | m5 l2 p2'),
    F('鎖鏈橋', '跌落去唔好搵我。', 'l4 | a8 w6 | m6 z4 | n6 l2 | k4 p3 a4 | l4 m3 p1'),
    F('武器庫', '啲劍全部都係我出錢㗎！', 'w12 a5 | l4 z3 | m8 n2 | a8 k2 p2 | l3 m4 | k4 l2 p2'),
    F('鑄甲工場', '順便訂造一件，要型嘅。', 'k5 | l5 a3 | n7 z3 | k4 p3 | m7 l2 | l4 z4 p1'),
    F('熔爐核心', '出嚟，我條龍。佢肚餓。', 'k5 a4 | m8 p2 | l5 w6 | t14 n4 | k5 z3 p2 | l4 a6 p1'),
    F('熔岩瀑布', '呢個溫度，泡腳啱啱好。', 'l6 | z6 m4 | k5 a5 | n8 p2 | l5 z3 | k4 l3 p2'),
    F('鑄劍師殿', '第四把鎖匙，到手。', 'm7 a4 | l5 z3 | t14 n4 | k5 p2 a5 | l5 m4 p1 | k4 l3 p2'),

    F('售票大堂', '買咗飛未？', 'g2 w6 | n6 a3 | k4 g2 | l4 p2 | m7 z3 | g3 k3 p1'),
    F('衣帽間', '邊個著走咗我件後備披風？', 'n8 | g3 k3 | t14 p2 | l5 a4 | m7 g2 | n5 k3 p2'),
    F('鬼影包廂', '呢個位係我長期包起嘅。', 'l5 a3 | g4 p1 | n8 z3 | k5 a5 | m8 g2 | l4 g2 p2'),
    F('傀儡後台', '扯線嗰個係我，唔係你。', 'w16 | k5 g2 | n8 p2 | l5 z4 | t14 g3 | m6 l3 p2'),
    F('樂池', '奏樂。奏葬禮嗰首。', 'g5 | l6 p1 | m8 n3 | a10 k3 | z6 l3 | g4 k4 p2'),
    F('鏡子化妝間', '魔鏡，邊個最靚仔？唔使答。', 'n10 | k6 z3 | g4 m5 | l6 a4 | t16 p3 | n6 g3 p2'),
    F('吊燈頂樓', '劇院規矩：吊燈一定會跌。', 'l6 a4 | g5 k3 | m9 p2 | n9 z4 | k6 g3 | l5 n4 p2'),
    F('謝幕舞台', '第五把鎖匙，到手。', 'm8 z4 | l6 g3 | n10 p2 | k6 a6 | g5 m5 | l5 k3 p2'),

    F('齒輪大廳', '小心夾手。', 'k6 g2 | l6 n3 | z7 m4 | t16 g3 | k6 p3 | l5 g3 p1'),
    F('鐘擺井', '左、右、左、右…好眼瞓。', 'n11 | g5 l3 | k6 a6 | m9 z3 | l7 p2 | n7 g3 p2'),
    F('沙漏倉庫', '你哋嘅時間到喇。', 'l7 | w16 g4 | n9 z4 | k7 p3 | m9 l3 | g5 k4 p2'),
    F('發條工房', '逐個上返鏈畀我。', 'g6 | k7 a5 | l7 z3 | n10 m4 | t18 p3 | k6 g4 p2'),
    F('星圖迴廊', '粒粒星我都改咗名。', 'z8 k3 | n11 p2 | l7 g3 | m10 a5 | k7 z4 | l6 n5 p2'),
    F('報時鐘樓', '噹。收工時間到。', 'l8 a4 | g6 m5 | t20 z3 | k7 n5 | l7 p3 | g5 k5 p2 | n8 l4'),
    F('逆行階梯', '行極都返返嚟？正常㗎。', 'n12 | k8 g3 | m10 z5 | l8 a5 | g6 p3 | n9 l4 | k6 g4 p2'),
    F('零時之間', '第六把鎖匙，到手。', 'l8 z4 | k7 g4 | n12 p2 | m10 l3 | t20 g4 | k7 a7 p3 | l6 n5 p2'),

    F('染血花園', '玫瑰係我種嘅，唔好踩。', 'k7 a6 | l8 p2 | z8 n5 | g6 k4 | m11 p2 | l7 g3 | n8 k4 p2'),
    F('肖像畫廊', '全部都係我。好靚仔。', 'm10 z5 | k8 p3 | n12 g3 | l8 a6 | t20 k4 | g7 m5 | l7 z4 p2'),
    F('寶庫', '數過，少咗三個金幣。', 't24 | l9 g3 | k8 z5 | n12 p3 | m11 g3 | l8 k4 | n9 g4 p2'),
    F('月光舞廳', '跳舞？你哋唔配。', 'k8 z5 | n13 a5 | l9 p3 | g7 k5 | m12 z4 | k8 l4 p2 | n9 g4 p2'),
    F('四天王之間', '個個去咗度假，得我一個。', 'l9 a6 | m12 g4 | w20 p4 | k9 n6 | g8 l4 | t22 z6 | k8 l5 p3'),
    F('王家浴場', '就係呢度！我個浴缸！', 'n14 | k9 g4 | l9 z5 | m12 p3 | g8 n6 | l9 k5 | k7 g5 p3'),
    F('王座前廳', '我聞到王座嘅味。', 'l10 z4 | k9 g4 | n14 p3 | m12 l4 | g8 a8 | k9 n6 p3 | l8 g5 p2'),
    F('魔王寶座', '呢張櫈，係我嘅。', 'k9 a7 | l10 g4 | n14 z5 | m13 p3 | g8 k5 | t24 l5 | l9 n6 p3 | k7 g5 z4 p2'),

    F('', '', 'v5 | v6 c4 | w10 v4 | c12 | v6 k3 | v5 c8 a4'),
    F('', '', 'c12 | v5 c10 | c16 p2 | v7 c8 | c20 | v6 c12 p2'),
    F('', '', 'w16 | a8 v6 | w12 m5 | v8 z4 | w16 a6 p2 | m7 v6 c6'),
    F('', '', 'v8 p3 | z7 v5 | k5 p3 | c14 z4 | v9 p4 | z6 k4 p3'),
    F('', '', 'k6 v5 | l6 v6 | w16 l3 | g5 v8 | k6 l4 | l6 g4 v4 p2'),
    F('', '', 'w20 | t18 c8 | v9 a7 | n8 v6 | w16 z5 p2 | m9 c10 | n8 k4 v4'),
    F('', '', 'v14 | v10 p4 | c18 m5 | v12 z5 | l7 v8 | v12 g4 p3 | k6 v8 c8'),
    F('', '', 'v10 c10 | l8 z4 | c24 p2 | k7 v8 | n9 m6 | v12 g5 p3 | k6 v8 c12 p2'),
    // 第 9 至 15 章：公會、溫泉、學院、商店街、法院、王城、山寨塔
    ...[
      'o5 w8 | o6 t8 | k5 o4 | w14 a6 | o8 p3 | k5 l3 o4', 'w18 | a9 o4 | m8 z4 | t18 | o7 k5 | n8 o5 p2', 'o9 | k6 p3 | w16 o5 | l6 z4 | t16 o6 | m9 o6 p2', 't20 o4 | n9 o4 | k7 a6 | o10 p3 | l7 m5 | g5 o6 k3',
      'k8 | o8 l5 | n10 z4 | w20 o6 | g6 k5 | l8 o6 p3', 'o12 | m10 o4 | k8 z5 | t22 o6 | l8 g4 | n9 o8 p3', 'w22 o4 | k8 o6 | g7 m6 | n11 o6 | l9 z5 p2 | o12 k6 p3', 'o10 k5 | l8 o6 | t24 o6 | g7 k6 | n11 z5 p2 | m10 o8 | k8 o10 p3',
      's4 v6 | s5 c10 | m8 s3 | v12 p3 | s6 a6 | s5 z4 p2', 's6 | c20 s3 | n9 s4 | s7 p3 | k5 s5 | l7 s5 p2', 's7 a6 | m10 z4 | s8 | v14 s4 | g6 s5 | s7 k4 p3', 's8 p3 | t20 s4 | l7 s5 | s9 z4 | n10 s5 | s8 g4 p2',
      's9 | k7 s4 | m11 s5 | c24 s5 | s9 p3 | l8 s6 z4', 's8 o6 | n11 s5 | s10 p3 | g7 s5 | v14 s6 | s9 k5 p3', 's10 | l9 s5 | m12 s5 p2 | s11 z4 | k8 s6 | s9 g5 p3', 's9 v8 | k8 s5 | c26 s6 | l9 s6 p2 | s12 | n11 s7 z4 | s10 g5 p3',
      'e18 | e14 w8 | e20 p2 | m8 e10 | e24 | e16 k4 z3', 'e20 a5 | z7 e10 | e26 | l6 e12 | e20 p3 | n8 e14 z3', 'e24 | k6 e12 | a10 e14 | e30 | m10 e12 p2 | e22 z5', 'z9 e8 | e28 p2 | l8 e12 | g6 e14 | e30 o4 | k7 e16 z4',
      'e30 | n10 e14 | e24 z6 | k8 e14 p2 | e34 | l8 e18 z4', 'l9 e10 | e32 p3 | m12 e12 | g7 e16 | e34 z4 | k8 e20 p2', 'e36 | z9 e14 | k9 e16 | n12 e16 p2 | e38 | l9 g4 e18', 'e30 z5 | l9 e14 | e38 p3 | k9 e18 | g8 e18 | n12 e20 z4 | e40 l5 p3',
      'b6 v6 | b7 t10 | k6 b4 | b9 p2 | l7 b5 | b8 a6 z3', 'b9 | c22 b5 | n9 b5 | b10 p3 | m9 b6 | b9 k5 z3', 'v14 b5 | b11 | l8 b6 | g6 b6 | t20 b7 | b10 k6 p3', 'b10 o5 | n11 b6 | b12 z4 | k8 b6 | e28 b7 | b11 l5 p3',
      'b12 | s7 b6 | m11 b7 | b13 p3 | g7 b7 | b11 l6 z4', 'l9 b7 | b14 o5 | n12 b7 | s8 b8 | b13 z5 | k9 b9 p3', 'b14 e14 | k9 b7 | g8 b8 | b15 p3 | l10 b8 | n12 b10 z4', 'b13 v8 | l10 b7 | e34 b8 | k9 b9 p2 | s9 b9 | g8 b10 | b15 l6 p3',
      'j3 w12 | j4 o5 | l8 j2 | n10 j3 | j5 p3 | j4 z5 a5', 'j5 | o10 j3 | m11 j3 | j6 p3 | g7 j3 | j5 l5 z4', 'j6 b5 | n12 j3 | j6 o6 | l9 j4 | t22 j4 | j6 z5 p3', 'k9 j3 | j7 | s8 j4 | m12 j4 p2 | j7 o7 | j6 g5 z4',
      'j7 e14 | l10 j4 | j8 p3 | n12 j5 | g8 j5 | j7 b8 z4', 'j8 | k10 j4 | o12 j5 | j8 z5 | m13 j5 p3 | j8 l6', 'j8 b6 | g9 j5 | j9 p3 | l11 j5 | n13 j6 | j8 k6 z5', 'j8 o8 | l11 j5 | j9 z5 | s10 j6 | g9 j6 p3 | n13 j7 | j10 l7 p3',
      'k10 l6 | g8 a8 | l11 p3 | j6 k6 | n13 z5 | k10 g6 p3', 'l12 | w30 p4 | k11 z6 | g10 | m14 l6 | j7 k7 p3', 'g10 k6 | n14 p3 | j8 l6 | k12 z5 | l12 g6 | k10 m8 p3', 'k12 p3 | b14 l6 | g11 a8 | j9 k6 | n14 l7 | l12 k8 z5',
      'l13 g5 | s10 k6 | k13 p4 | e36 l8 | g11 j5 | l12 k9 z5', 'j9 l7 | n15 g6 | k13 z6 | m15 l8 p3 | g12 k7 | j9 l9 z5', 'k13 l8 | g12 p4 | j10 n8 | l14 z6 | k13 m9 | g11 l10 p4', 'l13 k7 | g12 j5 | n15 l8 p3 | k14 z6 | j10 l9 | m15 g8 p4 | k13 l10 z5',
      'x14 | x12 e14 | x16 p3 | k9 x9 | x18 | x14 l7 z4', 'x16 c14 | j7 x9 | x18 z5 | n12 x9 | x20 p3 | x15 g7', 'x18 b7 | s9 x9 | x20 | l11 x10 | x20 o7 | x17 k9 p3', 'x20 | g11 x9 | v18 x10 | x22 p4 | m14 x10 | x18 j6 z5',
      'x20 e18 | k12 x10 | x22 z6 | s11 x11 | x24 | x19 l10 p4', 'j10 x10 | x24 p4 | n15 x11 | x24 b8 | g12 x12 | x20 k10 z6', 'x24 | l14 x11 | x26 o8 | j10 x12 | x26 p4 | x22 g9 z6', 'x24 c16 | k13 x11 | x26 z6 | j11 x12 p4 | s12 x13 | x28 b9 | l14 g8 | x26 k10 p4 z5',
    ].map(w => F('', '', w)),
  ];
  // 發夢模式：重打舊章，每章一條怪規則。lv：難度等於第幾層；ch：用邊章嘅關
  const DREAMS = [
    { id: 'd1', rule: 'slime', ch: 0, lv: 64, waves: ['w8 t8 | v6 a5 | k4 w8 | m6 c10 | l5 v6 p2', 't20 | n6 c8 | t16 v6 | m7 p2 | t18 k3 l3', 'a10 w8 | v7 a6 | z5 k4 | a10 m5 | l5 a7 p2', 'c18 | v8 c8 | m8 p3 | c16 k4 | v9 z5 p2', 't16 a6 | n8 p2 | g5 v6 | t18 l4 | k5 n5 p2', 'z7 v5 | k6 a5 | m8 z4 | v9 p4 | l6 g3 p2', 'k7 | l7 v5 | k5 g4 | n9 a5 | k7 l4 p3', 'v10 c10 | l7 z5 | k6 g4 | n9 m5 p2 | k6 l5 c10 p3'].map(s => s.split('|').map(w => w.trim())) },
    // 其餘嘅波次由下面 mix 砌：k 係用邊啲敵人
    ...[['slip', 'wtamkz'], ['double', 'wanzpk'], ['feast', 'lmkazp'], ['leave', 'gnzlpt'], ['clock', 'lgnkmp'], ['nap', 'lkgnzp'], ['size', 'vckmap'], ['pair', 'wotkln'], ['steam', 'sazgpm'], ['exam', 'ezlknp'], ['sale', 'btlgkp'], ['law', 'jnogcz'], ['swap', 'wkmlnz']].map(([rule, k], i) => ({ id: 'd' + (i + 2), rule, k, ch: i + 1 })),
  ];
  const COST = { w: 1, t: 1, a: 1.3, p: 2, z: 1.8, k: 3.1, m: 2.1, n: 2.2, l: 3.2, g: 2.8, v: 1.6, c: .75, o: 1.5, s: 3.2, e: .85, b: 1.9, j: 4.4 };
  DREAMS.forEach((d, i) => {
    d.lv = TOWER + (i >> 1) * 24 + 8 + i % 2 * 8;      // 發夢同第二部梅花間竹：每章故事之後兩個夢
    if (d.waves) return;
    let r = 97 + i * 131; const rnd = n => (r = r * 75 % 65537) % n;
    d.waves = Array.from({ length: PER }, (_, f) => Array.from({ length: 5 + (f > 2) + (f === PER - 1) }, (_, w) => {
      const n = 2 + (rnd(3) > 0), ks = []; while (ks.length < n) { const c = d.k[rnd(d.k.length)]; if (!ks.includes(c)) ks.push(c); }
      return ks.map(c => c + Math.max(1, Math.min(c === 'p' ? 4 : 30, Math.round((22 + f * 1.6 + w * 1.5 + i * .5) / n / COST[c])))).join(' ');
    }));
  });

  // 劇情插圖。at：通關第幾層之後播；0=開場；'all'=全部三星
  const S = (id, at, title, ...text) => ({ id, at, title, text });
  // App Store 版打賞。pid 要同 App Store Connect 一樣，上架之後唔好改；skin 係魔王造型，圖係 assets/lord_<skin>*.webp
  const TIP = (id, skin, pic, name, gift, title, ...text) => ({ id, pid: 'demonkingtower.tip.' + id, skin, pic, name, gift, title, text });
  const TIPS = [
    TIP('milktea', '', 'tip_1', '請飲奶茶', '答謝插圖一張', '一杯奶茶嘅恩情', '魔王望住杯奶茶，好耐都冇出聲。', '「三百年嚟，第一次有人請我飲嘢。」', '佢飲得好慢。最後嗰粒珍珠，留咗畀史萊姆。'),
    TIP('chicken', 'robe', 'tip_2', '請食燒雞', '浴袍魔王造型，另加插圖', '燒雞歸來', '序章嗰隻燒雞，終於有人賠返。', '「邊個都唔准掂。」骷髏已經攞住隻髀。', '嗰晚魔王沖完涼直接開飯，連浴袍都費事換。'),
    TIP('bathtub', 'gold', 'tip_3', '送個黃金浴缸', '純金魔王造型，另加插圖', '黃金浴缸揭幕', '浴缸重過成座塔，搬咗三日。', '「由今日起，沖涼要鎖門。」', '全場鼓掌。魔王決定連套甲都鍍埋金，襯返個浴缸。'),
  ];
  const SCENES = [
    S('st_0', 0, '序：沖涼嘅代價', '魔王有個習慣：每晚沖涼，一定唔鎖門。', '今晚行出嚟，成座塔已經開緊派對。而派對嘅主人，唔係佢。', '「…嗰隻燒雞，係我留返聽日食嘅。」'),
    S('st_1', 8, '第一把鎖匙', '典獄長室攞返嚟喇。熱血勇者綁住晒，把口仲未停過。', '「正義係唔會輸㗎！」「你輸咗。」「咁…可唔可以留低食飯？」', '魔王諗咗一陣。廚房的確爭個洗碗嘅。'),
    S('st_2', 16, '戀愛日記事件', '冰劍勇者守住書庫三日三夜，一本書都冇燒，淨係睇完咗一本。', '「第四十七頁，寫得幾好。」', '魔王塊面紅過件披風。呢個人，一定要留喺身邊監視。'),
    S('st_3', 24, '新園丁', '花劍勇者話溫室啲玫瑰修剪得「慘不忍睹」。', '魔王將把花剪塞咗畀佢：「咁你嚟囉。」', '第二日，史萊姆頭頂開咗朵花。冇人知點解。'),
    S('st_4', 32, '熔爐燒烤會', '屠龍勇者一世人劏龍無數，直到小魔龍喺佢膝頭上瞓著咗。', '「…佢平時食咩？」「棉花糖。」', '嗰晚，佢用把屠龍劍，幫條龍燒咗成包棉花糖。'),
    S('st_5', 40, '安可', '假面勇者除低面具，原來佢淨係想有人睇完成場戲。', '幽靈拍手拍到穿咗手，骷髏喊到散咗架。', '魔王話佢冇喊。係啲塵入咗眼。'),
    S('st_6', 48, '零時嘅茶', '時鐘勇者停住咗成座鐘樓，請魔王飲咗杯茶。', '「你攞返座塔之後，想做啲咩？」', '魔王望住塔頂嗰點光，諗咗好耐：「沖個涼先。」'),
    S('end_1', 56, '終章：返屋企', '聖光勇者攤喺地毯上面，笑到個光環都裂埋。「打咗七日，原來你真係淨係想坐返張櫈。」', '魔王慢慢坐低。張櫈暖嘅，有人坐過。', '算啦。今日，唔同佢計。'),
    S('end_2', 56, '尾聲：多咗七對筷子', '嗰晚，塔入面第一次要加櫈。', '七個勇者爭最後一粒牛丸，史萊姆跌咗落鍋，又自己爬返上嚟。', '魔王舉杯：「聽日開始，個個都要交租。」'),
    S('end_3', 'all', '真結局：呢次鎖咗門', '一百六十八粒星，粒粒都係三更半夜捱返嚟嘅。', '日出，塔頂，熱水啱啱好。道門上面，掛住七把鎖。', '「…條鎖匙，我好似留咗喺出面。」'),
    S('st_7', TOWER), ...[8, 9, 10, 11, 12, 13, 14].map((n, i) => S('st_' + n, TOWER + 8 * (i + 1))), S('fin_1', 'home'), S('fin_2', TOWER + 64), S('fin_3', TOWER + 64), S('fin_4', 'every'), ...[1, 4, 7, 12, 14].map(n => S('dr_' + n, 'd' + n)),
  ];

  const SKILLS = [
    { id: 'meteor', name: '隕石術', cd: 16, floor: 0, up: 50, desc: '轟向敵人最密集嘅位置' },
    { id: 'roar', name: '魔王咆哮', cd: 24, floor: 4, up: 45, desc: '震退全場敵人並減速，打斷大招' },
    { id: 'blood', name: '血之盛宴', cd: 34, floor: 10, up: 55, desc: '全軍回血，兼且攻擊同速度大增' },
    { id: 'bolt', name: '滅世魔雷', cd: 45, floor: 20, up: 70, desc: '雷擊全場，暈眩敵人，打斷大招' },
  ];

  const HELP = { id: 'help', cd: 50, dur: 14 };      // 第二部：叫租客（熱血勇者）幫手
  const HARD = [2.33, 3.88, 1.99, 3.88, 2.33, 3.05, 1.4, 1.1, 4.68, 1.1, 1.99, 1.02, 1.4, 1.99, 1.69, 1.4, 1.99, 14, 3.3, 6.44, 3.05, 3.3, 14, 3.88, 7.5, 6.44, 11.93, 5.49, 11.93];
  const MAX_LV = 120;
  const STAGES = [1, 10, 20, 40, 60], stageOf = lv => STAGES.findLastIndex(x => lv >= x);      // 五階，幾多級進化
  const pow = Math.pow;
  for (const d of [...UNITS, ...Object.values(FOES), ...HEROES]) { d.look = LOOK[d.id]; if (d.range < 140) d.range += GAP; }
  for (const u of UNITS) u.mv = MOVES[u.id];
  g.DATA = {
    UNITS, FOES, HEROES, CHAPTERS, PER, FLOORS, SCENES, TIPS, SKILLS, HELP, DREAMS, TOWER, MAX_LV, HARD, STAGES, stageOf,
    W: 1600, LORD_X: 1490,
    // 難度同獎勵嘅層數：第一部 0–55；之後每 24 層係一章故事加兩個夢；最終章最後
    at: (f, dream) => dream ? DREAMS[f / PER | 0].lv + f % PER : f < TOWER ? f : TOWER + ((f - TOWER) / PER | 0) * 24 + f % PER,
    // HARD：由第一章起逐段難度（tools/calib.mjs 校出嚟）。血乘開方，攻擊乘足，唔好拖長場仗
    hard: n => HARD[n / PER | 0] || 1, sharp: n => Math.sqrt(g.DATA.hard(n)),
    foeMul: n => Math.sqrt(g.DATA.hard(n)) * g.DATA.baseMul(n),
    baseMul: n => n > 63 ? g.DATA.baseMul(63) * pow(1.032, n - 63) : pow(1.11, Math.min(n, 24)) * pow(1.09, Math.max(0, Math.min(n, 48) - 24)) * pow(1.065, Math.max(0, n - 48)) * (n < TOWER ? 1 : 1.6 + .07 * Math.min(8, n - TOWER)),   // n 由 0 起；後段收慢，因為升級越嚟越貴
    unitStat: (u, lv) => { const m = pow(1.09, lv - 1) * pow(1.2, stageOf(lv)); return { hp: u.hp * m, atk: u.atk * m }; },
    lordStat: lv => ({ hp: 1500 * pow(1.1, lv - 1), atk: 34 * pow(1.1, lv - 1) }),
    skillStat: (id, lv, lord) => {
      const p = pow(1.07, lv - 1) * pow(1.1, lord - 1);
      return { meteor: { dmg: 260 * p, r: 170 }, roar: { dmg: 40 * p, push: 260 + 6 * lv, slow: 4 + .1 * lv }, blood: { heal: .3 + .01 * lv, dur: 7 + .15 * lv, atk: 1.4 + .015 * lv }, bolt: { dmg: 300 * p, stun: 2 + .05 * lv } }[id];
    },
    furnace: lv => ({ start: 90 + 12 * (lv - 1), rate: 13 + 1.1 * (lv - 1), cap: 220 + 30 * (lv - 1) }),
    upCost: (base, lv) => Math.round(base * pow(1.17, lv - 1)),
    reward: n => Math.round(90 * pow(1.1, Math.min(n, TOWER - 1)) * pow(1.043, Math.max(0, n - TOWER + 1))),
    tribute: (cleared, hours) => cleared && hours >= 1 ? Math.round(g.DATA.reward(g.DATA.at(cleared - 1)) * .2 * Math.min(12, hours)) : 0,   // 離線貢品，最多儲 12 個鐘
    unlocks: n => ({ units: UNITS.filter(u => u.floor === n), skills: SKILLS.filter(s => s.floor === n) }),
    towerStars: s => FLOORS.slice(0, TOWER).reduce((n, _, i) => n + (s.stars[i] || 0), 0),
    stars: s => FLOORS.reduce((n, _, i) => n + (s.stars[i] || 0), 0),
    // 舊版 24 層存檔 → 56 層：照難度對應返樓層，等級同靈魂全部保留
    migrate: s => {
      if (s.v !== 1) return s;
      const c = Math.min(FLOORS.length - 1, Math.round(s.cleared * 5 / 3)), stars = {};
      for (let i = 0; i < c; i++) stars[i] = s.stars?.[Math.min(s.cleared - 1, Math.floor(i * 3 / 5))] || 1;
      return { ...s, v: 2, cleared: c, stars, seen: SCENES.filter(x => c && x.at !== 'all' && x.at <= c).map(x => x.id) };
    },
    deck: s => UNITS.filter(u => u.floor <= s.cleared),      // 解鎖咗就全部出得戰
    // 新魔物加入：第二部嘅新兵等級跟返大隊，唔使由一級練起
    join: (s, n) => { for (const u of UNITS) if (u.floor === n && n > TOWER) { s.units[u.id] = Math.max(s.units[u.id], s.lord - 2); } },
    dreamNeed: i => i ? TOWER + ((i >> 1) + 1) * PER : TOWER,      // 要打到第幾層先發到第 i 個夢
    openDream: (s, i) => s.dream.cleared >= i * PER && s.cleared >= g.DATA.dreamNeed(i),
    openFinal: s => s.cleared >= FLOORS.length - PER && s.dream.cleared >= DREAMS.length * PER,
    everyStar: s => g.DATA.stars(s) + DREAMS.reduce((n, _, i) => n + [...Array(PER)].reduce((m, _, k) => m + (s.dream.stars[i * PER + k] || 0), 0), 0),
    // 試玩版存檔：第一部啱啱爆機嘅水平
    trialSave: () => { const s = g.DATA.newSave(); return { ...s, seen: SCENES.filter(x => x.at <= TOWER && !/^st_7/.test(x.id)).map(x => x.id), souls: 60000, cleared: TOWER, stars: Object.fromEntries(FLOORS.slice(0, TOWER).map((_, i) => [i, i % 4 ? 3 : 2])), lord: 33, furnace: 32, units: Object.fromEntries(UNITS.map(u => [u.id, u.up < 35 ? 37 : u.up < 70 ? 33 : 29])), skills: Object.fromEntries(SKILLS.map(k => [k.id, 32])) }; },
    // GM：全部解鎖，等級一齊較
    gmSave: (lv = 85) => { const s = g.DATA.newSave(), star = n => Object.fromEntries([...Array(n)].map((_, i) => [i, 3])); return { ...s, seen: SCENES.map(x => x.id), souls: 1e15, cleared: FLOORS.length, stars: star(FLOORS.length), dream: { cleared: DREAMS.length * PER, stars: star(DREAMS.length * PER) }, ...g.DATA.gmLevel(lv) }; },
    gmLevel: lv => ({ lord: lv, furnace: lv, units: Object.fromEntries(UNITS.map(u => [u.id, lv])), skills: Object.fromEntries(SKILLS.map(k => [k.id, lv])) }),
    newSave: () => ({ v: 2, seen: [], last: 0, dream: { cleared: 0, stars: {} }, souls: 0, cleared: 0, stars: {}, prio: {}, lord: 1, furnace: 1, units: Object.fromEntries(UNITS.map(u => [u.id, 1])), skills: Object.fromEntries(SKILLS.map(s => [s.id, 1])), mute: false, speed: 1, auto: false, skin: '' }),
  };
})(typeof window !== 'undefined' ? window : globalThis);
