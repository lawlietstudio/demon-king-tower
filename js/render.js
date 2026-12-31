// 圖像載入、進化換色、戰場繪製、合成音效
(function (g) {
  const D = g.DATA, { W, LORD_X } = D, TAU = Math.PI * 2;
  const calm = g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const names = [...D.TIPS.filter(x => x.skin && g.Shell.app).flatMap(x => ['', '_cast', '_win', '_lose'].map(p => `lord_${x.skin}${p}`)), 'lord', 'lord_cast', 'lord_win', 'lord_lose', 'fx_gate', 'fx_boom', 'fx_hit', ...D.UNITS.flatMap(u => ['', '_1', '_2'].map(s => 'u_' + u.id + s)), ...Object.values(D.FOES).filter(f => !f.img).map(f => 'e_' + f.id), ...D.HEROES.map(h => h.img), ...D.CHAPTERS.map(c => c.bg), ...D.SKILLS.map(s => 's_' + s.id)];
  const img = {}, cache = {};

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
    const src = (stage && img[`${key}_${stage}`]) || img[key]; if (!src || !white) return src || null;
    const k = key + stage + white; if (cache[k]) return cache[k];
    const c = canvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = white === 'fake' ? 'source-atop' : 'source-in'; x.fillStyle = white === 'fake' ? 'rgba(255,120,190,.38)' : '#fff'; x.fillRect(0, 0, c.width, c.height);
    return cache[k] = c;
  }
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
    gy(lane) { return this.h / this.s - 62 - lane * 62; }
    mid(e) { return this.gy(e.lane) - (e.def.fly || 0) - e.def.h * .5; }
    add(t, draw) { this.fx.push({ t, t0: t, draw }); }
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
      const gm = this.gy(.5);
      switch (e.k) {
        case 'dmg': this.text(e.x, this.mid(e.e) - e.e.def.h * .4, e.v >= 1e5 ? Lang.num(e.v) : e.v, e.e.dir > 0 ? '#fff3c4' : '#ffb3bd', e.big ? 32 : 22); break;
        case 'miss': this.text(e.x, this.mid(e.e) - 30, t('miss'), '#c9d8ff', 20); break;
        case 'heal': this.burst(e.x, this.mid(e.e), '#fff2a8', 6, 60); break;
        case 'slash': this.pop('fx_hit', e.x + e.e.dir * 8, this.mid(e.e), 74, .2); break;
        case 'shot': {
          const x0 = e.lord ? LORD_X - 95 : e.e.x + e.e.dir * 35, y0 = e.lord ? this.gy(.4) - 190 : this.mid(e.e), y1 = gm - 45, c = e.c, big = e.aoe > 100 ? 26 : e.lord ? 16 : 10;
          this.add(.2, (X, p) => { X.strokeStyle = c; X.lineCap = 'round'; const q = Math.max(0, p - .35); X.lineWidth = big; X.globalAlpha = .85; X.beginPath(); X.moveTo(x0 + (e.x - x0) * q, y0 + (y1 - y0) * q); X.lineTo(x0 + (e.x - x0) * p, y0 + (y1 - y0) * p); X.stroke(); });
          if (e.aoe) { this.ring(e.x, gm, e.aoe, c, .45); if (e.aoe > 100) this.pop('fx_boom', e.x, gm - 70, e.aoe * 1.7, .4); } this.burst(e.x, y1, c, e.aoe ? 10 : 4, e.aoe || 50); break;
        }
        case 'die': {
          const s = e.e, sp = this.spOf(s), y = this.gy(s.lane) - (s.def.fly || 0), h = s.def.h;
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

    draw(b, dt, alpha = 1) {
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
      const all = [...b.units, ...b.foes].sort((p, q) => q.lane - p.lane);
      for (const e of all) this.actor(e, T, b);
      base();
      for (const f of this.fx) { f.t -= dt; X.save(); f.draw(X, Math.min(1, 1 - Math.max(0, f.t) / f.t0)); X.restore(); }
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
      const X = this.x, d = e.def, sp0 = this.spOf(e), y = this.gy(e.lane), H = d.h * (1 + e.stage * .1) * (e.elite ? 1.15 : 1);
      this.shadow(e.x, y, H * .38);
      let dx = 0, dy = -(d.fly || 0), rot = 0, sx = 1, sy = 1; const q = T * (d.speed / 9 + 3) + e.ph;
      if (d.fly) dy += Math.sin(T * 5 + e.ph) * 9;
      if (e.stun > 0) rot = Math.sin(T * 20) * .04;
      else if (e.kbT > 0) { dy -= Math.sin(e.kbT / .35 * Math.PI) * 36; rot = -e.dir * .25; }
      else if (e.st === 'wind') { const p = 1 - e.tm / (d.iv * .25); rot = -e.dir * .22 * p; dx = -e.dir * 12 * p; }
      else if (e.st === 'special') { dx = (Math.random() - .5) * 7; sy = 1.06; }
      else if (b.t - (e.hitT ?? -9) < .18) { const p = 1 - (b.t - e.hitT) / .18; rot = e.dir * .28 * p; dx = e.dir * 26 * p; }
      else if (e.moving) { dy -= Math.abs(Math.sin(q)) * 9; rot = Math.sin(q) * .07; if (d.id === 'slime') { sx = 1 + Math.sin(q * 2) * .12; sy = 2 - sx; } }
      else { sy = 1 + Math.sin(T * 4 + e.ph) * .025; sx = 2 - sy; }
      const sp = e.flash > .05 ? sprite(this.key(e), e.stage, true) : sp0;
      if (e.st === 'special') { const p = 1 - e.tm / e.tm0; X.globalAlpha = .25 + .5 * p; X.fillStyle = d.sp.kind === 'freeze' ? '#a8ecff' : '#ffd35a'; X.beginPath(); X.ellipse(e.x + d.sp.range / 2 * p, y, d.sp.range / 2 * p + 40, 24, 0, 0, TAU); X.fill(); X.globalAlpha = 1; }
      X.save(); X.translate(e.x + dx, y + dy); X.rotate(rot); X.scale(this.key(e)[0] === (e.dir < 0 ? 'u' : 'h') || this.key(e)[0] === (e.dir < 0 ? 'l' : 'e') ? sx : -sx, sy);      // 借用對面陣營嘅圖要反轉
      if (d.id === 'ghost') X.globalAlpha = .85;
      if (sp) { const w = H * sp.width / sp.height; X.drawImage(sp, -w / 2, -H, w, H); }
      else { X.fillStyle = e.dir < 0 ? '#8d4fd0' : '#e8c25a'; X.beginPath(); X.ellipse(0, -H / 2, H * .35, H / 2, 0, 0, TAU); X.fill(); }
      X.restore();
      if (e.ice > 0) { X.fillStyle = 'rgba(170,235,255,.55)'; X.strokeStyle = '#e8fbff'; X.lineWidth = 3; X.beginPath(); X.moveTo(e.x - H * .4, y + 4); X.lineTo(e.x - H * .3, y + dy - H * .8); X.lineTo(e.x + 5, y + dy - H * 1.02); X.lineTo(e.x + H * .36, y + dy - H * .7); X.lineTo(e.x + H * .42, y + 4); X.closePath(); X.fill(); X.stroke(); }
      if (e.nap > 0) { X.font = `900 30px ${Lang.font}`; X.textAlign = 'center'; X.lineWidth = 6; X.strokeStyle = '#1d1226'; X.fillStyle = '#fff'; const zy = y + dy - H - 12 - (T * 26 + e.ph * 9) % 26; X.strokeText('Zz', e.x + 18, zy); X.fillText('Zz', e.x + 18, zy); }
      if (e.hp < e.max && !e.boss) {
        const w = 58, yy = y + dy - H - 14; X.fillStyle = '#1d1226'; X.fillRect(e.x - w / 2 - 2, yy - 2, w + 4, 10);
        X.fillStyle = e.dir < 0 ? '#9be35a' : '#ff5a5a'; X.fillRect(e.x - w / 2, yy, w * Math.max(0, e.hp / e.max), 6);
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
  Object.assign(g, { Art: { skin: '', load, sprite, paint, img, names }, View, Snd });
})(window);
