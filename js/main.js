// 介面、存檔、遊戲主迴圈
{
  const D = DATA, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const KEY = 'demon-king-tower-v1', SOUL = '<img class="ic" src="assets/i_soul.webp" alt="">', ic = k => `<img class="ic" src="assets/i_${k}.webp" alt="">`;
  const num = Lang.num, heroName = (h, elite) => elite ? t('elite', h.name) : h.name;
  const stars = n => `<span class="stars" aria-label="${t('stars', n)}">${[1, 2, 3].map(i => i <= n ? '★' : '<s>★</s>').join('')}</span>`;
  const spr = (k, st = 0, size = 220, cls = '') => `<canvas data-sp="${k}" data-st="${st}" data-size="${size}" class="${cls}"></canvas>`;

  // ---- 存檔 ----
  let save = D.newSave();
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (o && o.v === 1) save = { ...save, ...o, units: { ...save.units, ...o.units }, skills: { ...save.skills, ...o.skills } };
  } catch { }
  save.lang ||= Lang.detect(navigator.languages);
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

  let sel = Math.min(save.cleared, 23), b = null, paused = false, view = null, acc = 0, last = 0, endT = 0, bannerT = 0, cutT = 0, ready = false;

  // ---- 切換畫面 ----
  function go(id) {
    for (const s of ['title', 'tower', 'hall', 'battle']) $('#' + s).hidden = s !== id;
    $('#nav').hidden = id === 'title' || id === 'battle';
    $$('#nav [data-go]').forEach(x => x.classList.toggle('on', x.dataset.go === id));
    $('#souls').textContent = num(save.souls);
    if (id === 'tower') tower(true); if (id === 'hall') hall();
    Snd.music(id === 'battle');
  }
  // body 會碌，foot 啲掣永遠見到
  function modal(body, foot = '') { const m = $('#modal'); m.hidden = !body; if (body) { m.firstElementChild.innerHTML = `<div class="mb">${body}</div><div class="btns">${foot}</div>`; Art.paint(m); m.querySelector('.btns button')?.focus({ preventScroll: true }); } }

  // ---- 魔塔選關 ----
  function tower(scroll) {
    let h = '';
    for (let i = 23; i >= 0; i--) {
      if (i % 6 === 5) h += `<h3>${D.CHAPTERS[i / 6 | 0].name}</h3>`;
      const open = i <= save.cleared, done = i < save.cleared;
      h += `<button class="floor ${done ? 'done' : open ? 'open' : ''} ${i === sel ? 'on' : ''}" data-f="${i}" style="--bg:url(../assets/${D.CHAPTERS[i / 6 | 0].bg}.webp);--y:${20 + i % 6 * 12}%" ${open ? '' : 'disabled'}><em>${i + 1}F</em><span>${open ? D.FLOORS[i].name : t('notTaken')}</span>${done ? stars(save.stars[i] || 1) : ''}</button>`;
    }
    const top = $('#floors').scrollTop;
    $('#floors').innerHTML = h; $('#floors').scrollTop = top;
    if (scroll) { const on = $('.floor.on'), p = $('#floors'); p.scrollTop += on.getBoundingClientRect().top - p.getBoundingClientRect().top - p.clientHeight / 2; }
    const f = D.FLOORS[sel], ch = sel / 6 | 0, hero = D.HEROES[ch], kinds = [...new Set(f.waves.join(' ').match(/[a-z]/g))].slice(0, 7), done = sel < save.cleared;
    $('#info').innerHTML = `<h2>${sel + 1}F ${f.name}</h2>
      <div class="scene" style="background-image:url(assets/${D.CHAPTERS[ch].bg}.webp)">${kinds.map((k, i) => spr('e_' + D.FOES[k].id, 0, 160).replace('<canvas', `<canvas style="left:${1 + i * (46 / kinds.length)}%"`)).join('')}${spr(hero.img, 0, 420, 'hero')}</div>
      <p>${t('info', f.waves.length, heroName(hero, sel % 6 === 5))}</p>
      <p class="sub">${SOUL} ${t('reward', num(D.reward(sel) * (done ? 1 : 3)), !done)}</p>
      <div class="say">${spr('lord', 0, 220)}<p>${f.line}</p></div>
      <button class="big" id="fight">${t('fight')}</button>`;
    Art.paint($('#tower'));
  }

  // ---- 強化 ----
  function upBtn(key, base, lv, unit) {
    if (lv >= D.MAX_LV) return `<button disabled>${t('max')}</button>`;
    const c = D.upCost(base, lv), evo = unit && D.stageOf(lv + 1) > D.stageOf(lv);
    return `<button class="${evo ? 'evo' : 'up'}" data-up="${key}" ${save.souls < c ? 'disabled' : ''}>${t(evo ? 'evolve' : 'upgrade')} ${SOUL} ${num(c)}</button>`;
  }
  function hall() {
    const L = D.lordStat(save.lord), f = D.furnace(save.furnace), top = $('#hall').scrollTop;
    const units = D.UNITS.map(u => {
      const lv = save.units[u.id], st = D.stageOf(lv), s = D.unitStat(u, lv);
      if (u.floor > save.cleared) return `<div class="card lock">${spr('u_' + u.id)}<h3>？？？</h3><p>${t('locked', u.floor)}</p></div>`;
      return `<div class="card">${spr('u_' + u.id, st)}<h3>${u.names[st]}<small>Lv ${lv}</small></h3><p>${u.trait}</p>
        <dl><div><dt>${t('hp')}</dt><dd>${num(s.hp)}</dd></div><div><dt>${t('atk')}</dt><dd>${num(s.atk)}</dd></div><div><dt>${t('mana')}</dt><dd>${u.cost}</dd></div></dl>${upBtn('u:' + u.id, u.up, lv, true)}</div>`;
    }).join('');
    const skills = D.SKILLS.map(k => {
      const lv = save.skills[k.id], i = `<img src="assets/s_${k.id}.webp" alt="">`, s = D.skillStat(k.id, lv, save.lord);
      if (k.floor > save.cleared) return `<div class="card lock">${i}<h3>？？？</h3><p>${t('locked', k.floor)}</p></div>`;
      const v = { meteor: [t('dmg'), num(s.dmg || 0)], bolt: [t('dmg'), num(s.dmg || 0)], roar: [t('slow'), t('sec', (s.slow || 0).toFixed(1))], blood: [t('dur'), t('sec', (s.dur || 0).toFixed(1))] }[k.id];
      return `<div class="card">${i}<h3>${k.name}<small>Lv ${lv}</small></h3><p>${k.desc}</p><dl><div><dt>${v[0]}</dt><dd>${v[1]}</dd></div><div><dt>${t('cd')}</dt><dd>${t('sec', k.cd)}</dd></div></dl>${upBtn('s:' + k.id, k.up, lv)}</div>`;
    }).join('');
    $('#hall').innerHTML = `<div class="lord">${spr('lord', 0, 512)}<div><h2>${t('lord')} <small>Lv ${save.lord}</small></h2><p>${t('lordDesc')}</p>
      <div class="two"><div><b>${t('lordBody')}</b><p>${t('lordStats', num(L.hp), num(L.atk))}</p>${upBtn('lord', 45, save.lord)}</div>
      <div><b>${t('furnace')} Lv ${save.furnace}</b><p>${t('furnaceStats', f.start, f.rate.toFixed(1), f.cap)}</p>${upBtn('furnace', 50, save.furnace)}</div></div></div></div>
      <h2>${t('army')}</h2><div class="grid">${units}</div><h2>${t('skills')}</h2><div class="grid">${skills}</div>`;
    Art.paint($('#hall')); $('#hall').scrollTop = top; $('#souls').textContent = num(save.souls);
  }
  function upgrade(key) {
    const [k, id] = key.split(':'), u = k === 'u' && D.UNITS.find(x => x.id === id), base = u ? u.up : k === 's' ? D.SKILLS.find(x => x.id === id).up : k === 'lord' ? 45 : 50;
    const box = u ? save.units : k === 's' ? save.skills : save, f = id || k, c = D.upCost(base, box[f]);
    if (box[f] >= D.MAX_LV || save.souls < c) return;
    save.souls -= c; box[f]++; store();
    const st = D.stageOf(box[f]), evo = u && st > D.stageOf(box[f] - 1);
    Snd.play(evo ? 'evo' : 'up'); hall(); $(`[data-up="${key}"]`)?.focus({ preventScroll: true });
    if (evo) modal(`<h2>${t('evoTitle')}</h2><div class="evo">${spr('u_' + id, st - 1, 200)}${spr('u_' + id, st, 360)}</div><p>${t('evoMsg', u.names[st - 1], u.names[st])}</p>`, `<button class="hot" data-close>${t('nice')}</button>`);
  }

  // ---- 戰鬥 ----
  let ui = {};
  function fight(floor) {
    sel = floor; b = new Battle(floor, save); paused = false; acc = 0; endT = 0; window.__b = b;
    go('battle'); view ||= new View($('#cv')); view.fit(); view.reset(); modal('');
    $('#cards').innerHTML = b.cards.map((c, i) => `<button data-i="${i}" title="${c.u.trait}${t('key', (i + 1) % 10)}">${spr('u_' + c.u.id, D.stageOf(c.lv), 130)}<span>${c.u.names[D.stageOf(c.lv)]}</span><b>${c.u.cost}</b><i></i></button>`).join('')
      + D.UNITS.slice(b.cards.length).map(u => `<div class="none">${t('lockedShort', u.floor)}</div>`).join('');
    $('#skills').innerHTML = b.skills.map((k, i) => `<button data-i="${i}" aria-label="${k.s.name}" title="${k.s.name}: ${k.s.desc}${t('key', 'QWER'[i])}"><img src="assets/s_${k.s.id}.webp" alt="" draggable="false"><i></i></button>`).join('');
    Art.paint($('#cards'));
    ui = { cards: $$('#cards button').map(e => [e, e.querySelector('i')]), skills: $$('#skills button').map(e => [e, e.querySelector('i')]), prev: {} };
    $('#hbar').hidden = $('#cut').hidden = true;
    speed(); banner(`${floor + 1}F ${D.FLOORS[floor].name}`, floor === 0 ? t('hint1') : floor === 1 ? t('hint2') : D.FLOORS[floor].line, 3.4);
    hud();
  }
  function banner(t, s = '', d = 2) { const e = $('#banner'); e.textContent = t; if (s) { const m = document.createElement('small'); m.textContent = s; e.append(m); } e.classList.add('show'); bannerT = d; }
  // 勇者登場特寫
  function cutIn(h) {
    bannerT = .01; const c = $('#cut'); c.innerHTML = `${spr(h.def.img, 0, 512)}<div><b>${heroName(h.def, h.elite)}</b><span>${t('quote', h.def.line)}</span></div>`; Art.paint(c);
    c.hidden = false; cutT = 2.6;
  }
  function speed() { $('#speed').textContent = '×' + save.speed; }
  const set = (id, v, fn) => { if (ui.prev[id] !== v) { ui.prev[id] = v; fn(v); } };   // 有變先寫 DOM
  function hud() {
    const L = b.lord, T = (id, v) => set(id, v, v => $(id).textContent = v);
    set('lhp', (L.hp / L.max * 100).toFixed(1), v => $('#lhp').style.width = v + '%'); T('#lhpt', num(Math.ceil(L.hp)));
    T('#wave', t('wave', b.wave, b.waves.length));
    set('mana', (b.money / b.cap).toFixed(3), v => $('#mana i').style.transform = `scaleX(${v})`); T('#mana b', t('manaBar', b.money | 0, b.cap | 0));
    set('fur', b.fLv + '|' + (b.money >= b.fCost), () => { const e = $('#furnace'), max = b.fCost === Infinity; e.innerHTML = `${ic('furnace')}<span>${t('furnace')} Lv${b.fLv}<small>${max ? t('max') : t('upCost', b.fCost)}</small></span>`; e.disabled = b.money < b.fCost; });
    set('next', b.canCall() ? Math.ceil(b.waveT) : -1, v => { const e = $('#next'); e.hidden = v < 0; e.innerHTML = ic('horn') + t(b.wavesLeft === 1 ? 'callHero' : 'callWave', v); });
    b.cards.forEach((c, i) => { const [e, o] = ui.cards[i]; set('c' + i, (c.cd / c.u.cd).toFixed(2), v => o.style.transform = `scaleY(${v})`); set('p' + i, b.money < c.u.cost, v => e.classList.toggle('poor', v)); });
    b.skills.forEach((k, i) => { const [e, o] = ui.skills[i]; set('s' + i, Math.ceil(k.cd * 5), () => { const p = k.cd / k.s.cd * 100; o.style.background = p ? `conic-gradient(rgba(29,18,38,.82) ${p}%,transparent 0)` : 'none'; o.textContent = k.cd > 0 ? Math.ceil(k.cd) : ''; }); });
    const h = b.hero; if (h) { set('hb', heroName(h.def, h.elite), v => { $('#hbar').hidden = false; $('#hname').textContent = v; }); set('hhp', (h.hp / h.max * 100).toFixed(1), v => $('#hhp').style.width = v + '%'); }
  }
  function end() {
    const r = b.result(), f = b.floor, first = r.win && f >= save.cleared, got = first ? r.base * 3 : r.base, un = first ? D.unlocks(f + 1) : { units: [], skills: [] };
    save.souls += got; if (r.win) { save.cleared = Math.max(save.cleared, f + 1); save.stars[f] = Math.max(save.stars[f] || 0, r.stars); }
    store(); b = null; Snd.music(false);
    const news = un.units.map(u => `<div>${spr('u_' + u.id)}${t('newUnit', u.names[0])}</div>`).concat(un.skills.map(s => `<div><img src="assets/s_${s.id}.webp" alt="">${t('newSkill', s.name)}</div>`)).join('');
    if (r.win && f < 23 && first) sel = f + 1;
    const fin = first && f === 23;
    modal(`${spr(r.win ? 'lord_win' : 'lord_lose', 0, 320, 'pose')}<h2>${t(fin ? 'fin' : r.win ? 'win' : 'lose')}</h2>${r.win ? stars(r.stars) : ''}
      <p>${t(fin ? 'finMsg' : r.win ? 'star' + r.stars : 'loseMsg')}</p>
      <div class="souls">${SOUL} +${num(got)}</div>${news ? `<div class="got">${news}</div>` : ''}`,
      `<button class="hot" data-to="hall">${t('toHall')}</button>${r.win && f < 23 ? `<button data-fight="${f + 1}">${t('next')}</button>` : `<button data-fight="${f}">${t('again')}</button>`}<button data-to="tower">${t('toTower')}</button>`);
  }
  function pause(on) {
    if (!b || b.over || on === paused) return; paused = on;
    modal(on ? `<h2>${t('paused')}</h2><p class="keys">${t('keys')}</p>` : '', `<button class="hot" data-resume>${t('resume')}</button><button data-quit>${t('quit')}</button>`);
  }
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (b) {
      if (!paused) {
        acc += dt * (b.over ? 1 : save.speed);
        while (acc >= 1 / 60) { b.step(1 / 60); if (save.auto) autoPlay(b); acc -= 1 / 60; }
        for (const e of b.ev) {
          view.event(e, b); Snd.play(e.k);
          if (e.k === 'warn') banner(t('heroSoon'), t('heroPrep'), 2.6);
          if (e.k === 'hero') cutIn(e.e);
          if (e.k === 'break') bannerT = .01;
          if (e.k === 'charge') banner('', t('charging', e.e.def.sp.name) + (b.skills.length > 1 ? ' ' + t('breakTip') : ''), 1.2);
        }
        b.ev.length = 0;
        if (bannerT > 0 && (bannerT -= dt) <= 0) $('#banner').classList.remove('show');
        if (cutT > 0 && (cutT -= dt) <= 0) $('#cut').hidden = true;
        view.draw(b, dt); hud();
        if (b.over && (endT += dt) > 1.8) end();
      }
    }
    requestAnimationFrame(frame);
  }

  // ---- 操作 ----
  const tap = (ok) => { if (!ok) Snd.play('no'); };
  $('#cards').onclick = e => { const x = e.target.closest('button'); if (x && b) tap(b.deploy(+x.dataset.i)); };
  $('#skills').onclick = e => { const x = e.target.closest('button'); if (x && b) tap(b.cast(+x.dataset.i)); };
  $('#furnace').onclick = () => b && tap(b.upFurnace());
  $('#next').onclick = () => b && b.callWave();
  $('#pause').onclick = () => pause(true);
  $('#speed').onclick = () => { save.speed = save.speed % 3 + 1; store(); speed(); };
  const autoUi = () => { const e = $('#auto'); e.textContent = t(save.auto ? 'autoOn' : 'autoOff'); e.setAttribute('aria-pressed', save.auto); e.title = t('autoTip') + t('key', 'A'); };
  const autoFlip = () => { save.auto = !save.auto; store(); autoUi(); Snd.play('click'); };
  $('#auto').onclick = autoFlip;
  const muteUi = () => { Snd.mute = save.mute; $$('.mute').forEach(x => { x.innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z${save.mute ? 'M15.5 8 14 9.5l2.5 2.5-2.5 2.5 1.5 1.5 2.5-2.5 2.5 2.5 1.5-1.5-2.5-2.5L22 9.500 20.500 8 18 10.500z' : 'M15 8.200v7.600a4 4 0 0 0 0-7.600zM15 4.300v2a6 6 0 0 1 0 11.400v2a8 8 0 0 0 0-15.400z'}"/></svg>`; x.title = t(save.mute ? 'soundOff' : 'soundOn'); x.setAttribute('aria-label', x.title); }); };
  $$('.mute').forEach(x => x.onclick = () => { save.mute = !save.mute; store(); muteUi(); });
  $('#floors').onclick = e => { const x = e.target.closest('[data-f]'); if (x) { sel = +x.dataset.f; Snd.play('click'); tower(); } };
  $('#info').onclick = e => { if (e.target.closest('#fight')) fight(sel); };
  $('#hall').onclick = e => { const x = e.target.closest('[data-up]'); if (x) upgrade(x.dataset.up); };
  $$('#nav [data-go]').forEach(x => x.onclick = () => { Snd.play('click'); go(x.dataset.go); });
  // ---- 設定 ----
  function settings() {
    modal(`<h2>${t('settings')}</h2><div class="set"><h3>${t('language')}</h3><div class="langs">${Lang.order.map(k => `<button data-lang="${k}" lang="${Lang.packs[k].tag}" aria-pressed="${k === save.lang}">${Lang.packs[k].name}</button>`).join('')}</div>
      <h3>${t('sound')}</h3><button data-sound aria-pressed="${!save.mute}">${t(save.mute ? 'soundOff' : 'soundOn')}</button>
      ${PWA.mode() ? `<h3>${t('install')}</h3>${PWA.mode() === 'ios' ? `<p>${t('installIos')}</p>` : `<button data-install>${t('installBtn')}</button>`}` : ''}
      <h3>${t('progress')}</h3><button data-reset>${t('reset')}</button></div>`, `<button class="hot" data-close>${t('done')}</button>`);
  }
  // 換語言：換文字、換字體，再重畫而家嗰版
  function language(id) {
    Lang.use(id); save.lang = Lang.id; const p = Lang.p, root = document.documentElement;
    root.lang = p.tag; document.title = t('title');
    root.style.setProperty('--disp', `"${p.disp}"`); root.style.setProperty('--body', Lang.font);
    const q = f => 'family=' + f.replace(/ /g, '+'), href = `https://fonts.googleapis.com/css2?${q(p.body)}:wght@500;700;900&${q(p.disp)}&display=swap`;
    if ($('#font').href !== href) $('#font').href = href;
    $$('[data-t]').forEach(e => e.innerHTML = t(e.dataset.t));
    for (const k of ['speed', 'pause']) { $('#' + k).title = t(k); $('#' + k).setAttribute('aria-label', t(k)); }
    $('#nav .settings').setAttribute('aria-label', t('settings'));
    muteUi(); autoUi();
    if (!$('#tower').hidden) tower(); if (!$('#hall').hidden) hall();
  }
  $$('.settings').forEach(x => x.onclick = () => { Snd.play('click'); settings(); });
  $('#modal').onclick = e => {
    const x = e.target.closest('button'); if (!x) return; const d = x.dataset; Snd.play('click');
    if ('resume' in d) return pause(false);
    if ('quit' in d) { b = null; paused = false; modal(''); return go('tower'); }
    if ('wipe' in d) { save = { ...D.newSave(), mute: save.mute, auto: save.auto, speed: save.speed, lang: save.lang }; sel = 0; store(); modal(''); return go('tower'); }
    if (d.lang) { language(d.lang); store(); settings(); return $(`[data-lang="${save.lang}"]`).focus({ preventScroll: true }); }
    if ('sound' in d) { save.mute = !save.mute; store(); muteUi(); settings(); return $('[data-sound]').focus({ preventScroll: true }); }
    if ('install' in d) return PWA.install().then(() => settings());
    if ('reset' in d) return modal(`<h2>${t('resetQ')}</h2><p>${t('resetMsg')}</p>`, `<button data-close>${t('no')}</button><button class="hot" data-wipe>${t('wipe')}</button>`);
    if (d.fight) return fight(+d.fight);
    modal(''); if (d.to) go(d.to);
  };
  $('#start').onclick = () => { Snd.unlock(); Snd.play('hero'); go('tower'); };
  addEventListener('pointerdown', () => Snd.unlock());
  addEventListener('keydown', e => {
    if (!b || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'escape') { e.preventDefault(); return pause(!paused); }
    if (paused) return;
    if (/^\d$/.test(k)) tap(b.deploy((+k + 9) % 10)); else if ('qwer'.includes(k)) tap(b.cast('qwer'.indexOf(k))); else if (k === 'f') tap(b.upFurnace()); else if (k === 'n') b.callWave(); else if (k === 'a') autoFlip();
  });
  document.addEventListener('visibilitychange', () => document.hidden && pause(true));

  window.endNow = end;      // 測試用
  language(save.lang);
  Art.load(p => $('#load i').style.width = p * 100 + '%').then(() => { $('#load').hidden = true; $('#start').hidden = false; requestAnimationFrame(frame); });
}
