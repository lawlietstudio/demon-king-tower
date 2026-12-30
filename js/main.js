// 介面、存檔、遊戲主迴圈
{
  const D = DATA, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const KEY = 'demon-king-tower-v1', SOUL = '<svg viewBox="0 0 24 24"><path d="M12 1c1 5 8 7 8 14a8 8 0 0 1-16 0c0-4 3-5 3-9 2 1 3 2 3 4 2-2 3-5 2-9z"/></svg>';
  const num = n => n >= 1e5 ? (n / 1e4).toFixed(1) + '萬' : Math.round(n).toLocaleString('en');
  const stars = n => `<span class="stars" aria-label="${n} 星">${[1, 2, 3].map(i => i <= n ? '★' : '<s>★</s>').join('')}</span>`;
  const spr = (k, st = 0, size = 220, cls = '') => `<canvas data-sp="${k}" data-st="${st}" data-size="${size}" class="${cls}"></canvas>`;

  // ---- 存檔 ----
  let save = D.newSave();
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (o && o.v === 1) save = { ...save, ...o, units: { ...save.units, ...o.units }, skills: { ...save.skills, ...o.skills } };
  } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

  let sel = Math.min(save.cleared, 23), b = null, paused = false, view = null, acc = 0, last = 0, endT = 0, bannerT = 0, ready = false;

  // ---- 切換畫面 ----
  function go(id) {
    for (const s of ['title', 'tower', 'hall', 'battle']) $('#' + s).hidden = s !== id;
    $('#nav').hidden = id === 'title' || id === 'battle';
    $$('#nav [data-go]').forEach(x => x.classList.toggle('on', x.dataset.go === id));
    $('#souls').textContent = num(save.souls);
    if (id === 'tower') tower(true); if (id === 'hall') hall();
    Snd.music(id === 'battle');
  }
  function modal(html) { const m = $('#modal'); m.hidden = !html; if (html) { m.firstElementChild.innerHTML = html; Art.paint(m); m.querySelector('button')?.focus({ preventScroll: true }); } }

  // ---- 魔塔選關 ----
  function tower(scroll) {
    let h = '';
    for (let i = 23; i >= 0; i--) {
      if (i % 6 === 5) h += `<h3>${D.CHAPTERS[i / 6 | 0].name}</h3>`;
      const open = i <= save.cleared, done = i < save.cleared;
      h += `<button class="floor ${done ? 'done' : ''} ${i === sel ? 'on' : ''}" data-f="${i}" ${open ? '' : 'disabled'}><em>${i + 1}F</em><span>${open ? D.FLOORS[i].name : '未奪回'}</span>${done ? stars(save.stars[i] || 1) : ''}</button>`;
    }
    const top = $('#floors').scrollTop;
    $('#floors').innerHTML = h; $('#floors').scrollTop = top;
    if (scroll) { const on = $('.floor.on'), p = $('#floors'); p.scrollTop += on.getBoundingClientRect().top - p.getBoundingClientRect().top - p.clientHeight / 2; }
    const f = D.FLOORS[sel], ch = sel / 6 | 0, hero = D.HEROES[ch], kinds = [...new Set(f.waves.join(' ').match(/[a-z]/g))].slice(0, 7), done = sel < save.cleared;
    $('#info').innerHTML = `<h2>${sel + 1}F ${f.name}</h2>
      <div class="scene" style="background-image:url(assets/${D.CHAPTERS[ch].bg}.webp)">${kinds.map((k, i) => spr('e_' + D.FOES[k].id, 0, 160).replace('<canvas', `<canvas style="left:${1 + i * (46 / kinds.length)}%"`)).join('')}${spr(hero.img, 0, 420, 'hero')}</div>
      <p>${f.waves.length} 波冒險者，最後由<b>${sel % 6 === 5 ? '真・' : ''}${hero.name}</b>壓軸。</p>
      <p class="sub">${SOUL} 勝利獎勵 ${num(D.reward(sel) * (done ? 1 : 3))} 靈魂${done ? '' : '（首次通關三倍）'}</p>
      <div class="say">${spr('lord', 0, 220)}<p>${f.line}</p></div>
      <button class="big" id="fight">出戰</button>`;
    Art.paint($('#tower'));
  }

  // ---- 強化 ----
  function upBtn(key, base, lv, unit) {
    if (lv >= D.MAX_LV) return '<button disabled>已滿級</button>';
    const c = D.upCost(base, lv), evo = unit && D.stageOf(lv + 1) > D.stageOf(lv);
    return `<button class="${evo ? 'evo' : 'up'}" data-up="${key}" ${save.souls < c ? 'disabled' : ''}>${evo ? '進化' : '升級'} ${SOUL} ${num(c)}</button>`;
  }
  function hall() {
    const L = D.lordStat(save.lord), f = D.furnace(save.furnace), top = $('#hall').scrollTop;
    const units = D.UNITS.map(u => {
      const lv = save.units[u.id], st = D.stageOf(lv), s = D.unitStat(u, lv);
      if (u.floor > save.cleared) return `<div class="card lock">${spr('u_' + u.id)}<h3>？？？</h3><p>奪回 ${u.floor}F 解鎖</p></div>`;
      return `<div class="card">${spr('u_' + u.id, st)}<h3>${u.names[st]}<small>Lv ${lv}</small></h3><p>${u.trait}</p>
        <dl><div><dt>血量</dt><dd>${num(s.hp)}</dd></div><div><dt>攻擊</dt><dd>${num(s.atk)}</dd></div><div><dt>魔力</dt><dd>${u.cost}</dd></div></dl>${upBtn('u:' + u.id, u.up, lv, true)}</div>`;
    }).join('');
    const skills = D.SKILLS.map(k => {
      const lv = save.skills[k.id], i = `<img src="assets/s_${k.id}.webp" alt="">`, s = D.skillStat(k.id, lv, save.lord);
      if (k.floor > save.cleared) return `<div class="card lock">${i}<h3>？？？</h3><p>奪回 ${k.floor}F 解鎖</p></div>`;
      const v = { meteor: ['傷害', num(s.dmg || 0)], bolt: ['傷害', num(s.dmg || 0)], roar: ['減速', (s.slow || 0).toFixed(1) + ' 秒'], blood: ['持續', (s.dur || 0).toFixed(1) + ' 秒'] }[k.id];
      return `<div class="card">${i}<h3>${k.name}<small>Lv ${lv}</small></h3><p>${k.desc}</p><dl><div><dt>${v[0]}</dt><dd>${v[1]}</dd></div><div><dt>冷卻</dt><dd>${k.cd} 秒</dd></div></dl>${upBtn('s:' + k.id, k.up, lv)}</div>`;
    }).join('');
    $('#hall').innerHTML = `<div class="lord">${spr('lord', 0, 512)}<div><h2>魔王 <small>Lv ${save.lord}</small></h2><p>企喺塔心，自動用魔彈轟近身嘅敵人。血量歸零就輸。</p>
      <div class="two"><div><b>魔王之軀</b><p>血量 ${num(L.hp)}，攻擊 ${num(L.atk)}，技能傷害同步提升</p>${upBtn('lord', 45, save.lord)}</div>
      <div><b>魔力爐 Lv ${save.furnace}</b><p>開場魔力 ${f.start}，每秒回 ${f.rate.toFixed(1)}，上限 ${f.cap}</p>${upBtn('furnace', 50, save.furnace)}</div></div></div></div>
      <h2>魔物軍團</h2><div class="grid">${units}</div><h2>魔王技能</h2><div class="grid">${skills}</div>`;
    Art.paint($('#hall')); $('#hall').scrollTop = top; $('#souls').textContent = num(save.souls);
  }
  function upgrade(key) {
    const [k, id] = key.split(':'), u = k === 'u' && D.UNITS.find(x => x.id === id), base = u ? u.up : k === 's' ? D.SKILLS.find(x => x.id === id).up : k === 'lord' ? 45 : 50;
    const box = u ? save.units : k === 's' ? save.skills : save, f = id || k, c = D.upCost(base, box[f]);
    if (box[f] >= D.MAX_LV || save.souls < c) return;
    save.souls -= c; box[f]++; store();
    const st = D.stageOf(box[f]), evo = u && st > D.stageOf(box[f] - 1);
    Snd.play(evo ? 'evo' : 'up'); hall(); $(`[data-up="${key}"]`)?.focus({ preventScroll: true });
    if (evo) modal(`<h2>進化！</h2>${spr('u_' + id, st, 360)}<p>${u.names[st - 1]}變成<b>${u.names[st]}</b>，血量同攻擊再加兩成。</p><button data-close>好嘢</button>`);
  }

  // ---- 戰鬥 ----
  let ui = {};
  function fight(floor) {
    sel = floor; b = new Battle(floor, save); paused = false; acc = 0; endT = 0; window.__b = b;
    go('battle'); view ||= new View($('#cv')); view.fit(); view.reset(); modal('');
    $('#cards').innerHTML = b.cards.map((c, i) => `<button data-i="${i}" title="${c.u.trait}（快捷鍵 ${(i + 1) % 10}）">${spr('u_' + c.u.id, D.stageOf(c.lv), 130)}<span>${c.u.names[D.stageOf(c.lv)]}</span><b>${c.u.cost}</b><i></i></button>`).join('')
      + D.UNITS.slice(b.cards.length).map(u => `<div class="none">${u.floor}F 解鎖</div>`).join('');
    $('#skills').innerHTML = b.skills.map((k, i) => `<button data-i="${i}" aria-label="${k.s.name}" title="${k.s.name}：${k.s.desc}（快捷鍵 ${'QWER'[i]}）"><img src="assets/s_${k.s.id}.webp" alt="" draggable="false"><i></i></button>`).join('');
    Art.paint($('#cards'));
    ui = { cards: $$('#cards button').map(e => [e, e.querySelector('i')]), skills: $$('#skills button').map(e => [e, e.querySelector('i')]), prev: {} };
    $('#hbar').hidden = true;
    speed(); banner(`${floor + 1}F ${D.FLOORS[floor].name}`, floor === 0 ? '撳下面嘅魔物出兵；撳魔力爐，回魔快啲' : floor === 1 ? '夠魔力就升魔力爐；左上角可以提早叫下一波攞魔力' : D.FLOORS[floor].line, 3.4);
    hud();
  }
  function banner(t, s = '', d = 2) { const e = $('#banner'); e.textContent = t; if (s) { const m = document.createElement('small'); m.textContent = s; e.append(m); } e.classList.add('show'); bannerT = d; }
  function speed() { $('#speed').textContent = '×' + save.speed; }
  const set = (id, v, fn) => { if (ui.prev[id] !== v) { ui.prev[id] = v; fn(v); } };   // 有變先寫 DOM
  function hud() {
    const L = b.lord, T = (id, v) => set(id, v, v => $(id).textContent = v);
    set('lhp', (L.hp / L.max * 100).toFixed(1), v => $('#lhp').style.width = v + '%'); T('#lhpt', num(Math.ceil(L.hp)));
    T('#wave', `第 ${b.wave}/${b.waves.length} 波`);
    set('mana', (b.money / b.cap).toFixed(3), v => $('#mana i').style.transform = `scaleX(${v})`); T('#mana b', `魔力 ${b.money | 0} / ${b.cap | 0}`);
    set('fur', b.fLv + '|' + (b.money >= b.fCost), () => { const e = $('#furnace'), max = b.fCost === Infinity; e.innerHTML = `魔力爐 Lv${b.fLv}<small>${max ? '已滿級' : '升級 ' + b.fCost}</small>`; e.disabled = b.money < b.fCost; });
    set('next', b.canCall() ? Math.ceil(b.waveT) : -1, v => { const e = $('#next'); e.hidden = v < 0; e.textContent = b.wavesLeft === 1 ? `叫勇者出場 ${v}` : `叫下一波 ${v}`; });
    b.cards.forEach((c, i) => { const [e, o] = ui.cards[i]; set('c' + i, (c.cd / c.u.cd).toFixed(2), v => o.style.transform = `scaleY(${v})`); set('p' + i, b.money < c.u.cost, v => e.classList.toggle('poor', v)); });
    b.skills.forEach((k, i) => { const [e, o] = ui.skills[i]; set('s' + i, Math.ceil(k.cd * 5), () => { const p = k.cd / k.s.cd * 100; o.style.background = p ? `conic-gradient(rgba(29,18,38,.82) ${p}%,transparent 0)` : 'none'; o.textContent = k.cd > 0 ? Math.ceil(k.cd) : ''; }); });
    const h = b.hero; if (h) { set('hb', h.title, v => { $('#hbar').hidden = false; $('#hname').textContent = v; }); set('hhp', (h.hp / h.max * 100).toFixed(1), v => $('#hhp').style.width = v + '%'); }
  }
  function end() {
    const r = b.result(), f = b.floor, first = r.win && f >= save.cleared, got = first ? r.base * 3 : r.base, un = first ? D.unlocks(f + 1) : { units: [], skills: [] };
    save.souls += got; if (r.win) { save.cleared = Math.max(save.cleared, f + 1); save.stars[f] = Math.max(save.stars[f] || 0, r.stars); }
    store(); b = null; Snd.music(false);
    const news = un.units.map(u => `<div>${spr('u_' + u.id)}新魔物：${u.names[0]}</div>`).concat(un.skills.map(s => `<div><img src="assets/s_${s.id}.webp" alt="">新技能：${s.name}</div>`)).join('');
    if (r.win && f < 23 && first) sel = f + 1;
    const fin = first && f === 23;
    modal(`<h2>${fin ? '全塔奪回' : r.win ? '守住咗！' : '魔王倒下…'}</h2>${r.win ? stars(r.stars) : ''}
      <p>${fin ? '你坐返上自己張櫈。暖嘅。<br>下次沖涼記得鎖門。' : r.win ? ['', '險勝。魔王血量五成以上有兩星。', '唔錯。魔王血量九成以上有三星。', '完美，連條毛都冇甩。'][r.stars] : '靈魂唔會白費，強化完再嚟過。'}</p>
      <div class="souls">${SOUL} +${num(got)}</div>${news ? `<div class="got">${news}</div>` : ''}
      <div class="btns"><button class="hot" data-to="hall">去強化</button>${r.win && f < 23 ? `<button data-fight="${f + 1}">下一層</button>` : `<button data-fight="${f}">再打一次</button>`}<button data-to="tower">返魔塔</button></div>`);
  }
  function pause(on) {
    if (!b || b.over || on === paused) return; paused = on;
    modal(on ? '<h2>暫停</h2><p>數字鍵出兵，Q W E R 放技能，F 升魔力爐，N 叫下一波，A 開關自動，空白鍵暫停。</p><div class="btns"><button class="hot" data-resume>繼續</button><button data-quit>撤退</button></div>' : '');
  }
  function frame(t) {
    const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
    if (b) {
      if (!paused) {
        acc += dt * (b.over ? 1 : save.speed);
        while (acc >= 1 / 60) { b.step(1 / 60); if (save.auto) autoPlay(b); acc -= 1 / 60; }
        for (const e of b.ev) {
          view.event(e, b); Snd.play(e.k);
          if (e.k === 'warn') banner('勇者嚟緊！', '準備好技能同魔力', 2.6);
          if (e.k === 'hero') banner(e.name, `「${e.line}」`, 2.8);
          if (e.k === 'break') bannerT = .01;
          if (e.k === 'charge') banner('', `${e.name}蓄力中！${b.skills.length > 1 ? '用咆哮或者魔雷打斷' : ''}`, 1.2);
        }
        b.ev.length = 0;
        if (bannerT > 0 && (bannerT -= dt) <= 0) $('#banner').classList.remove('show');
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
  const autoUi = () => { const e = $('#auto'); e.textContent = save.auto ? '自動：開' : '自動：關'; e.setAttribute('aria-pressed', save.auto); };
  const autoFlip = () => { save.auto = !save.auto; store(); autoUi(); Snd.play('click'); };
  $('#auto').onclick = autoFlip;
  const muteUi = () => { Snd.mute = save.mute; $$('.mute').forEach(x => x.textContent = save.mute ? '靜音' : '有聲'); };
  $$('.mute').forEach(x => x.onclick = () => { save.mute = !save.mute; store(); muteUi(); });
  $('#floors').onclick = e => { const x = e.target.closest('[data-f]'); if (x) { sel = +x.dataset.f; Snd.play('click'); tower(); } };
  $('#info').onclick = e => { if (e.target.closest('#fight')) fight(sel); };
  $('#hall').onclick = e => { const x = e.target.closest('[data-up]'); if (x) upgrade(x.dataset.up); };
  $$('#nav [data-go]').forEach(x => x.onclick = () => { Snd.play('click'); go(x.dataset.go); });
  $('#reset').onclick = () => modal('<h2>重設進度？</h2><p>所有樓層、等級同靈魂都會清空，冇得返轉頭。</p><div class="btns"><button data-close>唔好</button><button class="hot" data-wipe>清空重來</button></div>');
  $('#modal').onclick = e => {
    const x = e.target.closest('button'); if (!x) return; const d = x.dataset; Snd.play('click');
    if ('resume' in d) return pause(false);
    if ('quit' in d) { b = null; paused = false; modal(''); return go('tower'); }
    if ('wipe' in d) { save = { ...D.newSave(), mute: save.mute, auto: save.auto, speed: save.speed }; sel = 0; store(); modal(''); return go('tower'); }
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

  muteUi(); autoUi();
  Art.load(p => $('#load i').style.width = p * 100 + '%').then(() => { $('#load').hidden = true; $('#start').hidden = false; requestAnimationFrame(frame); });
}
