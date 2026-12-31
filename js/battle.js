// 戰鬥引擎：純邏輯，唔掂畫面。畫面同音效由 ev 事件陣列讀取。
(function (g) {
  const D = g.DATA, { W, LORD_X } = D;
  const FRONT = LORD_X - 70;           // 敵人最遠行到呢度
  const POP = 32, GATE = 150;      // GATE：敵人行到呢度先可以出手，唔准企喺場外射人（我哋最遠只去到 170）

  class Battle {
    constructor(floor, save, rng = Math.random, dream = false) {
      Object.assign(this, { floor, rng, t: 0, over: null, ev: [], units: [], foes: [], seq: 0, blood: 0, kills: 0 });
      const dr = dream && D.DREAMS[Math.floor(floor / D.PER)], at = D.at(floor, dream);
      this.dream = dr || null; this.rule = dr ? dr.rule : ''; this.at = at;      // at：難度同獎勵照第幾層計
      this.mul = D.foeMul(at); this.sharp = D.sharp(at);
      const L = D.lordStat(save.lord);
      if (this.rule === 'nap') L.hp *= .6;
      this.lord = { hp: L.hp, max: L.hp, atk: L.atk, cd: 1, hurt: 0, act: 0 };
      const f = D.furnace(save.furnace);
      Object.assign(this, { money: f.start, baseRate: f.rate, baseCap: f.cap, fLv: 1 });
      this.cards = D.deck(save).map(u => ({ u, lv: save.units[u.id], stat: D.unitStat(u, save.units[u.id]), cd: 0, cost: Math.round(u.cost * (this.rule === 'slime' ? .5 : 1)) }));
      this.skills = D.SKILLS.filter(s => s.floor <= save.cleared).map(s => ({ s, cd: s.cd * .35, st: D.skillStat(s.id, save.skills[s.id], save.lord) }));
      if (!dr && floor >= D.TOWER) this.skills.push({ s: D.HELP, cd: 18, st: {} });
      this.waves = (dr ? dr.waves[floor % D.PER] : D.FLOORS[floor].waves).map(w => w.split(/\s+/).flatMap(k => Array(+k.slice(1)).fill(k[0])));
      if (this.rule === 'leave') { const c = [...this.cards]; for (let i = 0; i < 3 && c.length > 4; i++) c.splice(this.rng() * c.length | 0, 1)[0].off = true; for (const x of this.cards) x.fast = .55; }
      if (this.rule === 'exam') for (const x of this.cards) { x.left = 7; x.stat = { hp: x.stat.hp * 1.6, atk: x.stat.atk * 1.6 }; }
      this.phase = 0; this.dropT = 5; this.hold = 0;
      this.hero = null;
      this.dealt = {}; this.by = null;      // 傷害統計：by 係而家邊個打緊，dealt 係每個兵種同魔王打咗幾多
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
      if (this.over || !c || c.off || c.left === 0 || this.hold > 0 || c.cd > 0 || this.money < c.cost || this.units.length >= POP) return false;
      this.money -= c.cost; c.cd = c.u.cd * (c.fast || 1); if (c.left) c.left--;
      if (this.rule === 'pair') this.hold = 1.3;
      for (let i = 0; i < (this.rule === 'pair' ? 2 : 1); i++) if (this.rule === 'slime' && c.u.id !== 'slime' && this.rng() < .35) this.blob(c);
      else for (let n = 0; n < (c.u.pack || 1); n++) { const e = this.make(c.u, -1, LORD_X - 60 + n * 24, c.stat.hp, c.stat.atk, D.stageOf(c.lv)); e.split = this.rule === 'slime' && c.u.id === 'slime'; this.units.push(e); }
      this.emit('deploy', { id: c.u.id }); return true;
    }
    // 史萊姆日：變咗做史萊姆，越貴越大嚿，打散會一開二
    blob(c) {
      const s = this.cards[0].u.id === 'slime' ? this.cards[0] : { u: D.UNITS[0], lv: c.lv, stat: D.unitStat(D.UNITS[0], c.lv) }, q = c.u.cost / s.u.cost;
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
      k.cd = k.s.cd; this.lord.act = .6; this.by = 'lord';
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
        const h = D.HEROES[Math.floor(this.floor / D.PER) % 7], e = this.make({ ...h, sp: null, revive: 0, rage: false, steady: true, kb: 0 }, -1, LORD_X - 60, h.hp * this.mul * .5, h.atk * this.mul * 1.1);
        this.units.push(e); this.emit('help', { x: e.x, e });
        this.later(D.HELP.dur, () => { const i = this.units.indexOf(e); if (i >= 0) { this.units.splice(i, 1); this.emit('bye', { x: e.x, e }); } });
      } else {
        this.emit('bolt', { xs: this.foes.map(f => f.x) });
        for (const f of [...this.foes]) { this.hurt(f, st.dmg, { sure: true }); this.interrupt(f); f.stun = f.boss ? st.stun * .6 : st.stun; }
      }
      return true;
    }

    // ---- 內部 ----
    later(t, fn) { const by = this.by; (this.timers ||= []).push({ t, fn: () => { this.by = by; fn(); this.by = null; } }); }
    make(def, dir, x, hp, atk, stage = 0) {
      if (dir > 0) atk *= this.sharp;
      if (this.rule === 'size' && !def.sp) {      // 忽大忽細
        const r = this.rng(), [a, b, c, d] = r < .22 ? [1.6, 2.4, 1.7, .8] : r < .6 ? [.6, .5, .7, 1.6] : [1, 1, 1, 1];
        def = { ...def, h: def.h * a, speed: def.speed * d }; hp *= b; atk *= c;
      }
      return { n: ++this.seq, def, dir, x, lane: this.rng(), hp, max: hp, atk, stage, mv: def.mv && dir < 0 ? def.mv.cd * (.35 + this.rng() * .4) : 0, st: 'walk', tm: 0, cd: 0, kbT: 0, kbV: 0, stun: 0, slow: 0, flash: 0, born: this.t, revived: false, sp: 5, boss: !!def.sp, ph: this.rng() * 6 };
    }
    spawnFoe(c) {
      if (c === 'H') {
        const ch = this.dream ? this.dream.ch : Math.floor(this.floor / D.PER), d = D.HEROES[ch], end = this.floor % D.PER === D.PER - 1;   // 每章最後一層勇者更強
        const m = this.mul * (end ? 1.2 : 1) * (this.rule === 'double' ? .62 : 1) * (this.at === 0 ? .5 : this.at < 3 ? .75 : 1);
        const h = this.make(d, 1, -30, d.hp * m, d.atk * this.mul * (this.at === 0 ? .6 : 1));
        h.elite = end; h.dream = !!this.dream;
        this.hero = h; this.foes.push(h);
        this.emit('hero', { e: h });
        for (const u of this.units) this.push(u, u.x < 700 ? 300 : 90, true);
      } else {
        let d = D.FOES[c];
        if (c === 'x' || this.rule === 'swap') {      // 扮成我哋嘅魔物
          const u = D.UNITS[this.rng() * 9 | 0], k = u.iv / d.iv; d = { ...u, img: 'u_' + u.id, gold: d.gold, revive: 0 };
          return void this.foes.push(this.make(d, 1, -30, D.FOES[c].hp * this.mul, D.FOES[c].atk * k * this.mul * (u.aoe ? .7 : 1), 1 + (this.rng() * 2 | 0)));
        }
        if (this.rule === 'slime' && this.rng() < .25) {      // 冒險者都會中招
          const e = this.make({ ...D.UNITS[0], img: 'u_slime', gold: d.gold, h: 70 + d.h * .2 }, 1, -30, d.hp * this.mul, d.atk * this.mul * .7, 1);
          e.split = true; this.foes.push(e); return this.emit('blob', { x: e.x, e });
        }
        this.foes.push(this.make(d, 1, -30, d.hp * this.mul, d.atk * this.mul));
      }
    }
    // 企位：近戰會行去對手前後位，自己人唔好疊埋（淨係影響 lane，唔影響 x）
    settle(e, target, dt) {
      let v = target && target.lane !== undefined ? (target.lane - e.lane) * (e.def.range < 170 ? 1.6 : .3) : 0;
      for (const o of e.dir < 0 ? this.units : this.foes) if (o !== e && Math.abs(o.x - e.x) < 62) { const d = e.lane - o.lane; if (Math.abs(d) < .3) v += (d || (e.n > o.n ? .01 : -.01)) > 0 ? (.3 - Math.abs(d)) * 5 : -(.3 - Math.abs(d)) * 5; }
      e.lane = Math.max(0, Math.min(1, e.lane + Math.max(-1.1, Math.min(1.1, v)) * dt));
    }
    // 魔物嘅招式
    move(e) {
      const m = e.def.mv, id = e.def.id, atk = e.atk * m.mul * (this.blood > 0 ? this.bloodAtk : 1), t = this.nearest(e, this.foes, 460) || this.foes[0];
      const at = t ? t.x : e.x - 90, near = (x, r) => this.foes.filter(f => Math.abs(f.x - x) <= r), ahead = r => this.foes.filter(f => { const d = this.dist(e, f); return d > -50 && d <= r; });
      const hit = (l, mul = 1, fn) => { for (const f of [...l]) { if (f.hp <= 0) continue; this.hurt(f, atk * mul, { sure: true, big: true }); if (fn && f.hp > 0) fn(f); } };
      e.hitT = this.t; this.emit('move', { e, id, x: at, r: m.r });
      switch (id) {
        case 'slime': this.later(.3, () => hit(near(at, m.r), 1, f => f.slow = Math.max(f.slow, 1.5))); break;
        case 'bat': for (let i = 0; i < 3; i++) this.later(.15 + i * .16, () => hit(ahead(m.r))); break;
        case 'skeleton': this.later(.2, () => hit(ahead(m.r))); this.later(.6, () => hit(ahead(m.r), .7)); break;
        case 'mage': this.later(.7, () => hit(near(at, m.r))); break;
        case 'golem': this.later(.2, () => hit(ahead(m.r), 1, f => { if (!f.boss) f.stun = Math.max(f.stun, 1.1); })); break;
        case 'ghost': this.later(.2, () => hit(ahead(m.r), 1, f => { this.push(f, 120); f.slow = Math.max(f.slow, 3); })); break;
        case 'orc': for (let i = 0; i < 4; i++) this.later(.12 + i * .17, () => hit(near(e.x, m.r))); break;
        case 'guard': for (const u of this.units) if (Math.abs(u.x - e.x) <= m.r) u.ward = 4; break;
        case 'dragon': for (let i = 0; i < 3; i++) this.later(.2 + i * .22, () => hit(this.foes.filter(f => { const d = this.dist(e, f); return d > -40 && d <= m.r * (i + 1) / 3; }), .8)); break;
        case 'vampire': if (t) e.x = Math.max(170, Math.min(e.x, t.x + 40)); this.later(.15, () => { const l = near(e.x, m.r * .7); hit(l); e.hp = Math.min(e.max, e.hp + Math.min(e.max * .35, atk * l.length * .5)); this.emit('heal', { e, x: e.x }); }); break;
        case 'mimic': this.later(.25, () => { if (t && t.hp > 0) hit([t]); this.money = Math.min(this.cap, this.money + 12); this.emit('coin', { x: at, e: t || e }); }); break;
        case 'hen': e.x = Math.max(170, e.x - 40); this.later(.15, () => hit(near(e.x - 40, m.r * .5), 1, f => this.push(f, 30))); break;
        case 'shroom': for (let i = 0; i < 4; i++) this.later(.3 + i * .6, () => hit(near(at, m.r * .7), 1, f => f.slow = Math.max(f.slow, 1.5))); break;
        case 'mummy': this.later(.25, () => hit(ahead(m.r).slice(0, 3), 1, f => { f.stun = Math.max(f.stun, f.boss ? .4 : 2); f.tied = f.stun; })); break;
        case 'duck': this.later(.3, () => hit(ahead(m.r), 1, f => this.push(f, f.boss ? 60 : 200, true))); break;
      }
    }
    interrupt(e) { if (e.st === 'special') { e.st = 'walk'; e.sp = 6; this.emit('break', { x: e.x, e }); } else if (e.st === 'wind') e.st = 'walk'; }
    push(e, dist, force) {
      if (e.hp <= 0 || (e.def.steady && !force)) return;
      if ((e.boss || this.late && e.dir > 0) && !force) return;
      if (this.rule === 'slip') dist *= 2.1;
      e.kbT = .35; e.kbV = -e.dir * dist / .35; if (e.st === 'wind') { e.st = 'walk'; }
    }
    hurt(e, dmg, o = {}) {
      if (e.hp <= 0) return 0;
      if (!o.sure && e.def.evade && this.rng() < e.def.evade) { this.emit('miss', { x: e.x, e }); return 0; }
      dmg *= 1 - (e.def.armor || 0); if (e.ward > 0) dmg *= .5;
      if (e.nap > 0) e.nap = e.stun = 0;      // 俾人打醒
      const before = e.hp; e.hp -= dmg; if (e.dir > 0 && this.by) this.dealt[this.by] = (this.dealt[this.by] || 0) + Math.min(before, dmg); e.flash = .12;
      this.emit('dmg', { x: e.x, e, v: Math.round(dmg), big: !!o.big });
      if (e.hp <= 0) return this.die(e), dmg;
      const n = e.def.kb || 0, seg = e.max / (n + 1);
      if (n && Math.floor(before / seg) !== Math.floor(e.hp / seg)) this.push(e, 60);
      else if (this.rule === 'slip' && !e.boss && e.kbT <= 0 && this.rng() < .25) this.push(e, 30);
      return dmg;
    }
    die(e) {
      if (e.def.revive && !e.revived) {
        e.revived = true; e.hp = e.max * e.def.revive; e.stun = 1.1; e.st = 'walk';
        this.emit(e.boss ? 'heroRevive' : 'revive', { x: e.x, e }); return;
      }
      const by = this.by; this.by = e.dir < 0 ? e.def.id : null;      // 死咗先爆嘅傷害計自己
      e.hp = 0;
      const list = e.dir < 0 ? this.units : this.foes, i = list.indexOf(e);
      if (i >= 0) list.splice(i, 1);
      if (e.split && list.length < POP + 6) for (const s of [-1, 1]) list.push(this.make({ ...e.def, h: e.def.h * .62, gold: 0 }, e.dir, Math.max(-30, Math.min(LORD_X - 40, e.x + s * 26)), e.max * .18, e.atk * .3, e.stage));
      if (e.def.burst) { this.emit('spore', { x: e.x, e }); for (const o of [...(e.dir < 0 ? this.foes : this.units)]) if (Math.abs(o.x - e.x) < 130) { this.hurt(o, e.atk * e.def.burst, { sure: true }); o.slow = Math.max(o.slow, 4); } }
      if (this.rule === 'law' && !e.boss) this.later(.15, () => { this.emit('spite', { x: e.x, e }); for (const o of [...(e.dir < 0 ? this.foes : this.units)]) if (Math.abs(o.x - e.x) < 85) this.hurt(o, e.max * (o.boss ? .12 : .3), { sure: true }); });
      if (e.def.flock) { let n = 0; for (const o of list) if (o.def.flock && !o.enraged) { o.enraged = true; n++; } if (n) this.emit('cluck', { x: e.x, e }); }
      if (e.dir > 0) { this.kills++; this.money = Math.min(this.cap, this.money + (e.def.gold || 0)); }
      this.by = by; this.emit('die', { x: e.x, e });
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
      const t = this.nearest(e, list, d.range + 25), T = .24;      // 遠程要飛 T 秒先到
      const atk = e.atk * (!foesSide && this.blood > 0 ? this.bloodAtk : 1) * (e.enraged ? 1.35 : 1);
      if (!t) {
        if (foesSide && e.x + d.range >= FRONT - 5) { if (d.shot) { this.emit('shot', { e, x: LORD_X, c: d.shot, t: T }); this.later(T, () => this.hitLord(atk)); } else { this.emit('slash', { e, x: LORD_X - 40 }); this.hitLord(atk); } }
        return;
      }
      if (d.shot) this.emit('shot', { e, x: t.x, c: d.shot, aoe: d.aoe, to: t, t: T }); else this.emit('slash', { e, x: t.x, to: t });
      if (d.shot) this.later(T, () => this.land(e, t, atk)); else this.land(e, t, atk);
    }
    land(e, t, atk) {
      const foesSide = e.dir > 0, list = foesSide ? this.units : this.foes, d = e.def;
      if (!d.aoe && t.hp <= 0) return;
      const hit = d.aoe ? list.filter(o => Math.abs(o.x - t.x) <= d.aoe) : [t];
      let sum = 0;
      for (const o of hit) {
        sum += this.hurt(o, atk * (o.boss && d.heroMul || 1), { big: d.atk > 150 });
        if (d.slow) o.slow = Math.max(o.slow, d.slow);
        if (d.wrap && this.rng() < d.wrap) o.stun = Math.max(o.stun, o.boss ? .5 : 1.3);
        if (d.bump) this.push(o, d.bump);
        if (d.bounty && o.hp <= 0) { this.money = Math.min(this.cap, this.money + d.bounty); this.emit('coin', { x: o.x, e: o }); }
      }
      if (d.steal) { this.money = Math.max(0, this.money - this.cap * d.steal); this.emit('steal', { x: e.x, e }); }
      if (d.seal) { const c = this.cards[this.rng() * this.cards.length | 0]; c.cd = Math.min(c.u.cd + d.seal, c.cd + d.seal); }
      if (d.leech && e.hp > 0) e.hp = Math.min(e.max, e.hp + sum * d.leech);
      if (e.boss && foesSide && d.aoe && t.x + d.aoe >= FRONT) this.hitLord(atk * .5);
    }
    special(e) {
      const s = e.def.sp; let sum = 0; this.emit('special', { e, kind: s.kind, range: s.range });
      for (const u of [...this.units]) {
        const d = this.dist(e, u); if (d < -60 || d > s.range) continue;
        sum += this.hurt(u, e.atk * s.mul, { sure: true, big: true });
        if (s.kind === 'freeze') { u.stun = Math.max(u.stun, 2.4); u.ice = 2.4; } else if (s.kind === 'time') u.stun = Math.max(u.stun, 2); else if (s.kind === 'exam' || s.kind === 'gavel') u.stun = Math.max(u.stun, 1.8); else if (s.kind === 'splash') this.push(u, 300, true); else if (s.kind === 'sleep') { if (u.hp > 0) u.nap = u.stun = 4; } else this.push(u, 120);
      }
      if (s.kind === 'drain') { e.hp = Math.min(e.max, e.hp + Math.min(sum * .35, e.max * .08)); this.emit('heal', { e, x: e.x }); }
      if (s.kind === 'queue') for (const c of this.cards) c.cd = Math.min(c.u.cd + 4, c.cd + 4);
      if (s.kind === 'tax') { this.money *= .5; this.emit('steal', { x: e.x, e }); }
      if (s.kind === 'exam') for (const o of this.foes) if (!o.boss) o.hp = Math.min(o.max, o.hp + o.max * .3);
      if (s.kind === 'order') for (const o of this.foes) o.enraged = true;
      if (s.kind === 'copy' && this.units.length) {      // 山寨隕石／咆哮
        const a = this.units[this.rng() * this.units.length | 0];
        if (this.rng() < .5) { this.emit('boom', { x: a.x, r: 170 }); for (const u of [...this.units]) if (Math.abs(u.x - a.x) < 170) this.hurt(u, e.atk * 2, { sure: true, big: true }); }
        else for (const u of this.units) this.push(u, 220, true);
      }
      if (s.kind === 'time') for (const k of this.skills) k.cd = Math.min(k.s.cd, k.cd + 3);      // 時間倒流：技能冷卻加三秒
      if (s.adds || s.kind === 'summon') for (const c of s.adds || ['n', 'l', 'n']) { const d = D.FOES[c]; this.foes.push(this.make(d, 1, Math.max(-30, e.x - 50 - 40 * this.rng()), d.hp * this.mul * .6, d.atk * this.mul)); }
      if (e.x + s.range >= LORD_X) this.hitLord(e.atk * s.mul * .5);
      e.sp = e.enraged ? 7 : 10;
    }
    act(e, dt) {
      this.by = e.dir < 0 ? e.def.id : null;
      const d = e.def, foe = e.dir > 0;
      e.flash = Math.max(0, e.flash - dt); e.ice = Math.max(0, (e.ice || 0) - dt);
      e.slow = Math.max(0, e.slow - dt); e.cd -= dt; e.ward = Math.max(0, (e.ward || 0) - dt); e.tied = Math.max(0, (e.tied || 0) - dt);
      if (e.kbT > 0) { e.kbT -= dt; e.x = Math.max(-30, Math.min(LORD_X - 40, e.x + e.kbV * dt)); return; }
      e.nap = Math.max(0, (e.nap || 0) - dt);
      if (e.stun > 0) { e.stun -= dt; return; }
      if (d.regen || this.rule === 'steam') e.hp = Math.min(e.max, e.hp + e.max * (e.boss ? .002 : (d.regen || 0) + (this.rule === 'steam' ? .025 : 0)) * dt);
      const haste = (this.rule === 'clock' ? (this.phase % 2 ^ foe ? .65 : 1.6) : this.rule === 'slip' ? 1.2 : 1) * (!foe && this.blood > 0 ? 1.35 : 1) * (e.enraged ? 1.3 : 1) * (e.slow > 0 ? .55 : 1);
      if (e.boss) {
        if (d.rage && !e.enraged && e.hp < e.max * .35) { e.enraged = true; this.emit('rage', { e, x: e.x }); }
        if (e.st === 'special') { e.tm -= dt; if (e.tm <= 0) { e.st = 'walk'; e.cd = .8; this.special(e); } return; }
        e.sp -= dt;
        if (e.x >= GATE && e.sp <= 0 && e.st === 'walk' && this.nearest(e, this.units, d.sp.range * .7)) { e.st = 'special'; e.tm = 1.3; e.tm0 = 1.3; this.emit('charge', { e, x: e.x }); return; }
      }
      if (e.st === 'cast') { e.tm -= dt; if (e.tm <= 0) { e.st = 'walk'; e.cd = .5; e.mv = d.mv.cd; this.move(e); } return; }
      if (e.st === 'wind') { e.tm -= dt * haste; if (e.tm <= 0) { e.st = 'walk'; e.cd = d.iv * .75 / haste; e.hitT = this.t; this.strike(e); } return; }
      if (d.heal && e.cd <= 0) {
        let w = null; for (const o of this.foes) if (o !== e && !o.boss && o.hp < o.max * .95 && Math.abs(o.x - e.x) < 260 && (!w || o.hp / o.max < w.hp / w.max)) w = o;
        if (w) { w.hp = Math.min(w.max, w.hp + d.heal * this.mul); e.cd = d.iv; e.hitT = this.t; this.emit('heal', { e: w, x: w.x }); return; }
      }
      const reach = this.rule === 'steam' && d.range >= 140 ? d.range * .45 : d.range;
      const target = foe && e.x < GATE ? null : this.nearest(e, foe ? this.units : this.foes, reach) || (foe && e.x + d.range >= FRONT);
      this.settle(e, target, dt);
      if (target && d.mv && !foe && (e.mv -= dt * haste) <= 0 && e.cd <= 0) { e.st = 'cast'; e.tm = .45; e.moving = false; return this.emit('cast', { e, x: e.x }); }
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
      for (const s of this.skills) s.cd = Math.max(0, s.cd - dt * (this.rule === 'nap' ? 2.2 : 1));
      this.hold = Math.max(0, this.hold - dt);
      // 加時：第二部同發夢打過三分二十秒，冒險者趕住收工，攻擊越嚟越高，打唔退，唔好膠著
      if (this.at >= D.TOWER && this.t > 200) {
        if (!this.late) { this.late = true; this.emit('late'); }
        const k = 1 + .035 * dt; this.sharp *= k; for (const f of this.foes) f.atk *= k;
      }
      if (this.rule === 'clock' && (this.t / 9 | 0) !== this.phase) { this.phase = this.t / 9 | 0; this.emit('tick', { ours: this.phase % 2 === 0 }); }
      if (this.rule === 'feast' && (this.dropT -= dt) <= 0) {      // 燒雞雨：近邊個就邊個食
        this.dropT = 6; const x = 250 + this.rng() * 1000; this.emit('drop', { x });
        this.later(.7, () => {
          const near = [...this.units, ...this.foes].filter(e => Math.abs(e.x - x) < 170); if (!near.length) return;
          const a = near.reduce((p, q) => Math.abs(p.x - x) <= Math.abs(q.x - x) ? p : q);
          for (const e of near) if (e.dir === a.dir) { e.hp = Math.min(e.max, e.hp + e.max * (e.boss ? .06 : .5)); this.emit('heal', { e, x: e.x }); }
        });
      }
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
          if (this.wave === this.waves.length || this.rule === 'double' && this.wave === this.waves.length - 2) this.queue.splice(1, 0, 'H');
          if (this.rule === 'sale') { for (const c of this.cards) c.cost = Math.max(5, Math.round(c.u.cost * (.25 + this.rng() * 1.25) / 5) * 5); this.emit('sale'); }
          this.gap = 0; this.emit('wave', { n: this.wave });
        }
      } else if (!this.foes.length) { this.over = 'win'; this.emit('win'); return; }
      // 魔王普攻
      const L = this.lord; L.hurt = Math.max(0, L.hurt - dt); L.act = Math.max(0, L.act - dt); L.cd -= dt;
      if (L.cd <= 0 && this.rule !== 'nap') {
        let t = null; for (const f of this.foes) if (f.x > LORD_X - 480 && (!t || f.x > t.x)) t = f;
        if (t) { this.by = 'lord'; L.cd = 1.5; L.act = .35; this.emit('shot', { lord: true, x: t.x, c: '#ff4fa8' }); for (const f of this.foes.filter(f => Math.abs(f.x - t.x) < 60)) this.hurt(f, L.atk); }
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
