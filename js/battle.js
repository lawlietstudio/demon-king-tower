// 戰鬥引擎：純邏輯，唔掂畫面。畫面同音效由 ev 事件陣列讀取。
(function (g) {
  const D = g.DATA, { W, LORD_X } = D;
  const FRONT = LORD_X - 70;           // 敵人最遠行到呢度
  const POP = 32;

  class Battle {
    constructor(floor, save, rng = Math.random, dream = false) {
      Object.assign(this, { floor, rng, t: 0, over: null, ev: [], units: [], foes: [], seq: 0, blood: 0, kills: 0 });
      const dr = dream && D.DREAMS[Math.floor(floor / D.PER)], at = dr ? dr.lv + floor % D.PER : floor;
      this.dream = dr || null; this.rule = dr ? dr.rule : ''; this.at = at;      // at：難度同獎勵照第幾層計
      this.mul = D.foeMul(at);
      const L = D.lordStat(save.lord);
      this.lord = { hp: L.hp, max: L.hp, atk: L.atk, cd: 1, hurt: 0, act: 0 };
      const f = D.furnace(save.furnace);
      Object.assign(this, { money: f.start, baseRate: f.rate, baseCap: f.cap, fLv: 1 });
      this.cards = D.UNITS.filter(u => u.floor <= save.cleared).map(u => ({ u, lv: save.units[u.id], stat: D.unitStat(u, save.units[u.id]), cd: 0, cost: Math.round(u.cost * (this.rule === 'slime' ? .5 : 1)) }));
      this.skills = D.SKILLS.filter(s => s.floor <= save.cleared).map(s => ({ s, cd: s.cd * .35, st: D.skillStat(s.id, save.skills[s.id], save.lord) }));
      if (!dr && floor >= D.TOWER) this.skills.push({ s: D.HELP, cd: 18, st: {} });
      this.waves = (dr ? dr.waves[floor % D.PER] : D.FLOORS[floor].waves).map(w => w.split(/\s+/).flatMap(k => Array(+k.slice(1)).fill(k[0])));
      this.hero = null;
      this.wave = 0; this.queue = []; this.gap = 0; this.waveT = 4;   // waveT：下一波倒數
      this.warned = false;
    }
    get rate() { return this.baseRate * (1 + .32 * (this.fLv - 1)); }
    get cap() { return this.baseCap * (1 + .55 * (this.fLv - 1)); }
    get wavesLeft() { return this.waves.length - this.wave; }
    emit(k, o) { this.ev.push(Object.assign({ k }, o)); }

    // ---- 玩家操作 ----
    deploy(i) {
      const c = this.cards[i];
      if (this.over || !c || c.cd > 0 || this.money < c.cost || this.units.length >= POP) return false;
      this.money -= c.cost; c.cd = c.u.cd;
      if (this.rule === 'slime' && c.u.id !== 'slime' && this.rng() < .35) this.blob(c);
      else { const e = this.make(c.u, -1, LORD_X - 60, c.stat.hp, c.stat.atk, D.stageOf(c.lv)); e.split = this.rule === 'slime' && c.u.id === 'slime'; this.units.push(e); }
      this.emit('deploy', { id: c.u.id }); return true;
    }
    // 史萊姆日：變咗做史萊姆，越貴越大嚿，打散會一開二
    blob(c) {
      const s = this.cards[0], q = c.u.cost / s.u.cost;
      const e = this.make({ ...s.u, h: 78 + Math.min(120, c.u.cost * .13), aoe: 40 + Math.min(60, q * 3), kb: 1 }, -1, LORD_X - 60, s.stat.hp * q * .8, s.stat.atk * q * .45, D.stageOf(s.lv));
      e.split = true; this.units.push(e); this.emit('blob', { x: e.x, e });
    }
    callWave() {
      if (this.over || !this.canCall()) return false;
      this.money = Math.min(this.cap, this.money + 25 + Math.max(0, this.waveT) * 2);
      this.waveT = 0; this.emit('call'); return true;
    }
    canCall() { return this.wavesLeft > 0 && !this.queue.length && this.waveT > .1 && this.t > .5; }
    cast(i) {
      const k = this.skills[i];
      if (this.over || !k || k.cd > 0) return false;
      const { st } = k, id = k.s.id;
      if (id !== 'blood' && !this.foes.length) return false;
      if (id === 'blood' && !this.units.length) return false;
      k.cd = k.s.cd; this.lord.act = .6;
      if (id === 'meteor') {
        let best = this.foes[0], score = -1;
        for (const a of this.foes) {
          let s = 0; for (const b of this.foes) if (Math.abs(a.x - b.x) < st.r) s += b.boss ? 3 : 1;
          if (s > score) { score = s; best = a; }
        }
        this.emit('meteor', { x: best.x, r: st.r });
        this.later(.45, () => { for (const f of [...this.foes]) if (Math.abs(f.x - best.x) < st.r) { this.hurt(f, st.dmg, { sure: true }); this.push(f, 70); } this.emit('boom', { x: best.x, r: st.r }); });
      } else if (id === 'roar') {
        this.emit('roar');
        for (const f of [...this.foes]) { this.hurt(f, st.dmg, { sure: true }); this.interrupt(f); this.push(f, f.boss ? st.push * .5 : st.push, true); f.slow = st.slow; }
      } else if (id === 'blood') {
        this.blood = st.dur; this.bloodAtk = st.atk; this.emit('blood');
        for (const u of this.units) { u.hp = Math.min(u.max, u.hp + u.max * st.heal); }
      } else if (id === 'help') {
        const h = D.HEROES[0], e = this.make({ ...h, sp: null, rage: false, steady: true, kb: 0 }, -1, LORD_X - 60, h.hp * this.mul * .5, h.atk * this.mul * 1.1);
        this.units.push(e); this.emit('help', { x: e.x, e });
        this.later(D.HELP.dur, () => { const i = this.units.indexOf(e); if (i >= 0) { this.units.splice(i, 1); this.emit('bye', { x: e.x, e }); } });
      } else {
        this.emit('bolt', { xs: this.foes.map(f => f.x) });
        for (const f of [...this.foes]) { this.hurt(f, st.dmg, { sure: true }); this.interrupt(f); f.stun = f.boss ? st.stun * .6 : st.stun; }
      }
      return true;
    }

    // ---- 內部 ----
    later(t, fn) { (this.timers ||= []).push({ t, fn }); }
    make(def, dir, x, hp, atk, stage = 0) {
      return { n: ++this.seq, def, dir, x, lane: this.rng(), hp, max: hp, atk, stage, st: 'walk', tm: 0, cd: 0, kbT: 0, kbV: 0, stun: 0, slow: 0, flash: 0, born: this.t, revived: false, sp: 5, boss: !!def.sp, ph: this.rng() * 6 };
    }
    spawnFoe(c) {
      if (c === 'H') {
        const ch = this.dream ? this.dream.ch : Math.floor(this.floor / D.PER), d = D.HEROES[ch], end = this.floor % D.PER === D.PER - 1;   // 每章最後一層勇者更強
        const m = this.mul * (end ? 1.2 : 1) * (this.at === 0 ? .5 : this.at < 3 ? .75 : 1);
        const h = this.make(d, 1, -30, d.hp * m, d.atk * this.mul * (this.at === 0 ? .6 : 1));
        h.elite = end; h.dream = !!this.dream;
        this.hero = h; this.foes.push(h);
        this.emit('hero', { e: h });
        for (const u of this.units) this.push(u, u.x < 700 ? 300 : 90, true);
      } else {
        const d = D.FOES[c];
        if (this.rule === 'slime' && this.rng() < .25) {      // 冒險者都會中招
          const e = this.make({ ...D.UNITS[0], img: 'u_slime', gold: d.gold, h: 70 + d.h * .2 }, 1, -30, d.hp * this.mul, d.atk * this.mul * .7, 1);
          e.split = true; this.foes.push(e); return this.emit('blob', { x: e.x, e });
        }
        this.foes.push(this.make(d, 1, -30, d.hp * this.mul, d.atk * this.mul));
      }
    }
    interrupt(e) { if (e.st === 'special') { e.st = 'walk'; e.sp = 6; this.emit('break', { x: e.x, e }); } else if (e.st === 'wind') e.st = 'walk'; }
    push(e, dist, force) {
      if (e.hp <= 0 || (e.def.steady && !force)) return;
      if (e.boss && !force) return;
      e.kbT = .35; e.kbV = -e.dir * dist / .35; if (e.st === 'wind') { e.st = 'walk'; }
    }
    hurt(e, dmg, o = {}) {
      if (e.hp <= 0) return 0;
      if (!o.sure && e.def.evade && this.rng() < e.def.evade) { this.emit('miss', { x: e.x, e }); return 0; }
      dmg *= 1 - (e.def.armor || 0);
      if (e.nap > 0) e.nap = e.stun = 0;      // 俾人打醒
      const before = e.hp; e.hp -= dmg; e.flash = .12;
      this.emit('dmg', { x: e.x, e, v: Math.round(dmg), big: !!o.big });
      if (e.hp <= 0) return this.die(e), dmg;
      const n = e.def.kb || 0, seg = e.max / (n + 1);
      if (n && Math.floor(before / seg) !== Math.floor(e.hp / seg)) this.push(e, 60);
      return dmg;
    }
    die(e) {
      if (e.def.revive && !e.revived) {
        e.revived = true; e.hp = e.max * e.def.revive; e.stun = 1.1; e.st = 'walk';
        this.emit(e.boss ? 'heroRevive' : 'revive', { x: e.x, e }); return;
      }
      e.hp = 0;
      const list = e.dir < 0 ? this.units : this.foes, i = list.indexOf(e);
      if (i >= 0) list.splice(i, 1);
      if (e.split && list.length < POP + 6) for (const s of [-1, 1]) list.push(this.make({ ...e.def, h: e.def.h * .62, gold: 0 }, e.dir, Math.max(-30, Math.min(LORD_X - 40, e.x + s * 26)), e.max * .18, e.atk * .3, e.stage));
      if (e.def.flock) { let n = 0; for (const o of list) if (o.def.flock && !o.enraged) { o.enraged = true; n++; } if (n) this.emit('cluck', { x: e.x, e }); }
      if (e.dir > 0) { this.kills++; this.money = Math.min(this.cap, this.money + (e.def.gold || 0)); }
      this.emit('die', { x: e.x, e });
    }
    hitLord(d) {
      if (this.over) return;
      this.lord.hp -= d; this.lord.hurt = .25; this.emit('lordHit', { v: Math.round(d) });
      if (this.lord.hp <= 0) { this.lord.hp = 0; this.over = 'lose'; this.emit('lose'); }
    }
    dist(a, b) { return (b.x - a.x) * a.dir; }
    nearest(e, list, range) {
      let best = null, bd = range;
      for (const o of list) { const d = this.dist(e, o); if (d > -30 && d <= bd) { bd = d; best = o; } }
      return best;
    }
    strike(e) {
      const foesSide = e.dir > 0, list = foesSide ? this.units : this.foes, d = e.def;
      const t = this.nearest(e, list, d.range + 25);
      const atk = e.atk * (!foesSide && this.blood > 0 ? this.bloodAtk : 1) * (e.enraged ? 1.35 : 1);
      if (!t) {
        if (foesSide && e.x + d.range >= FRONT - 5) { if (d.shot) this.emit('shot', { e, x: LORD_X, c: d.shot }); this.hitLord(atk); }
        return;
      }
      if (d.shot) this.emit('shot', { e, x: t.x, c: d.shot, aoe: d.aoe }); else this.emit('slash', { e, x: t.x });
      const hit = d.aoe ? list.filter(o => Math.abs(o.x - t.x) <= d.aoe) : [t];
      let sum = 0;
      for (const o of hit) {
        sum += this.hurt(o, atk * (o.boss && d.heroMul || 1), { big: d.atk > 150 });
        if (d.slow) o.slow = Math.max(o.slow, d.slow);
      }
      if (d.leech && e.hp > 0) e.hp = Math.min(e.max, e.hp + sum * d.leech);
      if (e.boss && foesSide && d.aoe && t.x + d.aoe >= FRONT) this.hitLord(atk * .5);
    }
    special(e) {
      const s = e.def.sp; let sum = 0; this.emit('special', { e, kind: s.kind, range: s.range });
      for (const u of [...this.units]) {
        const d = this.dist(e, u); if (d < -60 || d > s.range) continue;
        sum += this.hurt(u, e.atk * s.mul, { sure: true, big: true });
        if (s.kind === 'freeze') { u.stun = Math.max(u.stun, 2.4); u.ice = 2.4; } else if (s.kind === 'time') u.stun = Math.max(u.stun, 2); else if (s.kind === 'sleep') { if (u.hp > 0) u.nap = u.stun = 4; } else this.push(u, 120);
      }
      if (s.kind === 'drain') { e.hp = Math.min(e.max, e.hp + Math.min(sum * .35, e.max * .08)); this.emit('heal', { e, x: e.x }); }
      if (s.kind === 'time') for (const k of this.skills) k.cd = Math.min(k.s.cd, k.cd + 3);      // 時間倒流：技能冷卻加三秒
      if (s.adds || s.kind === 'summon') for (const c of s.adds || ['n', 'l', 'n']) { const d = D.FOES[c]; this.foes.push(this.make(d, 1, Math.max(-30, e.x - 50 - 40 * this.rng()), d.hp * this.mul * .6, d.atk * this.mul)); }
      if (e.x + s.range >= LORD_X) this.hitLord(e.atk * s.mul * .5);
      e.sp = e.enraged ? 7 : 10;
    }
    act(e, dt) {
      const d = e.def, foe = e.dir > 0;
      e.flash = Math.max(0, e.flash - dt); e.ice = Math.max(0, (e.ice || 0) - dt);
      e.slow = Math.max(0, e.slow - dt); e.cd -= dt;
      if (e.kbT > 0) { e.kbT -= dt; e.x = Math.max(-30, Math.min(LORD_X - 40, e.x + e.kbV * dt)); return; }
      e.nap = Math.max(0, (e.nap || 0) - dt);
      if (e.stun > 0) { e.stun -= dt; return; }
      const haste = (!foe && this.blood > 0 ? 1.35 : 1) * (e.enraged ? 1.3 : 1) * (e.slow > 0 ? .55 : 1);
      if (e.boss) {
        if (d.rage && !e.enraged && e.hp < e.max * .35) { e.enraged = true; this.emit('rage', { e, x: e.x }); }
        if (e.st === 'special') { e.tm -= dt; if (e.tm <= 0) { e.st = 'walk'; e.cd = .8; this.special(e); } return; }
        e.sp -= dt;
        if (e.sp <= 0 && e.st === 'walk' && this.nearest(e, this.units, d.sp.range * .7)) { e.st = 'special'; e.tm = 1.3; e.tm0 = 1.3; this.emit('charge', { e, x: e.x }); return; }
      }
      if (e.st === 'wind') { e.tm -= dt * haste; if (e.tm <= 0) { e.st = 'walk'; e.cd = d.iv * .75 / haste; e.hitT = this.t; this.strike(e); } return; }
      if (d.heal && e.cd <= 0) {
        let w = null; for (const o of this.foes) if (o !== e && !o.boss && o.hp < o.max * .95 && Math.abs(o.x - e.x) < 260 && (!w || o.hp / o.max < w.hp / w.max)) w = o;
        if (w) { w.hp = Math.min(w.max, w.hp + d.heal * this.mul); e.cd = d.iv; e.hitT = this.t; this.emit('heal', { e: w, x: w.x }); return; }
      }
      const target = this.nearest(e, foe ? this.units : this.foes, d.range) || (foe && e.x + d.range >= FRONT);
      if (target) { if (e.cd <= 0) { e.st = 'wind'; e.tm = d.iv * .25; } e.moving = false; return; }
      e.moving = true;
      e.x += e.dir * d.speed * haste * dt;
      e.x = foe ? Math.min(FRONT, e.x) : Math.max(170, e.x);
    }
    step(dt) {
      if (this.over) { this.t += dt; return; }
      this.t += dt;
      this.fLv = Math.min(5, 1 + this.t / 25);      // 魔力爐自己燒旺：100 秒到頂，唔使玩家升
      this.money = Math.min(this.cap, this.money + this.rate * dt);
      this.blood = Math.max(0, this.blood - dt);
      for (const c of this.cards) c.cd = Math.max(0, c.cd - dt);
      for (const s of this.skills) s.cd = Math.max(0, s.cd - dt);
      if (this.timers) { const due = []; this.timers = this.timers.filter(x => (x.t -= dt) > 0 || (due.push(x), false)); for (const x of due) x.fn(); }
      // 波次
      if (this.queue.length) {
        this.gap -= dt;
        if (this.gap <= 0) { this.spawnFoe(this.queue.shift()); this.gap = .85; if (!this.queue.length) this.waveT = 32; }
      } else if (this.wavesLeft > 0) {
        this.waveT -= dt;
        if (!this.foes.length && this.waveT > 3) this.waveT = 3;
        if (this.wavesLeft === 1 && !this.warned && this.waveT <= 3) { this.warned = true; this.emit('warn'); }
        if (this.waveT <= 0) {
          this.queue = [...this.waves[this.wave++]];
          if (this.wave === this.waves.length) this.queue.splice(1, 0, 'H');
          this.gap = 0; this.emit('wave', { n: this.wave });
        }
      } else if (!this.foes.length) { this.over = 'win'; this.emit('win'); return; }
      // 魔王普攻
      const L = this.lord; L.hurt = Math.max(0, L.hurt - dt); L.act = Math.max(0, L.act - dt); L.cd -= dt;
      if (L.cd <= 0) {
        let t = null; for (const f of this.foes) if (f.x > LORD_X - 480 && (!t || f.x > t.x)) t = f;
        if (t) { L.cd = 1.5; L.act = .35; this.emit('shot', { lord: true, x: t.x, c: '#ff4fa8' }); for (const f of this.foes.filter(f => Math.abs(f.x - t.x) < 60)) this.hurt(f, L.atk); }
      }
      for (const e of [...this.units]) if (e.hp > 0) this.act(e, dt);
      for (const e of [...this.foes]) if (e.hp > 0) this.act(e, dt);
    }
    result() {
      const base = D.reward(this.at), r = this.lord.hp / this.lord.max;
      if (this.over === 'win') return { win: true, base, stars: r >= .9 ? 3 : r >= .5 ? 2 : 1 };
      return { win: false, base: Math.round(base * (.15 + .5 * Math.max(0, this.wave - 1) / this.waves.length)), stars: 0 };
    }
  }
  g.Battle = Battle;
})(typeof window !== 'undefined' ? window : globalThis);
