// 語言核心。繁中原文喺 data.js 同下面 UI；其他語言喺 js/lang/*.js。
// 轉語言會直接換 DATA 入面嘅文字，所以引擎同畫面唔使理語言。
(function (g) {
  const D = g.DATA;
  const pack = {
    name: '繁體中文', tag: 'zh-Hant-HK', disp: 'WDXL Lubrifont TC', body: 'Noto Sans TC', local: '"Microsoft JhengHei","PingFang HK"', big: [1e4, '萬'],
    units: Object.fromEntries(D.UNITS.map(u => [u.id, [...u.names, u.trait]])),
    skills: Object.fromEntries(D.SKILLS.map(s => [s.id, [s.name, s.desc]])),
    heroes: Object.fromEntries(D.HEROES.map(h => [h.id, [h.name, h.sp.name, h.line]])),
    chapters: D.CHAPTERS.map(c => c.name), floors: D.FLOORS.map(f => [f.name, f.line]),
    ui: {
      title: '魔王之塔', intro: '你去咗沖涼，冒險者就霸佔咗你座塔。<br>召集魔物，逐層打返上去。', start: '開始奪塔', tower: '魔塔', hall: '強化', settings: '設定', lord: '魔王', pause: '暫停', speed: '遊戲速度',
      language: '語言', sound: '聲音', soundOn: '有聲', soundOff: '靜音', progress: '進度', reset: '重設進度', done: '搞掂',
      install: '安裝做 app', installBtn: '安裝遊戲', installIos: '撳 Safari 嘅「分享」，再揀「加入主畫面」。裝咗之後冇網都玩到。', resetQ: '重設進度？', resetMsg: '所有樓層、等級同靈魂都會清空，冇得返轉頭。', no: '唔好', wipe: '清空重來',
      notTaken: '未奪回', info: (n, h) => `${n} 波冒險者，最後由<b>${h}</b>壓軸。`, elite: n => '真・' + n, reward: (n, first) => `勝利獎勵 ${n} 靈魂${first ? '（首次通關三倍）' : ''}`, fight: '出戰', stars: n => `${n} 星`,
      max: '已滿級', evolve: '進化', upgrade: '升級', locked: n => `奪回 ${n}F 解鎖`, lockedShort: n => `${n}F 解鎖`, hp: '血量', atk: '攻擊', mana: '魔力', dmg: '傷害', slow: '減速', dur: '持續', cd: '冷卻', sec: n => `${n} 秒`,
      lordDesc: '企喺塔心，自動用魔彈轟近身嘅敵人。血量歸零就輸。', lordBody: '魔王之軀', lordStats: (h, a) => `血量 ${h}，攻擊 ${a}，技能傷害同步提升`, furnace: '魔力爐', furnaceStats: (s, r, c) => `開場魔力 ${s}，每秒回 ${r}，上限 ${c}`, army: '魔物軍團', skills: '魔王技能',
      evoTitle: '進化！', evoMsg: (a, b) => `${a}變成<b>${b}</b>，血量同攻擊再加兩成。`, nice: '好嘢',
      key: k => `（快捷鍵 ${k}）`, hint1: '撳下面嘅魔物出兵；撳魔力爐，回魔快啲', hint2: '夠魔力就升魔力爐；左上角可以提早叫下一波攞魔力',
      wave: (a, b) => `第 ${a}/${b} 波`, manaBar: (a, b) => `魔力 ${a} / ${b}`, upCost: c => `升級 ${c}`, callWave: n => `叫下一波 ${n}`, callHero: n => `叫勇者出場 ${n}`,
      autoOn: '自動：開', autoOff: '自動：關', autoTip: '自動出兵同放技能', heroSoon: '勇者嚟緊！', heroPrep: '準備好技能同魔力', quote: s => `「${s}」`, charging: n => `${n}蓄力中！`, breakTip: '用咆哮或者魔雷打斷',
      newUnit: n => `新魔物：${n}`, newSkill: n => `新技能：${n}`, fin: '全塔奪回', finMsg: '你坐返上自己張櫈。暖嘅。<br>下次沖涼記得鎖門。', win: '守住咗！', lose: '魔王倒下…', star1: '險勝。魔王血量五成以上有兩星。', star2: '唔錯。魔王血量九成以上有三星。', star3: '完美，連條毛都冇甩。', loseMsg: '靈魂唔會白費，強化完再嚟過。',
      toHall: '去強化', next: '下一層', again: '再打一次', toTower: '返魔塔', paused: '暫停', keys: '數字鍵出兵，Q W E R 放技能，F 升魔力爐，N 叫下一波，A 開關自動，空白鍵暫停。', resume: '繼續', quit: '撤退',
      miss: '閃避', broke: '打斷！', rage: '永不放棄！', rebuild: '重組', revive: '聖光復活！',
    },
  };
  const packs = { 'zh-Hant': pack };
  const L = g.Lang = {
    packs, id: 'zh-Hant', add(id, p) { packs[id] = p; },
    order: ['zh-Hant', 'zh-Hans', 'en', 'ja', 'ko'],
    // 瀏覽器語言 → 支援嘅語言，認唔到用英文
    detect(list) {
      for (const x of list || []) {
        const s = x.toLowerCase();
        if (s.startsWith('zh')) return /hans|cn|sg|my/.test(s) && !/hant/.test(s) ? 'zh-Hans' : 'zh-Hant';
        for (const k of ['en', 'ja', 'ko']) if (s.split('-')[0] === k) return k;
      }
      return 'en';
    },
    use(id) {
      const p = packs[id] || packs.en; L.id = packs[id] ? id : 'en'; L.p = p;
      for (const u of D.UNITS) { const x = p.units[u.id]; u.names = x.slice(0, 3); u.trait = x[3]; }
      for (const s of D.SKILLS) [s.name, s.desc] = p.skills[s.id];
      for (const h of D.HEROES) [h.name, h.sp.name, h.line] = p.heroes[h.id];
      D.CHAPTERS.forEach((c, i) => c.name = p.chapters[i]);
      D.FLOORS.forEach((f, i) => [f.name, f.line] = p.floors[i]);
      L.font = `"${p.body}",${p.local},sans-serif`;
    },
    num(n) {
      const [d, s] = L.p.big;
      return n >= 1e5 ? (n / d).toFixed(1) + s : Math.round(n).toLocaleString('en');
    },
  };
  g.t = (k, ...a) => { const v = L.p.ui[k]; return typeof v === 'function' ? v(...a) : v; };
  L.use('zh-Hant');
})(typeof window !== 'undefined' ? window : globalThis);
