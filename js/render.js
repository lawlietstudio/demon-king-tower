// 圖像載入、進化換色、戰場繪製、合成音效
(function (g) {
  const D = g.DATA, { W, LORD_X } = D, TAU = Math.PI * 2;
  const calm = g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FX = ['arc', 'claw', 'thrust', 'quake', 'arrow', 'fire', 'orb', 'wisp', 'paper', 'ball', 'holy', 'bite', 'bats', 'splat', 'spore', 'roll', 'wave', 'circle', 'feather'];
  const names = [...D.TIPS.filter(x => x.skin && g.Shell.app).flatMap(x => ['', '_cast', '_win', '_lose'].map(p => `lord_${x.skin}${p}`)), 'lord', 'lord_cast', 'lord_win', 'lord_lose', 'fx_gate', 'fx_boom', 'fx_hit', ...FX.map(k => 'fx_' + k), ...D.UNITS.flatMap(u => ['', '_1', '_2', '_3', '_4'].map(s => 'u_' + u.id + s)), ...Object.values(D.FOES).filter(f => !f.img).map(f => 'e_' + f.id), ...D.HEROES.map(h => h.img), ...D.CHAPTERS.map(c => c.bg), ...D.SKILLS.map(s => 's_' + s.id)];
  const img = {}, cache = {}, asked = {};
  // 出招圖要打先載，唔好拖慢開場；未載到就用返企定嗰張
  const need = (list, then) => { for (const n of list) if (img[n]) then && then(); else if (!asked[n] || then) { const i = asked[n] = new Image(); i.onload = () => { img[n] = i; then && then(); }; i.onerror = () => delete asked[n]; i.src = `assets/${n}.webp`; } };

  function load(onStep) {
    let done = 0;
    return Promise.all(names.map(n => new Promise(r => {
      const i = new Image(), end = () => { onStep(++done / names.length); r(); };
      i.onload = () => { img[n] = i; end(); }; i.onerror = end; i.src = `assets/${n}.webp`;
    })));
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  // white：受擊閃白用嘅剪影
  const dress = k => { const n = /^lord(_|$)/.test(k) && g.Art.skin ? k.replace('lord', 'lord_' + g.Art.skin) : k; return img[n] ? n : k; };   // 魔王換造型
  function sprite(key, stage = 0, white = false) {
    key = dress(key);
    // 未有圖就用低一階
    let src = null; for (let i = +stage || 0; i > 0 && !src; i--) src = img[`${key}_${i}`]; src ||= img[key]; if (!src || !white) return src || null;
    const k = key + stage + white; if (cache[k]) return cache[k];
    const c = canvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = white === 'fake' ? 'source-atop' : 'source-in'; x.fillStyle = white === 'fake' ? 'rgba(255,120,190,.38)' : '#fff'; x.fillRect(0, 0, c.width, c.height);
    return cache[k] = c;
  }
  const tint = k => { const c0 = k + 'tint'; if (cache[c0]) return cache[c0]; const m = img[k], c = canvas(m.width, m.height), x = c.getContext('2d'); x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,120,190,.38)'; x.fillRect(0, 0, c.width, c.height); return cache[c0] = c; };
  // 將角色畫入介面入面嘅 <canvas data-sp="u_slime" data-st="1">
  function paint(root) {
    for (const c of root.querySelectorAll('canvas[data-sp]')) {
      const s = sprite(c.dataset.sp, +c.dataset.st || 0); if (!s) continue;
      const n = +c.dataset.size || 160; c.width = c.height = n;
      const k = Math.min(n / s.width, n / s.height), w = s.width * k, h = s.height * k;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, (n - w) / 2, n - h, w, h);
    }
  }

  const SWAP = { slime: 'e_thief', bat: 'e_ninja', skeleton: 'e_warrior', mage: 'e_wizard', golem: 'e_paladin', ghost: 'e_priest', orc: 'e_monk', guard: 'e_bailiff', dragon: 'e_gunner', vampire: 'e_lancer', mimic: 'e_sales', hen: 'e_student', shroom: 'e_clerk', mummy: 'e_bather', duck: 'e_villager' };
  class View {
    constructor(cv) {
      this.cv = cv; this.x = cv.getContext('2d'); this.cam = W; this.manual = 0; this.fx = []; this.nums = []; this.shake = 0; this.time = 0; this.dark = 0;
      this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(cv.parentElement); this.fit();
      let px = null;
      cv.onpointerdown = e => { px = e.clientX; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = e => { if (px !== null) { this.cam -= (e.clientX - px) / this.s; px = e.clientX; this.manual = 4; } };
      cv.onpointerup = cv.onpointercancel = () => px = null;
    }
    fit() {
      const r = this.cv.parentElement.getBoundingClientRect(), d = Math.min(2, g.devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      this.w = r.width; this.h = r.height; this.dpr = d;
      this.cv.width = r.width * d; this.cv.height = r.height * d;
      this.s = Math.max(this.w / W, this.h / 660); this.vw = this.w / this.s;
    }
    reset() { this.fx = []; this.nums = []; this.cam = W; this.shake = 0; this.dark = 0; this.manual = 0; }
    gy(lane) { return this.h / this.s - 34 - lane * 150; }      // 地面有前後深度：lane 0 最近，1 最遠
    big(lane) { return 1.08 - lane * .2; }
    // 企位分隔：engine 淨係計一條線，畫出嚟就將各隻推開，兩軍之間留返條縫。ox 只係畫面偏移
    spread(b, dt) {
      const all = [...b.units, ...b.foes], k = Math.min(1, dt * 7);
      for (const e of all) { e.ox = (e.ox || 0) * (1 - Math.min(1, dt * .8)); e.fx = 0; }
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const p = all[i], q = all[j], hh = p.def.h + q.def.h, dx = q.x + q.ox - p.x - p.ox;
        if (p.dir !== q.dir) {      // 對手：魔物一定喺右邊
          const u = p.dir < 0 ? p : q, f = u === p ? q : p, g = u.x + u.ox - f.x - f.ox, want = hh * .36; if (Math.abs(u.x - f.x) > 160 || g >= want) continue;
          const m = (want - g) / 2; u.fx = Math.max(u.fx, m); f.fx = Math.min(f.fx, -m);
        } else {
          const R = hh * .36, l = (q.lane - p.lane) / .42; if (Math.abs(dx) > R || Math.abs(l) > 1) continue;
          const want = R * Math.sqrt(1 - l * l), m = (want - Math.abs(dx)) / 2; if (m <= 0) continue;
          const back = -p.dir, w = (dx || (p.n - q.n)) > 0 ? 1 : -1; p.fx -= w * m * (back === -w ? 1.4 : .4); q.fx += w * m * (back === w ? 1.4 : .4);      // 多啲向後讓
        }
      }
      for (const e of all) { e.ox = Math.max(-150, Math.min(150, e.ox + Math.max(-60, Math.min(60, e.fx)) * k)); if (e.x + e.ox > LORD_X - 60) e.ox = LORD_X - 60 - e.x; }
    }
    seen(e) { return Object.create(e, { x: { value: e.x + (e.ox || 0) } }); }
    mid(e) { return this.gy(e.lane) - (e.def.fly || 0) - e.def.h * .5 * this.big(e.lane); }
    add(t, draw, wait = 0) { this.fx.push({ t, t0: t, draw, wait }); }
    // 特效圖。原圖全部向左；d = 1 就反轉。foot：底部貼地。from、to：大細變化
    fi(k, x, y, w, t, o = {}) {
      const m = img['fx_' + k], { d = -1, rot = 0, spin = 0, from = .6, to = 1.1, vx = 0, vy = 0, foot = false, wait = 0, tall = 1, a = 1 } = o; if (!m) return;
      this.add(t, (X, p) => { const s = w * (from + (to - from) * (1 - (1 - p) ** 3)), h = s * m.height / m.width * tall; X.globalAlpha = a * (1 - p ** 4); X.translate(x + vx * p, y + vy * p); X.scale(-d, 1); X.rotate(rot + spin * p); X.drawImage(m, -s / 2, foot ? -h : -h / 2, s, h); }, wait);
    }
    // 飛行物：拋物線，箭嘴跟住方向轉
    fly(k, x0, y0, x1, y1, w, t, arc = 0, spin = 0, sway = 0) {
      const m = img['fx_' + k]; if (!m) return; const d = x1 < x0 ? -1 : 1;
      const at = p => [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * arc + Math.sin(p * 11) * sway];
      this.add(t, (X, p) => { const [x, y] = at(p), [u, v] = at(Math.min(1, p + .03)), h = w * m.height / m.width; X.translate(x, y); X.scale(-d, 1); X.rotate(spin ? spin * p : p < .97 ? Math.atan2(y - v, Math.abs(u - x)) : 0); X.drawImage(m, -w / 2, -h / 2, w, h); });
    }
    // 近戰一下：睇邊種招，喺對手身上出邊種痕
    blow(s, x, o) {
      const d = s.dir, L = s.def.look, z = s.def.h * this.big(s.lane), y = o ? this.mid(o) : this.mid(s), g = this.gy(o ? o.lane : s.lane), q = x - d * 14;
      switch (L) {
        case 'claw': this.fi('claw', q, y, z * 1.1, .26, { d, rot: (Math.random() - .5) * .6 }); break;
        case 'smash': this.fi('quake', q, g + 8, z * 1.15, .34, { d, foot: true, from: .5, to: 1 }); this.fi('arc', q - d * 20, y - 10, z * 1.1, .2, { d, rot: -.9 }); if (z > 120) this.quake(4); break;
        case 'thrust': this.fi('thrust', q - d * z * .25, y, z * 1.5, .22, { d, vx: d * 50, from: .8, to: 1.15 }); break;
        case 'bite': this.fi('bite', q, y, z * 1.05, .3, { d, from: 1.25, to: .9 }); break;
        case 'splat': this.fi('splat', q, g + 6, z * 1.15, .3, { d, foot: true }); break;
        case 'roll': this.fi('roll', q - d * z * .5, y, z * 1.7, .3, { d, from: .5, to: 1 }); break;
        case 'punch': this.pop('fx_hit', q, y, z * .95, .22); break;
        default: this.fi('arc', q - d * 10, y, z * 1.25, .24, { d, rot: (Math.random() - .5) * 1.1, tall: Math.random() < .5 ? 1 : -1 });
      }
      if (L !== 'punch') this.pop('fx_hit', x, y, 46, .16);
    }
    // 招式大畫面
    move(v, b) {
      const s = this.seen(v.e), d = s.dir, x = v.x, g = this.gy(.5), sg = this.gy(s.lane), my = this.mid(s), S = (k, w = 0) => w ? this.add(.01, () => Snd.play(k), w) : Snd.play(k);
      switch (v.id) {
        case 'slime': { const m = sprite('u_slime', s.stage); if (m) this.add(.3, (X, p) => { const h = 190, w = h * m.width / m.height; X.translate(x, g - 620 * (1 - p * p)); X.scale(.85, 1.2); X.drawImage(m, -w / 2, -h, w, h); }); this.fi('splat', x, g + 16, 330, .5, { foot: true, wait: .3 }); this.add(.01, () => this.quake(9), .3); this.after(.3, () => this.ring(x, g, 170, '#b6f56a')); S('boom', .3); break; }
        case 'bat': for (let i = 0; i < 3; i++) this.fi('bats', s.x, my + (i - 1) * 46, 170, .55, { vx: -300, from: .8, to: 1.2, wait: i * .13 }); S('shot'); break;
        case 'skeleton': this.add(.95, (X, p) => { const q = Math.sin(p * Math.PI); X.translate(s.x - 270 * q, my - 10); X.rotate(-p * 26); X.lineCap = 'round'; for (const [c, w] of [['#1d1226', 22], ['#fff6dc', 13]]) { X.strokeStyle = X.fillStyle = c; X.lineWidth = w; X.beginPath(); X.moveTo(-26, 0); X.lineTo(26, 0); X.stroke(); for (const [a, e] of [[-30, -8], [-30, 8], [30, -8], [30, 8]]) { X.beginPath(); X.arc(a, e, w * .62, 0, TAU); X.fill(); } } }); this.fi('arc', s.x - 130, my, 190, .3, { wait: .15 }); this.fi('arc', s.x - 190, my, 190, .3, { d: 1, wait: .5 }); S('shot'); break;
        case 'mage': this.fi('circle', x, g, v.r * 2.5, .95, { from: .3, to: 1 }); for (let i = 0; i < 5; i++) { const q = x + (i - 2) * v.r * .42; this.add(.3, (X, p) => { const m = img.fx_orb; if (m) { X.translate(q + 90 * (1 - p), g - 520 * (1 - p)); X.rotate(-1); X.drawImage(m, -40, -40, 80, 80 * m.height / m.width); } }, .4 + i * .05); } this.pop2('fx_boom', x, g - 80, v.r * 2.1, .5, .7); this.after(.7, () => this.quake(10)); S('bolt', .7); break;
        case 'golem': for (let i = 0; i < 4; i++) this.fi('quake', s.x - 50 - i * 58, sg + 14, 200 + i * 26, .6, { foot: true, from: .3, to: 1, wait: i * .06 }); this.quake(12); S('boom'); break;
        case 'ghost': { const m = sprite('u_ghost', s.stage); if (m) this.add(.7, (X, p) => { const h = 170 + 210 * Math.sqrt(p); X.globalAlpha = .75 * (1 - p); X.translate(s.x - 90 * p, sg + 10); X.drawImage(m, -h * m.width / m.height / 2, -h, h * m.width / m.height, h); }); for (let i = 0; i < 3; i++) this.after(i * .1, () => this.ring(s.x - 90, sg - 60, 230, '#7fe9ee', .5)); this.text(x, my - 90, t('boo'), '#7fe9ee', 44, .9); S('roar'); break; }
        case 'orc': v.e.spinT = b.t; for (let i = 0; i < 4; i++) this.fi('arc', s.x + (i % 2 ? 60 : -60), my + 10, 260, .26, { d: i % 2 ? 1 : -1, wait: i * .17, from: .8, to: 1.2 }); S('special'); break;
        case 'guard': this.ring(s.x, sg, v.r, '#ffd35a', .7); this.ring(s.x, sg, v.r * .7, '#fff2a8', .5); S('break'); break;
        case 'dragon': for (let i = 0; i < 6; i++) { const q = s.x - 110 - i * 70; this.fi('fire', q, g - 50, 190 + i * 14, .5, { from: .5, to: 1.15, wait: i * .1, vx: -40 }); this.after(i * .1, () => this.burst(q, g - 20, i % 2 ? '#ffb14a' : '#ff6a2a', 9, 110)); } this.quake(14); S('boom'); break;
        case 'vampire': { const m = sprite('u_vampire', s.stage), h = s.def.h; if (m) for (let i = 0; i < 4; i++) this.add(.35 + i * .06, (X, p) => { X.globalAlpha = .4 * (1 - p); const w = h * m.width / m.height; X.drawImage(m, s.x + 45 * i - w / 2, sg - h, w, h); }); this.fi('claw', s.x - 30, my, 230, .4, {}); this.fi('claw', s.x - 60, my, 230, .4, { d: 1, wait: .12 }); this.after(.15, () => this.burst(s.x - 40, my, '#ff3b5c', 14, 120)); S('special'); break; }
        case 'mimic': this.fi('bite', x, g - 70, 280, .5, { from: 1.4, to: .85 }); this.after(.25, () => { this.burst(x, g - 60, '#ffd35a', 16, 150); this.quake(8); }); S('coin', .25); break;
        case 'hen': this.fi('feather', s.x - 10, my, 150, .5, {}); this.pop('fx_hit', s.x - 60, my, 110, .3); S('cluck'); break;
        case 'shroom': for (let i = 0; i < 4; i++) this.fi('spore', x + (i % 2 ? 40 : -40), g - 10, 240, .85, { foot: true, from: .5, to: 1.15, wait: i * .5, a: .85, vy: -20 }); S('spore'); break;
        case 'mummy': this.fi('roll', s.x - 130, my, 320, .5, { from: .3, to: 1 }); S('shot'); break;
        case 'duck': this.fi('wave', s.x - 60, g + 40, 430, .85, { foot: true, vx: -330, from: .7, to: 1.05 }); this.quake(10); S('special'); break;
      }
    }
    after(w, fn) { let done = false; this.add(.02, () => { if (!done) { done = true; fn(); } }, w); }
    pop2(k, x, y, size, t, w) { this.after(w, () => this.pop(k, x, y, size, t)); }
    ring(x, y, r, c, t = .5) { this.add(t, (X, p) => { X.globalAlpha = 1 - p; X.strokeStyle = c; X.lineWidth = 16 * (1 - p) + 2; X.beginPath(); X.ellipse(x, y, r * p, r * p * .45, 0, 0, TAU); X.stroke(); }); }
    burst(x, y, c, n = 7, v = 90) {
      const a = Array.from({ length: n }, () => [Math.random() * TAU, v * (.4 + Math.random() * .8), 4 + Math.random() * 7]);
      this.add(.4, (X, p) => { X.fillStyle = c; X.globalAlpha = 1 - p * p; for (const [q, d, r] of a) { X.beginPath(); X.arc(x + Math.cos(q) * d * p, y + Math.sin(q) * d * p + 60 * p * p, r * (1 - p), 0, TAU); X.fill(); } });
    }
    // 特效圖：彈大再淡出
  pop(k, x, y, size, t) {
    const m = img[k], r = (Math.random() - .5) * .8; if (!m) return;
    this.add(t, (X, p) => { const s = size * (.55 + .55 * Math.sqrt(p)), h = s * m.height / m.width; X.globalAlpha = 1 - p * p * p; X.translate(x, y); X.rotate(r); X.drawImage(m, -s / 2, -h / 2, s, h); });
  }
  // 每章唔同嘅飄浮粒子：孢子、雪、火星、花瓣
  motes(X, ch, VH, T) {
    if (calm) return;
    const [c, vy, r, sway] = [['#c9f58a', -14, 4, 26], ['#ffffff', 38, 4, 18], ['#ff8fae', 26, 5, 44], ['#ffb04a', -46, 3.5, 14], ['#d9b3ff', 9, 3.5, 30], ['#bfe0ff', -6, 3, 8], ['#ff9fc0', 24, 5, 40], ['#fff6da', 20, 5, 46], ['#ffe9b0', 8, 3.5, 24], ['#ffffff', -30, 6, 30], ['#ffd9ec', 18, 5, 40], ['#ffcf5a', -18, 4, 30], ['#d8dde8', 10, 3, 16], ['#ffe6f0', 22, 5, 44], ['#ff8fd0', -24, 6, 26]][ch];
    X.fillStyle = c;
    for (let i = 0; i < 34; i++) {
      const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1, H = VH + 40;
      const y = (((b * H + vy * (.5 + a) * T) % H) + H) % H - 20, x = a * W + Math.sin(T * .7 + i) * sway;
      X.globalAlpha = .25 + .5 * Math.abs(Math.sin(T * (.6 + a) + i)); X.beginPath(); X.ellipse(x, y, r * (.6 + b), r * (ch === 2 || ch >= 6 ? .35 : .6 + b), i + T, 0, TAU); X.fill();
    }
    X.globalAlpha = 1;
  }
  text(x, y, s, c, size = 24, t = .8) { if (this.nums.length < 60) this.nums.push({ x: x + (Math.random() - .5) * 30, y, s, c, size, t, t0: t }); }
    event(e, b) {
      if (e.e && e.to) e.x = e.to.x + (e.to.ox || 0); else if (e.e && e.k !== 'shot' && Math.abs(e.x - e.e.x) < 1) e.x += e.e.ox || 0;      // 跟返畫面企位
      const gm = this.gy(.5);
      switch (e.k) {
        case 'dmg': if (e.big || this.nums.length < 16) this.text(e.x, this.mid(e.e) - e.e.def.h * .4, e.v >= 1e5 ? Lang.num(e.v) : e.v, e.e.dir > 0 ? '#fff3c4' : '#ffb3bd', e.big ? 32 : 22); break;
        case 'miss': this.text(e.x, this.mid(e.e) - 30, t('miss'), '#c9d8ff', 20); break;
        case 'heal': this.burst(e.x, this.mid(e.e), '#fff2a8', 6, 60); break;
        case 'slash': this.blow(e.e, e.x, e.to); break;
        case 'cast': { const u = this.seen(e.e), n = u.def.mv.name; if (this.time - (this.said?.[u.def.id] ?? -9) > 2) { (this.said ||= {})[u.def.id] = this.time; this.text(e.x, this.mid(u) - u.def.h * .75, n + '!', '#ffe27a', 32, 1.1); }
          this.add(.45, (X, p) => { const y = this.gy(u.lane), h = u.def.h * 1.2; X.globalAlpha = .85 * (1 - p); X.strokeStyle = '#ffe27a'; X.lineWidth = 7; X.beginPath(); X.ellipse(u.x, y, h * (1.1 - p * .8), h * .3 * (1.1 - p * .8), 0, 0, TAU); X.stroke(); X.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = h * .55; X.beginPath(); X.moveTo(u.x + Math.cos(a) * q, y - ((p * 1.3 + i * .16) % 1) * h); X.lineTo(u.x + Math.cos(a) * q, y - ((p * 1.3 + i * .16) % 1) * h - 26); X.stroke(); } }); break; }
        case 'move': this.dark = Math.max(this.dark, e.e.def.cost >= 140 ? .75 : .45); this.move(e, b); break;
        case 'shot': {
          const u = e.e && this.seen(e.e), T = e.t || .2, x0 = e.lord ? LORD_X - 95 : u.x + u.dir * u.def.h * .35, y0 = e.lord ? this.gy(.4) - 190 : this.mid(u) - 8, y1 = e.to ? this.mid(e.to) : gm - 55, k = e.lord ? 'orb' : u.def.look, far = Math.abs(e.x - x0), big = e.aoe > 100;
          const [w, arc, spin, sway] = { arrow: [96, far * .22, 0, 0], fire: [big ? 190 : 100, 20, 0, 0], orb: [e.lord ? 78 : 92, 40, 0, 6], wisp: [92, 0, 0, 26], paper: [74, 70, -9, 8], ball: [84, far * .28, 0, 0], holy: [70, 30, 9, 0] }[k] || [80, 30, 0, 0];
          this.fly(k, x0, y0, e.x, y1, w, T, arc, spin, sway); this.burst(x0, y0, e.c, 4, 40);
          this.after(T, () => { if (e.aoe) { this.ring(e.x, gm, e.aoe, e.c, .4); this.pop('fx_boom', e.x, y1, e.aoe * (big ? 1.9 : 1.5), .38); if (big) this.quake(7); } else this.pop('fx_hit', e.x, y1, 62, .2); this.burst(e.x, y1, e.c, e.aoe ? 10 : 5, e.aoe || 60); }); break;
        }
        case 'die': {
          const s = this.seen(e.e), sp = this.spOf(s), y = this.gy(s.lane) - (s.def.fly || 0), h = s.def.h * this.big(s.lane);
          this.add(.7, (X, p) => { if (!sp) return; X.globalAlpha = 1 - p; X.translate(s.x - s.dir * 70 * p, y - 90 * Math.sin(p * 2.2)); X.rotate(-s.dir * p * 1.8); const w = h * sp.width / sp.height; X.drawImage(sp, -w / 2, -h, w, h); });
          this.burst(e.x, y - h * .4, s.dir > 0 ? '#ffe9b0' : '#b58cff', 8); break;
        }
        case 'meteor': {
          const m = img.s_meteor;
          this.add(.45, (X, p) => { const x = e.x + 420 * (1 - p), y = gm - 40 - 620 * (1 - p); if (m) X.drawImage(m, x - 110, y - 130, 220, 220 * m.height / m.width); else { X.fillStyle = '#ff7a2a'; X.beginPath(); X.arc(x, y, 60, 0, TAU); X.fill(); } }); break;
        }
        case 'boom': this.quake(16); this.pop('fx_boom', e.x, gm - 90, e.r * 2.2, .6); this.ring(e.x, gm, e.r * 1.4, '#ffb14a', .6); this.burst(e.x, gm - 40, '#ff6a2a', 22, e.r * 1.3); this.burst(e.x, gm - 40, '#ffe08a', 14, e.r); break;
        case 'roar': this.quake(14); for (let i = 0; i < 4; i++) this.add(.6 + i * .16, (X, p) => { X.globalAlpha = (1 - p) * .8; X.strokeStyle = '#b06bff'; X.lineWidth = 18; X.beginPath(); X.arc(LORD_X, gm - 120, 1500 * p, Math.PI * .8, Math.PI * 1.2); X.stroke(); }); break;
        case 'blood': this.add(.9, (X, p) => { X.globalAlpha = .4 * (1 - p); X.fillStyle = '#d01235'; X.fillRect(0, 0, W, 900); }); for (const u of b.units) this.burst(u.x, this.mid(u), '#ff3b5c', 6, 60); break;
        case 'bolt': this.quake(18); this.dark = 1; for (const x of e.xs) {
          const pts = Array.from({ length: 8 }, (_, i) => [x + (i === 7 ? 0 : (Math.random() - .5) * 90), i / 7 * (gm - 10)]);
          this.add(.5, (X, p) => { X.globalAlpha = 1 - p * p; X.lineJoin = 'miter'; for (const [c, w] of [['#ff4fd0', 20], ['#fff', 7]]) { X.strokeStyle = c; X.lineWidth = w * (1 - p * .6); X.beginPath(); pts.forEach(([a, y], i) => i ? X.lineTo(a, y) : X.moveTo(a, y)); X.stroke(); } });
        } break;
        case 'special': {
          this.quake(16); const s = e.e, c = { freeze: '#a8ecff', slash: '#ff6a4a', drain: '#ff6fa0', summon: '#c79bff', sleep: '#e8dcb0', queue: '#c8f0b0', splash: '#a8e4ff', exam: '#fff', tax: '#ffd35a', copy: '#ff9fdc', time: '#8fb8ff' }[e.kind] || '#ffe27a';
          this.add(.55, (X, p) => { const q = Math.min(1, p * 2.2); X.globalAlpha = 1 - p; X.fillStyle = c; X.beginPath(); X.moveTo(s.x, gm + 30); X.quadraticCurveTo(s.x + e.range * q, gm - 20, s.x + e.range * q * .9, gm - 230); X.quadraticCurveTo(s.x + e.range * q * .6, gm - 40, s.x, gm - 20); X.fill(); });
          this.ring(s.x, gm, e.range, c, .6); break;
        }
        case 'charge': this.text(e.x, this.mid(e.e) - 130, e.e.def.sp.name + '!', '#ffe27a', 40, 1.3); break;
        case 'break': this.text(e.x, this.mid(e.e) - 130, t('broke'), '#7dffcf', 40, 1); break;
        case 'rage': this.text(e.x, this.mid(e.e) - 130, t('rage'), '#ff7a5a', 40, 1.4); this.ring(e.x, gm, 260, '#ff5a3a'); break;
        case 'blob': this.text(e.x, this.mid(e.e) - 60, t('blob'), '#b6f56a', 26, 1.1); this.burst(e.x, this.mid(e.e), '#8fd94a', 12, 90); break;
        case 'spore': this.burst(e.x, this.mid(e.e), '#b98cff', 18, 130); this.ring(e.x, gm, 130, '#b98cff'); break;
        case 'spite': this.burst(e.x, this.mid(e.e), '#ff8a5a', 10, 85); this.ring(e.x, gm, 85, '#ff8a5a', .35); break;
        case 'coin': this.text(e.x, this.mid(e.e) - 40, '+' + D.UNITS.find(u => u.bounty).bounty, '#7fd4ff', 26, .9); this.burst(e.x, this.mid(e.e), '#ffd35a', 8, 80); break;
        case 'steal': this.text(e.x, this.mid(e.e) - 60, t('steal'), '#7fd4ff', 24, .9); break;
        case 'tick': this.text(W / 2, 150, t(e.ours ? 'tickUs' : 'tickFoe'), e.ours ? '#b6f56a' : '#ff9a8a', 40, 1.5); break;
        case 'late': this.quake(6); this.text(W / 2, 190, t('late'), '#ff9a8a', 40, 2.4); break;
        case 'sale': this.text(LORD_X - 200, 170, t('saleNew'), '#ffe27a', 36, 1.6); break;
        case 'drop': { const x = e.x; this.add(1, (X, p) => { const q = Math.min(1, p / .7), y = (gm - 30) * q * q; X.globalAlpha = p > .8 ? (1 - p) * 5 : 1; X.translate(x, y); X.rotate(Math.sin(p * 9) * .3); X.lineWidth = 5; X.strokeStyle = '#1d1226'; X.fillStyle = '#c9702a'; X.beginPath(); X.ellipse(0, 0, 40, 28, 0, 0, TAU); X.fill(); X.stroke(); X.fillStyle = '#fff3dc'; for (const s of [-1, 1]) { X.beginPath(); X.roundRect(s * 38 - 9, -26, 18, 10, 5); X.fill(); X.stroke(); } X.fillStyle = '#eaa05a'; X.beginPath(); X.ellipse(-8, -8, 16, 8, -.3, 0, TAU); X.fill(); }); break; }
        case 'cluck': this.text(e.x, this.mid(e.e) - 40, t('cluck'), '#ffd35a', 28, .9); break;
        case 'help': this.quake(8); this.text(e.x - 190, this.mid(e.e) - 110, t('helpIn'), '#ffe27a', 32, 1.4); this.ring(e.x, gm, 260, '#ffe27a'); break;
        case 'bye': this.text(e.x, this.mid(e.e) - 110, t('helpOut'), '#ffe27a', 32, 1.4); this.burst(e.x, this.mid(e.e), '#fff3c4', 10, 90); break;
        case 'revive': this.text(e.x, this.mid(e.e) - 30, t('rebuild'), '#e8e2ff', 22); break;
        case 'heroRevive': this.text(e.x, this.mid(e.e) - 130, t('revive'), '#fff2a8', 42, 1.6); this.ring(e.x, gm, 420, '#fff2a8', .9); this.quake(10); break;
        case 'hero': this.quake(20); this.ring(0, gm, 900, '#fff2a8', .8); if (this.vw < W - 50) { this.cam = 0; this.manual = 1.6; } break;
        case 'lordHit': this.quake(5); this.text(LORD_X, gm - 250, e.v >= 1e5 ? Lang.num(e.v) : e.v, '#ff5a6e', 30); break;
      }
    }
    quake(n) { if (!calm) this.shake = Math.max(this.shake, n); }
    // 扮嘢：山寨魔物染粉紅；角色互換嗰晚，我哋著晒冒險者衫
    key(e) { return e.def.img || (e.dir < 0 ? this.swap && SWAP[e.def.id] || 'u_' : 'e_') + (e.dir < 0 && this.swap && SWAP[e.def.id] ? '' : e.def.id); }
    fake(e) { return e.dir > 0 && e.def.img?.[0] === 'u'; }
    spOf(e) { return sprite(this.key(e), e.stage, this.fake(e) && 'fake'); }

    draw(b, dt, alpha = 1, speed = 1) {
      const X = this.x, { s, w, h } = this; if (!w) return;
      this.swap = b.rule === 'swap';
      this.time += dt; const T = this.time;
      // 鏡頭：細螢幕自動跟住戰線
      this.manual = Math.max(0, this.manual - dt);
      const max = Math.max(0, W - this.vw);
      if (!this.manual) {
        const fx = b.foes.length ? Math.max(...b.foes.map(f => f.x)) : null, ux = b.units.length ? Math.min(...b.units.map(u => u.x)) : null;
        const c = fx !== null && ux !== null ? (fx + ux) / 2 : fx !== null ? Math.max(fx, 900) : W;
        this.cam += (Math.max(0, Math.min(max, c - this.vw / 2)) - this.cam) * Math.min(1, dt * 2.5);
      }
      this.cam = Math.max(0, Math.min(max, this.cam));
      this.shake *= Math.pow(.004, dt);
      const jx = (Math.random() - .5) * this.shake, jy = (Math.random() - .5) * this.shake, k = s * this.dpr;
      const base = () => X.setTransform(k, 0, 0, k, (-this.cam + jx) * k, jy * k);
      base(); const VH = h / s;
      const ch = b.dream ? b.dream.ch : Math.floor(b.floor / D.PER), bg = img[D.CHAPTERS[ch].bg];
      if (bg) { const bh = Math.max(W * bg.height / bg.width, VH + 60); X.drawImage(bg, -20, VH - bh + Math.min(100, bh - VH - 20), W + 40, bh); }
      else { X.fillStyle = '#2b1a38'; X.fillRect(-20, -20, W + 40, VH + 40); }
      if (b.dream) { X.fillStyle = 'rgba(126,60,214,.3)'; X.fillRect(-20, -20, W + 40, VH + 40); }
      this.dark = Math.max(0, this.dark - dt * 1.6);
      if (this.dark > 0) { X.fillStyle = `rgba(12,4,24,${this.dark * .6})`; X.fillRect(-20, -20, W + 40, VH + 40); }
      this.motes(X, b.dream ? 4 : ch, VH, T);
      const gate = img.fx_gate; if (gate) { const gh = 300, gw = gh * gate.width / gate.height; X.drawImage(gate, 62 - gw / 2, this.gy(.75) - gh + 14, gw, gh); }
      // 入口光
      const gr = X.createRadialGradient(0, this.gy(.5) - 100, 10, 0, this.gy(.5) - 100, 260); gr.addColorStop(0, 'rgba(255,240,190,.75)'); gr.addColorStop(1, 'rgba(255,240,190,0)');
      X.fillStyle = gr; X.fillRect(-20, 0, 300, VH);

      // 魔王
      const L = b.lord, pose = b.over === 'lose' ? 'lord_lose' : b.over === 'win' ? 'lord_win' : L.act > 0 ? 'lord_cast' : 'lord';
      const ls = sprite(img[pose] ? pose : 'lord', 0, L.hurt > .15 && !b.over), ly = this.gy(.3);
      this.shadow(LORD_X, ly, 95);
      if (ls) {
        const h0 = { lord_lose: 170, lord_win: 290 }[pose] || 238, H = h0 * (1 + Math.sin(T * 2) * .012), wd = h0 * ls.width / ls.height, lean = L.act > 0 ? -.05 * Math.sin(L.act * 9) : 0;
        X.save(); X.translate(LORD_X + (L.hurt > 0 ? Math.random() * 8 : 0), ly); X.rotate(lean); X.drawImage(ls, -wd / 2, -H, wd, H); X.restore();
      }
      // 角色，由遠到近
      this.spread(b, dt);
      const all = [...b.units, ...b.foes].sort((p, q) => q.lane - p.lane);
      for (const e of all) this.actor(e, T, b);
      base();
      for (const f of this.fx) { if (f.wait > 0) { f.wait -= dt * speed; continue; } f.t -= dt * speed; X.save(); f.draw(X, Math.min(1, 1 - Math.max(0, f.t) / f.t0)); X.restore(); }
      this.fx = this.fx.filter(f => f.t > 0);
      X.textAlign = 'center'; X.lineJoin = 'round';
      const small = Math.max(1, .62 / s);     // 細螢幕字放大返
      for (const n of this.nums) {
        n.t -= dt; const p = 1 - n.t / n.t0; X.globalAlpha = Math.max(0, Math.min(1, (1 - p) * 2.5));
        X.font = `900 ${n.size * small}px ${Lang.font}`; X.lineWidth = 6; X.strokeStyle = '#1d1226'; X.fillStyle = n.c;
        const y = Math.max(40, n.y - 46 * p); X.strokeText(n.s, n.x, y); X.fillText(n.s, n.x, y);
      }
      this.nums = this.nums.filter(n => n.t > 0); X.globalAlpha = 1;
      if (b.blood > 0) { X.fillStyle = `rgba(190,10,50,${.1 + .04 * Math.sin(T * 6)})`; X.fillRect(-20, -20, W + 40, VH + 40); }
    }
    shadow(x, y, r) { const X = this.x; X.fillStyle = 'rgba(20,8,30,.38)'; X.beginPath(); X.ellipse(x, y, r, r * .2, 0, 0, TAU); X.fill(); }
    actor(e, T, b) {
      const X = this.x, ex = e.x + (e.ox || 0), d = e.def, sp0 = this.spOf(e), y = this.gy(e.lane), H = d.h * [1, 1.1, 1.2, 1.27, 1.34][e.stage] * (e.elite ? 1.15 : 1) * this.big(e.lane), hot = b.t - (e.hitT ?? -9), long = d.sp ? .42 : Math.min(.34, d.iv * .3);
      this.shadow(ex, y, H * .38);
      const pose = dress(this.key(e)) + (e.stage && this.key(e)[0] === 'u' ? '_' + e.stage : '') + '_atk';
      let dx = 0, dy = -(d.fly || 0), rot = 0, sx = 1, sy = 1; const q = T * (d.speed / 9 + 3) + e.ph;
      if (d.fly) dy += Math.sin(T * 5 + e.ph) * 9;
      if (e.stun > 0) rot = Math.sin(T * 20) * .04;
      else if (e.kbT > 0) { dy -= Math.sin(e.kbT / .35 * Math.PI) * 36; rot = -e.dir * .25; }
      else if (e.st === 'wind') { const p = 1 - e.tm / (d.iv * .25); rot = -e.dir * .2 * p; dx = -e.dir * 20 * p; sy = 1 - .1 * p; sx = 1 + .08 * p; }      // 收手
      else if (e.st === 'cast') { const p = 1 - e.tm / .45; dx = (Math.random() - .5) * 6 * p; dy -= 16 * p; sy = 1 + .12 * p; sx = 1 - .05 * p; }
      else if (e.st === 'special') { dx = (Math.random() - .5) * 7; sy = 1.06; }
      else if (hot < long) { const p = hot / long; dx = e.dir * (d.range < 170 ? 46 : 14) * (p < .25 ? p * 4 : 1 - (p - .25) / .75); if (!img[pose]) rot = e.dir * .28 * (1 - p); }      // 出招，再收招
      else if (e.moving) { dy -= Math.abs(Math.sin(q)) * 9; rot = Math.sin(q) * .07; if (d.id === 'slime') { sx = 1 + Math.sin(q * 2) * .12; sy = 2 - sx; } }
      else { sy = 1 + Math.sin(T * 4 + e.ph) * .025; sx = 2 - sy; }
      if (e.spinT !== undefined && b.t - e.spinT < .7) sx *= Math.cos((b.t - e.spinT) * 27);
      if (e.flash > .08 && !(b.t - e.flT < .4)) e.flT = b.t;      // 白閃短啲、疏啲，唔好遮住出招
      if (e.flash > 0 && !e.boss) dx -= e.dir * 9 * e.flash / .12;      // 中招向後彈一彈
      const act = hot < long && e.kbT <= 0 && img[pose] ? this.fake(e) ? tint(pose) : img[pose] : null, sp = act || sp0, lit = !act && b.t - e.flT < .06 ? sprite(this.key(e), e.stage, true) : null, zoom = sp0 ? H / sp0.height : 1;
      if (e.st === 'special') { const p = 1 - e.tm / e.tm0; X.globalAlpha = .25 + .5 * p; X.fillStyle = d.sp.kind === 'freeze' ? '#a8ecff' : '#ffd35a'; X.beginPath(); X.ellipse(ex + d.sp.range / 2 * p, y, d.sp.range / 2 * p + 40, 24, 0, 0, TAU); X.fill(); X.globalAlpha = 1; }
      X.save(); X.translate(ex + dx, y + dy); X.rotate(rot); X.scale(this.key(e)[0] === (e.dir < 0 ? 'u' : 'h') || this.key(e)[0] === (e.dir < 0 ? 'l' : 'e') ? sx : -sx, sy);      // 借用對面陣營嘅圖要反轉
      if (d.id === 'ghost') X.globalAlpha = .85;
      if (sp) { const w = sp.width * zoom, h = sp.height * zoom; X.drawImage(sp, -w / 2, -h, w, h); if (lit) { X.globalAlpha = .5; X.drawImage(lit, -w / 2, -h, w, h); X.globalAlpha = 1; } }
      else { X.fillStyle = e.dir < 0 ? '#8d4fd0' : '#e8c25a'; X.beginPath(); X.ellipse(0, -H / 2, H * .35, H / 2, 0, 0, TAU); X.fill(); }
      X.restore();
      if (e.ice > 0) { X.fillStyle = 'rgba(170,235,255,.55)'; X.strokeStyle = '#e8fbff'; X.lineWidth = 3; X.beginPath(); X.moveTo(ex - H * .4, y + 4); X.lineTo(ex - H * .3, y + dy - H * .8); X.lineTo(ex + 5, y + dy - H * 1.02); X.lineTo(ex + H * .36, y + dy - H * .7); X.lineTo(ex + H * .42, y + 4); X.closePath(); X.fill(); X.stroke(); }
      if (e.ward > 0) { X.strokeStyle = '#ffe27a'; X.fillStyle = 'rgba(255,220,120,.16)'; X.lineWidth = 4; X.globalAlpha = Math.min(1, e.ward * 2); X.beginPath(); X.ellipse(ex, y + dy - H * .48, H * .55, H * .62, 0, 0, TAU); X.fill(); X.stroke(); X.globalAlpha = 1; }
      if (e.tied > 0 && img.fx_roll) { const m = img.fx_roll, w = H * .95; for (const q of [.35, .62]) X.drawImage(m, ex - w / 2, y + dy - H * q - w * .14, w, w * .28); }
      if (e.nap > 0) { X.font = `900 30px ${Lang.font}`; X.textAlign = 'center'; X.lineWidth = 6; X.strokeStyle = '#1d1226'; X.fillStyle = '#fff'; const zy = y + dy - H - 12 - (T * 26 + e.ph * 9) % 26; X.strokeText('Zz', ex + 18, zy); X.fillText('Zz', ex + 18, zy); }
      if (e.hp < e.max && !e.boss) {
        const w = 58, yy = y + dy - H - 14; X.fillStyle = '#1d1226'; X.fillRect(ex - w / 2 - 2, yy - 2, w + 4, 10);
        X.fillStyle = e.dir < 0 ? '#9be35a' : '#ff5a5a'; X.fillRect(ex - w / 2, yy, w * Math.max(0, e.hp / e.max), 6);
      }
    }
  }

  // ---- 合成音效 ----
  const Snd = {
    mute: false, last: {},
    unlock() { try { this.ac ||= new (g.AudioContext || g.webkitAudioContext)(); if (this.ac.state === 'suspended') this.ac.resume().catch(() => { }); } catch { } },
    tone(f, t, type = 'square', v = .05, to = f, at = 0) {
      if (!this.ac || this.mute) return; const a = this.ac, o = a.createOscillator(), n = a.createGain(), s = a.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + t);
      n.gain.setValueAtTime(v, s); n.gain.exponentialRampToValueAtTime(.0005, s + t); o.connect(n).connect(a.destination); o.start(s); o.stop(s + t);
    },
    noise(t, v = .15, freq = 900) {
      if (!this.ac || this.mute) return; const a = this.ac, len = a.sampleRate * t | 0, bf = a.createBuffer(1, len, a.sampleRate), d = bf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), n = a.createGain(); s.buffer = bf; f.type = 'lowpass'; f.frequency.value = freq; n.gain.value = v; s.connect(f).connect(n).connect(a.destination); s.start();
    },
    play(k) {
      const now = performance.now(), gap = { dmg: 70, shot: 90, die: 90, coin: 150, spore: 150 }[k] || 0; if (now - (this.last[k] || -999) < gap) return; this.last[k] = now;
      const seq = (a, type, d = .12, v = .06) => a.forEach((f, i) => this.tone(f, d * 1.8, type, v, f, i * d));
      ({
        click: () => this.tone(520, .06, 'triangle', .07), deploy: () => this.tone(240, .12, 'square', .04, 480), dmg: () => this.noise(.06, .09, 1600), shot: () => this.tone(700, .1, 'sawtooth', .02, 250),
        die: () => this.tone(300, .18, 'triangle', .06, 80), boom: () => { this.noise(.7, .5, 500); this.tone(110, .5, 'sine', .25, 30); },
        roar: () => { this.tone(130, .9, 'sawtooth', .12, 50); this.noise(.8, .3, 400); }, blood: () => seq([220, 262, 330, 440], 'sawtooth', .08, .04), bolt: () => { this.noise(.5, .5, 5000); this.tone(1200, .4, 'sawtooth', .07, 60); },
        warn: () => seq([440, 330, 440, 330], 'square', .22, .05), hero: () => { seq([392, 523, 659, 784], 'square', .12, .06); this.noise(.5, .3, 600); }, charge: () => this.tone(200, 1.2, 'sawtooth', .04, 900), special: () => this.noise(.5, .45, 1500),
        break: () => seq([880, 660], 'square', .07), blob: () => this.tone(180, .22, 'sine', .14, 520), late: () => seq([330, 440, 330, 440], 'square', .16, .05), spore: () => this.noise(.3, .2, 700), coin: () => seq([988, 1319], 'square', .05, .04), steal: () => seq([660, 440], 'square', .06, .04), tick: () => seq([1200, 900, 1200, 900], 'triangle', .09, .06), sale: () => seq([784, 988, 1175], 'square', .07, .05), drop: () => this.tone(900, .6, 'sine', .05, 200), cluck: () => seq([740, 990, 740], 'square', .05, .05), help: () => seq([392, 523, 784], 'square', .09, .06), bye: () => seq([523, 392], 'triangle', .1, .07), wave: () => this.tone(180, .3, 'square', .04, 150), lordHit: () => this.tone(95, .15, 'square', .08, 60), up: () => seq([523, 659, 784], 'triangle', .07, .08), evo: () => seq([392, 494, 587, 784, 988], 'square', .09, .05),
        win: () => seq([523, 523, 523, 698, 880, 1047], 'square', .14, .06), lose: () => seq([330, 294, 262, 196], 'triangle', .25, .1), no: () => this.tone(140, .1, 'square', .04, 110),
      }[k] || (() => { }))();
    },
    // 簡單小調背景音
    music(on) {
      clearInterval(this.mt); if (!on) return; let i = 0; const bass = [110, 110, 87.3, 98], mel = [0, 7, 12, 15, 12, 7, 3, 7];
      this.mt = setInterval(() => { if (document.hidden) return; const r = bass[(i >> 4) % 4]; if (i % 8 === 0) this.tone(r, .5, 'triangle', .07); if (i % 2 === 0) this.tone(r * 2 * 2 ** (mel[(i >> 1) % 8] / 12), .22, 'square', .012); i++; }, 150);
    },
  };
  Object.assign(g, { Art: { skin: '', load, need, sprite, paint, img, names }, View, Snd });
})(window);
