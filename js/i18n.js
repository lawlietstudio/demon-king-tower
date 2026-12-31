// 語言核心。繁中原文喺 data.js 同下面 UI；其他語言喺 js/lang/*.js。
// 轉語言會直接換 DATA 入面嘅文字，所以引擎同畫面唔使理語言。
(function (g) {
  const D = g.DATA;
  const pack = {
    name: '繁體中文', tag: 'zh-Hant-HK', disp: 'WDXL Lubrifont TC', body: 'Noto Sans TC', local: '"Microsoft JhengHei","PingFang HK"', big: [1e4, '萬'],
    units: Object.fromEntries(D.UNITS.filter(u => u.names).map(u => [u.id, [...u.names, u.trait]])),
    skills: Object.fromEntries(D.SKILLS.map(s => [s.id, [s.name, s.desc]])),
    heroes: Object.fromEntries(D.HEROES.map(h => [h.id, [h.name, h.sp.name, h.line]])),
    chapters: D.CHAPTERS.map(c => c.name), floors: D.FLOORS.map(f => [f.name, f.line]), scenes: Object.fromEntries(D.SCENES.map(x => [x.id, [x.title, ...x.text]])), tips: Object.fromEntries(D.TIPS.map(x => [x.id, [x.name, x.gift, x.title, ...x.text]])),
  lore: {
    lord: '身高報稱兩米，已包埋對角。征服世界嘅計劃寫咗三百年，仲停留喺「先沖個涼」。',
    slime: '冇骨頭，冇腦，冇怨言，年年最佳員工。有次瞓喺拖把桶入面，俾人用咗成個禮拜先發現。',
    bat: '唔係識閃避，係盲打誤撞。每次閃開都扮到好有型咁，其實撞咗去第二道牆。',
    skeleton: '減肥成功嘅代表。散咗會自己砌返，不過成日砌錯，試過用隻腳出席公司晚宴。',
    mage: '「初級法師」考咗八年牌。塊面永遠黑晒，唔係神秘，係次次爆煲都企得太近。',
    golem: '講嘢好慢，你今日同佢講早晨，佢下星期三先答你。石心腸，但係養咗盆多肉植物。',
    ghost: '生前係包租公，死咗都唔捨得走。盞燈係用嚟睇人有冇交租，唔係用嚟嚇人。',
    orc: '支棍係佢嘅牙刷、枕頭同埋女朋友。考過智力測驗，將份卷食咗，攞滿分。',
    guard: '套甲係純金，所以唔打得退，因為佢自己都行唔郁。最驚落雨，其次驚當舖。',
    dragon: '未夠五百歲嘅 BB。打個乞嗤燒咗三間宿舍，賠償由佢零用錢度扣，預計仲要還二千年。',
    vampire: '自稱貴族，其實同蚊係遠房親戚。血壓高嘅人佢唔飲，話要戒口。',
    h1: '大叫三次先會出招，試過叫到失聲，結果輸咗。最憎人問佢「你冷唔冷？」',
    h2: '好型，好靜，好凍。唔出聲唔係扮嘢，係把口俾冰黐住咗。',
    h5: '朵玫瑰日日換新鮮，成本高過把劍。朗誦詩歌嘅時候，隊友會自動退後三步。',
    h3: '劏龍無數，但係對貓毛敏感。把劍重到要僱人幫手抬，嗰個人就係佢自己。',
    h6: '個面具後面仲有個面具，再後面先至係黑眼圈。成日彩排到三點，隊友投訴過好多次。',
    h7: '一秒都唔會遲到，亦都唔會早到，所以約佢食飯好煩。逢夏令時間會情緒失控。',
    h4: '全身發光，瞓覺要戴眼罩。隊友好感激佢，因為慳返好多燈油火蠟。',
  },
  foes: {
    warrior: ['劍士', '攻略書第一頁就係佢。把劍係新手村送嘅，過咗保養期，仲未捨得換。'],
    thief: ['盜賊', '行路快到冇聲，但係袋入面啲銀紙響到隔籬街都聽到。'],
    archer: ['弓箭手', '百步穿楊，不過嗰棵楊樹企得好近。'],
    priest: ['牧師', '醫人免費，不過要聽佢講道兩個鐘。好多傷者即刻話自己冇事。'],
    wizard: ['魔法師', '識一百種火球術，分別係大、中、小，同埋九十七種撞色。'],
    paladin: ['聖騎士', '塊盾重過自己。去廁所要兩個隊友幫手除甲，一般都趕唔切。'],
    monk: ['武僧', '話自己已經放低一切，唯獨係唔肯放低拳頭。食齋，但係成日望住隻燒雞。'],
    ninja: ['忍者', '完全隱形嘅高手，除咗嗰條三米長嘅大紅頸巾。'],
    lancer: ['重槍兵', '支槍太長，入門要側住行，轉身要成條街配合。'],
    gunner: ['炮手', '「細細聲」呢三個字佢聽唔到。其他字都聽唔到。'],
  },
    ui: {
      title: '魔王之塔', intro: '你去咗沖涼，冒險者就霸佔咗你座塔。<br>召集魔物，逐層打返上去。', start: '開始奪塔', goOn: '繼續奪塔', homeAt: (f, s) => `${f}・${s} 粒星`, chapter: n => `第 ${n} 章`, dex: '圖鑑', tabs: ['劇情', '魔物', '冒險者', '勇者'], meet: n => `去到 ${n} 就會撞見`, forms: '進化', skip: '跳過', more: '繼續', needStars: (a, b) => `集齊全部三星 ${a}/${b}`, giftTitle: '貢品到！', giftMsg: h => `你離開咗 ${h} 個鐘，奪回嘅樓層幫你儲埋啲靈魂。最多儲 12 個鐘。`, take: '收低', tower: '魔塔', hall: '強化', settings: '設定', lord: '魔王', pause: '暫停', speed: '遊戲速度',
      fl: n => n + 'F', language: '語言', sound: '聲音', soundOn: '有聲', soundOff: '靜音', progress: '進度', reset: '重設進度', done: '搞掂',
      install: '安裝做 app', installBtn: '安裝遊戲', installIos: '撳 Safari 嘅「分享」，再揀「加入主畫面」。裝咗之後冇網都玩到。', resetQ: '重設進度？', resetMsg: '所有樓層、等級同靈魂都會清空，冇得返轉頭。', no: '唔好', wipe: '清空重來',
      notTaken: '未奪回', info: (n, h) => `${n} 波冒險者，最後由<b>${h}</b>壓軸。`, elite: n => '真・' + n, reward: (n, first) => `勝利獎勵 ${n} 靈魂${first ? '（首次通關三倍）' : ''}`, fight: '出戰', stars: n => `${n} 星`,
      max: '已滿級', evolve: '進化', upgrade: '升級', locked: n => `奪回 ${n}F 解鎖`, lockedShort: n => `${n}F 解鎖`, hp: '血量', atk: '攻擊', mana: '魔力', dmg: '傷害', slow: '減速', dur: '持續', cd: '冷卻', sec: n => `${n} 秒`,
      lordDesc: '企喺塔心，自動用魔彈轟近身嘅敵人。血量歸零就輸。', lordBody: '魔王之軀', lordStats: (h, a) => `血量 ${h}，攻擊 ${a}，技能傷害同步提升`, furnace: '魔力爐', furnaceStats: (s, r, c) => `開場魔力 ${s}，每秒回 ${r}，上限 ${c}`, army: '魔物軍團', skills: '魔王技能',
      evoTitle: '進化！', evoMsg: (a, b) => `${a}變成<b>${b}</b>，血量同攻擊再加兩成。`, nice: '好嘢',
      key: k => `（快捷鍵 ${k}）`, hint1: '撳下面嘅魔物出兵；魔力會越回越快', hint2: '左上角可以提早叫下一波攞魔力',
      wave: (a, b) => `第 ${a}/${b} 波`, manaBar: (a, b, r) => `魔力 ${a} / ${b} (每秒 +${r})`, callWave: n => `叫下一波 ${n}`, callHero: n => `叫勇者出場 ${n}`,
      autoOn: '自動：開', autoOff: '自動：關', autoTip: '自動出兵同放技能', heroSoon: '勇者嚟緊！', heroPrep: '準備好技能同魔力', quote: s => `「${s}」`, charging: n => `${n}蓄力中！`, breakTip: '用咆哮或者魔雷打斷',
      newUnit: n => `新魔物：${n}`, newSkill: n => `新技能：${n}`, fin: '全塔奪回', finMsg: '五十六層，全部攞返。<br>想睇真結局？將每層打到三星。', win: '守住咗！', lose: '魔王倒下…', star1: '險勝。魔王血量五成以上有兩星。', star2: '唔錯。魔王血量九成以上有三星。', star3: '完美，連條毛都冇甩。', loseMsg: '靈魂唔會白費，強化完再嚟過。',
      toHall: '去強化', next: '下一層', again: '再打一次', toTower: '返魔塔', paused: '暫停', keys: '數字鍵出兵，Q W E R 放技能，N 叫下一波，A 開關自動，空白鍵暫停。', resume: '繼續', quit: '撤退',
      tip: '打賞', tipMsg: '全部關卡免費玩晒，打賞純粹係心意。禮物係造型同插圖，唔會加強度。', tipOff: '而家連唔到 App Store，遲啲再試。', tipWait: '等緊批准。批准之後禮物會自動送到。', tipFail: '今次打賞未成功。', restore: '還原購買', restored: n => `搵返 ${n} 份禮物。`, restoreNone: '呢個 Apple 帳戶未有打賞記錄。', wear: '換上', unwear: '着返戰甲', look: '睇插圖',
      miss: '閃避', broke: '打斷！', rage: '永不放棄！', rebuild: '重組', revive: '聖光復活！',
    },
  };
  const packs = { 'zh-Hant': pack };
  const L = g.Lang = {
    packs, id: 'zh-Hant', add(id, p) { packs[id] = p; },
    // 第二部同發夢模式嘅文字（js/lang2/），接喺第一部後面
    more(id, x) {
      const p = packs[id];
      p.chapters = [...p.chapters.filter(Boolean), ...x.chapters || []]; p.floors = [...p.floors.filter(f => f[0]), ...x.floors || []];
      p.dreams ||= {}; p.moves ||= {}; p.evo ||= {}; for (const k of ['dreams', 'moves', 'evo', 'units', 'heroes', 'scenes', 'lore', 'foes', 'ui']) Object.assign(p[k], x[k]);
    },
    order: ['zh-Hant', 'zh-Hans', 'en', 'es', 'fr', 'ja', 'ko'],
    // 瀏覽器語言 → 支援嘅語言，認唔到用英文
    detect(list) {
      for (const x of list || []) {
        const s = x.toLowerCase();
        if (s.startsWith('zh')) return /hans|cn|sg|my/.test(s) && !/hant/.test(s) ? 'zh-Hans' : 'zh-Hant';
        for (const k of ['en', 'es', 'fr', 'ja', 'ko']) if (s.split('-')[0] === k) return k;
      }
      return 'en';
    },
    use(id) {
      const p = packs[id] || packs.en; L.id = packs[id] ? id : 'en'; L.p = p;
      for (const u of D.UNITS) { const x = p.units[u.id]; u.names = [...x.slice(0, 3), ...(p.evo[u.id] || [])]; u.trait = x[3]; [u.mv.name, u.mv.desc] = p.moves[u.id]; }
      for (const s of D.SKILLS) [s.name, s.desc] = p.skills[s.id];
      for (const h of D.HEROES) [h.name, h.sp.name, h.line] = p.heroes[h.id];
      D.CHAPTERS.forEach((c, i) => c.name = p.chapters[i]);
      D.FLOORS.forEach((f, i) => [f.name, f.line] = p.floors[i]);
      for (const x of D.SCENES) [x.title, ...x.text] = p.scenes[x.id];
      D.HELP.name = p.ui.help; D.HELP.desc = p.ui.helpTip;
      D.DREAMS.forEach(d => [d.name, d.desc, d.lines] = p.dreams[d.id]);
      for (const x of D.TIPS) [x.name, x.gift, x.title, ...x.text] = p.tips[x.id];
      for (const f of Object.values(D.FOES)) f.name = p.foes[f.id][0];
      L.font = `"${p.body}",${p.local},sans-serif`;
    },
    num(n) {
      if (n >= 1e15) return '∞';
      const [d, s] = L.p.big, loc = L.p.loc || 'en';
      return n >= 1e5 ? (n / d).toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: loc !== 'en' }) + s : Math.round(n).toLocaleString(loc);
    },
  };
  g.t = (k, ...a) => { const v = L.p.ui[k]; return typeof v === 'function' ? v(...a) : v; };
})(typeof window !== 'undefined' ? window : globalThis);
