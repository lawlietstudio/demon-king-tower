// 介面、存檔、遊戲主迴圈
{
  const D = DATA, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const TEST = /[?&]trial\b/.test(location.search) || /\/trial\//.test(location.pathname);      // 試玩版：獨立存檔，一開就去到第二部
  const KEY = TEST ? 'demon-king-tower-trial' : 'demon-king-tower-v1', SOUL = '<img class="ic" src="assets/i_soul.webp" alt="">', ic = k => `<img class="ic" src="assets/i_${k}.webp" alt="">`;
  const PER = D.PER, LAST = D.FLOORS.length - 1, isBoss = i => i % PER === PER - 1;
  const num = Lang.num, heroName = (h, elite, dream) => dream ? t('dreamer', h.name) : elite ? t('elite', h.name) : h.name;
  const flr = i => i < D.TOWER ? t('fl', i + 1) : `${(i / PER | 0) + 1}-${i % PER + 1}`;      // 第二部唔再係塔，用「章-關」
  const stars = n => `<span class="stars" aria-label="${t('stars', n)}">${[1, 2, 3].map(i => i <= n ? '★' : '<s>★</s>').join('')}</span>`;
  const spr = (k, st = 0, size = 220, cls = '') => `<canvas data-sp="${k}" data-st="${st}" data-size="${size}" class="${cls}"></canvas>`;

  // ---- 存檔 ----
  let save = D.newSave();
  if (TEST) save = D.trialSave();
  try {
    const o = D.migrate(JSON.parse(localStorage.getItem(KEY)) || {});
    if (o.v === 2) save = { ...save, ...o, units: { ...save.units, ...o.units }, skills: { ...save.skills, ...o.skills } };
  } catch { }
  save.lang ||= Lang.detect(navigator.languages);
  const away = save.last ? (Date.now() - save.last) / 36e5 : 0;      // 離開咗幾多個鐘
  const store = () => { save.last = Date.now(); const s = JSON.stringify(save); try { localStorage.setItem(KEY, s); } catch { } Shell.save(s); };

  // 發夢模式同正常模式共用選關畫面，進度分開計
  let dream = false;
  const prog = () => dream ? save.dream : save, last_ = () => dream ? D.DREAMS.length * PER - 1 : LAST, chOf = i => dream ? D.DREAMS[i / PER | 0].ch : i / PER | 0, lineOf = i => dream ? D.DREAMS[i / PER | 0].lines[i % PER] : D.FLOORS[i].line, nameOf = i => D.FLOORS[dream ? chOf(i) * PER + i % PER : i].name;
  const PART = D.TOWER / PER, chOpen = c => dream ? D.openDream(save, c) : c < D.CHAPTERS.length - 1 ? c * PER <= save.cleared : D.openFinal(save), can = i => i <= last_() && i <= prog().cleared && chOpen(i / PER | 0);
  const latest = () => { let i = Math.min(prog().cleared, last_()); while (i > 0 && !can(i)) i--; return i; };
  const lockTip = n => n > D.TOWER ? t('lockedCh', n / PER) : t('locked', n);
  for (const u of D.UNITS) if (u.floor > D.TOWER && u.floor <= save.cleared && save.units[u.id] === 1) D.join(save, u.floor);      // 舊試玩存檔補返新兵等級
  let sel = latest(), chap = sel / PER | 0, b = null, paused = false, view = null, acc = 0, last = 0, endT = 0, bannerT = 0, cutT = 0, ready = false;

  // ---- 切換畫面 ----
  function go(id) {
    for (const s of ['title', 'tower', 'hall', 'album', 'battle']) $('#' + s).hidden = s !== id;
    $('#nav').hidden = id === 'title' || id === 'battle';
    $$('#nav [data-go]').forEach(x => x.classList.toggle('on', x.dataset.go === id));
    $('#souls').textContent = num(save.souls);
    if (id === 'tower') { chap = sel / PER | 0; tower(); } if (id === 'hall') hall(); if (id === 'album') album(); if (id === 'title') home();
    Snd.music(id === 'battle');
  }
  // body 會碌，foot 啲掣永遠見到。art：主圖，橫向擺左邊、直向擺上面
  function modal(body, foot = '', art = '', tone = '') {
    const m = $('#modal'), box = m.firstElementChild; m.hidden = !body; if (!body) return;
    box.className = art ? 'has-art' : ''; box.innerHTML = `${art ? `<div class="art ${tone}">${art}</div>` : ''}<div class="mb">${body}</div><div class="btns">${foot}</div>`;
    m.querySelector('.dmg')?.addEventListener('toggle', e => { if (e.target.open) e.target.scrollIntoView({ block: 'start' }); });
    Art.paint(m); m.querySelector('.btns button')?.focus({ preventScroll: true });
  }
  function home() {
    $('#start span').textContent = t(save.cleared ? 'goOn' : 'start');
    $('#start small').textContent = save.cleared ? t('homeAt', flr(Math.min(save.cleared, LAST)), D.stars(save)) : '';
  }

  // ---- 劇情插圖 ----
  let tale = null, gifted = false;
  function story(ids, done) {
    const id = ids[0]; if (!id) { tale = null; $('#story').hidden = true; return done?.(); }
    const x = D.SCENES.find(v => v.id === id) || D.TIPS.find(v => v.pic === id), e = $('#story'), im = e.querySelector('img');
    if (!x.pid && !save.seen.includes(id)) { save.seen.push(id); store(); }
    tale = { x, n: 0, rest: ids.slice(1), done }; im.src = `assets/${id}.webp`; im.style.animation = 'none'; im.offsetWidth; im.style.animation = '';
    e.querySelector('h2').textContent = x.title; e.querySelector('.lines').innerHTML = ''; e.querySelector('[data-skip]').textContent = t('skip'); e.hidden = false; tell();
  }
  function tell() {
    const { x, rest, done } = tale; if (tale.n >= x.text.length) return story(rest, done);
    const p = document.createElement('p'); p.textContent = x.text[tale.n++]; $('#story .lines').append(p); p.scrollIntoView({ block: 'nearest' });
    $('#story [data-more]').textContent = t(tale.n < x.text.length || rest.length ? 'more' : 'done');
  }
  $('#story').onclick = e => { if (!tale) return; Snd.play('click'); if (e.target.closest('[data-skip]')) { const { done, rest } = tale; for (const id of rest) if (!save.seen.includes(id)) save.seen.push(id); store(); return story([], done); } tell(); };
  // ---- 圖鑑：劇情、魔物、冒險者、勇者 ----
  let tab = 0;
  const firstSeen = c => D.FLOORS.findIndex(f => f.waves.some(w => w.includes(c)));      // 冒險者第一次出場嘅樓層
  function dex(k) {   // 每類回傳 [{ id, 圖, 名, 解鎖樓層, 開咗未 }]
    if (k === 1) return [{ id: 'lord', img: 'lord', name: t('lord'), open: true }, ...D.UNITS.map(u => { const st = D.stageOf(save.units[u.id]); return { id: u.id, img: 'u_' + u.id, st, name: u.names[st], at: u.floor, open: u.floor <= save.cleared, lock: lockTip(u.floor), u }; })];
    if (k === 2) return Object.entries(D.FOES).map(([c, f]) => { const at = firstSeen(c); return { id: f.id, img: f.img || 'e_' + f.id, name: f.name, open: at < save.cleared, lock: t('meet', flr(at)), foe: f }; });
    return D.HEROES.map((h, i) => ({ id: h.id, img: h.img, name: h.name, open: i * PER < save.cleared, lock: t('meet', flr(i * PER)), h }));
  }
  function album() {
    const list = tab && dex(tab), n = tab ? list.filter(x => x.open).length : save.seen.length, all = tab ? list.length : D.SCENES.length;
    $('#album').innerHTML = `<div class="tabs" role="tablist">${t('tabs').map((x, i) => `<button role="tab" data-tab="${i}" aria-selected="${i === tab}">${x}</button>`).join('')}</div><h2>${t('dex')} <small>${n}/${all}</small></h2>
      <div class="pics ${tab ? 'who' : ''}">${tab ? list.map(x => x.open ? `<button data-who="${x.id}">${spr(x.img, x.st, 240)}<span>${x.name}</span></button>` : `<div class="lock">${spr(x.img, 0, 240)}<span>${x.lock}</span></div>`).join('') : D.SCENES.map(x => save.seen.includes(x.id)
        ? `<button data-pic="${x.id}"><img src="assets/${x.id}.webp" alt="" loading="lazy"><span>${x.title}</span></button>`
        : `<div class="lock"><img src="assets/i_seal.webp" alt=""><span>${x.at === 'all' ? t('needStars', D.towerStars(save), D.TOWER * 3) : x.at === 'every' ? t('needStars', D.everyStar(save), (LAST + 1 + D.DREAMS.length * PER) * 3) : typeof x.at === 'string' ? t('dreamLock') : lockTip(x.at)}</span></div>`).join('') + D.TIPS.filter(x => Shell.owned.includes(x.id)).map(x => `<button data-pic="${x.pic}"><img src="assets/${x.pic}.webp" alt="" loading="lazy"><span>${x.title}</span></button>`).join('')}</div>`;
    Art.paint($('#album'));
  }
  function who(id) {
    const x = dex(tab).find(v => v.id === id), lore = x.foe ? Lang.p.foes[id][1] : Lang.p.lore[id], s = x.u ? D.unitStat(x.u, save.units[id]) : x.foe || x.h;
    const row = s ? `<dl><div><dt>${t('hp')}</dt><dd>${num(s.hp)}</dd></div><div><dt>${t('atk')}</dt><dd>${num(s.atk)}</dd></div></dl>` : '';
    const forms = x.u ? `<div class="forms" aria-label="${t('forms')}">${[0, 1, 2].map(i => `<div class="${i <= x.st ? '' : 'dim'}">${spr('u_' + id, i, 140)}<small>${i <= x.st ? x.u.names[i] : 'Lv ' + i * 10}</small></div>`).join('')}</div>` : '';
    modal(`<h2>${x.name}</h2><p class="lore">${lore}</p>${x.h ? `<p class="line">${t('quote', x.h.line)}</p>` : ''}${row}${x.u ? `<p class="mv"><b>${x.u.mv.name}</b> ${x.u.mv.desc}</p>` : ''}${forms}`, `<button class="hot" data-close>${t('done')}</button>`, spr(x.img, x.st || 0, 512), x.foe || x.h ? 'win' : '');
  }
  $('#album').onclick = e => {
    const x = e.target.closest('button'); if (!x) return; const d = x.dataset; Snd.play('click');
    if (d.tab) { tab = +d.tab; album(); $('#album').scrollTop = 0; return $(`[data-tab="${tab}"]`).focus({ preventScroll: true }); }
    if (d.pic) return story([d.pic]); who(d.who);
  };

  // ---- 魔塔選關 ----
  function tower() {
    const P = prog(), dr = dream && D.DREAMS[chap], all = dream ? D.DREAMS : D.CHAPTERS, flip = save.cleared >= D.TOWER;
    $('#tower').classList.toggle('dream', dream);
    const part = dream ? 2 : chap < PART ? 0 : 1, from = part === 1 ? PART : 0, row = all.map((c, i) => [c, i]).slice(from, part ? all.length : PART);
    let h = `${flip ? `<div class="parts" role="tablist">${t('parts').map((x, i) => `<button role="tab" data-part="${i}" aria-selected="${i === part}">${x}</button>`).join('')}</div>` : ''}<div class="chaps" style="--n:${Math.min(8, dream ? 7 : row.length)}">${row.map(([c, i]) => { const got = D.FLOORS.slice(0, PER).reduce((n, _, k) => n + (P.stars[i * PER + k] || 0), 0), open = chOpen(i);
      return `<button data-ch="${i}" class="${i === chap ? 'on' : ''}" aria-label="${c.name}" ${open ? '' : 'disabled'}>${open ? `<b>${i + 1}</b><small>${got}★</small>` : ic('seal')}</button>`; }).join('')}</div>
      <h3>${t(dream ? 'dreamCh' : 'chapter', chap + 1)}<span>${dr ? dr.name : D.CHAPTERS[chap].name}</span></h3><div class="list">`;
    for (let k = PER - 1; k >= 0; k--) {
      const i = chap * PER + k, open = can(i), done = i < P.cleared;
      h += `<button class="floor ${done ? 'done' : open ? 'open' : ''} ${isBoss(i) ? 'boss' : ''} ${i === sel ? 'on' : ''}" data-f="${i}" style="order:${k};--bg:url(../assets/${D.CHAPTERS[chOf(i)].bg}.webp);--y:${20 + k * 9}%" ${open ? '' : 'disabled'}><em>${dream ? k + 1 : flr(i)}</em><span>${open ? nameOf(i) : t('notTaken')}</span>${done ? stars(P.stars[i] || 1) : ''}</button>`;
    }
    $('#floors').innerHTML = h + '</div>';
    const waves = dream ? dr.waves[sel % PER] : D.FLOORS[sel].waves, ch = chOf(sel), hero = D.HEROES[ch], kinds = [...new Set(waves.join(' ').match(/[a-z]/g))].slice(0, 7), done = sel < P.cleared;
    // 卡住嘅時候講清楚要去邊
    const d1 = P.cleared / PER, note = dream ? (d1 < D.DREAMS.length && d1 % 1 === 0 && !chOpen(d1) ? t('dreamNote', D.dreamNeed(d1) / PER) : '') : part === 1 && save.cleared === LAST + 1 - PER && !D.openFinal(save) ? t('finalNote', save.dream.cleared, D.DREAMS.length * PER) : '';
    $('#info').innerHTML = `${note ? `<p class="rule">${note}</p>` : ''}<h2>${dream ? '' : flr(sel)} ${nameOf(sel)}</h2>${dr ? `<p class="rule"><b>${dr.name}</b> ${dr.desc}</p>` : ''}
      <div class="scene" style="background-image:url(assets/${D.CHAPTERS[ch].bg}.webp)">${kinds.map((k, i) => spr(D.FOES[k].img || 'e_' + D.FOES[k].id, 0, 160).replace('<canvas', `<canvas style="left:${1 + i * (46 / kinds.length)}%"`)).join('')}${spr(hero.img, 0, 420, 'hero')}</div>
      <p>${t('info', waves.length, heroName(hero, isBoss(sel), dream))}</p>
      <p class="sub">${SOUL} ${t('reward', num(D.reward(D.at(sel, dream)) * (done ? 1 : 3)), !done)}</p>
      <div class="say">${spr('lord', 0, 220)}<p>${lineOf(sel)}</p></div>
      <button class="big" id="fight">${t('fight')}</button>`;
    Art.paint($('#tower'));
    $('.floor.on')?.scrollIntoView({ block: 'nearest' });      // 要等右／下面資料欄定咗高度先碌
  }

  // ---- 強化 ----
  function upBtn(key, base, lv, unit) {
    if (lv >= D.MAX_LV) return `<button disabled>${t('max')}</button>`;
    const c = D.upCost(base, lv), evo = unit && D.stageOf(lv + 1) > D.stageOf(lv);
    return `<button class="${evo ? 'evo' : 'up'}" data-up="${key}" ${save.souls < c ? 'disabled' : ''}>${t(evo ? 'evolve' : 'upgrade')} ${SOUL} ${num(c)}</button>`;
  }
  const inDeck = () => D.deck(save).map(u => u.id), manage = () => D.UNITS.filter(u => u.floor <= save.cleared).length > D.DECK;
  function hall() {
    const deck = inDeck(), pick = manage();
    const L = D.lordStat(save.lord), f = D.furnace(save.furnace), top = $('#hall').scrollTop;
    const units = D.UNITS.map(u => {
      const lv = save.units[u.id], st = D.stageOf(lv), s = D.unitStat(u, lv);
      if (u.floor > save.cleared) return `<div class="card lock">${spr('u_' + u.id)}<h3>？？？</h3><p>${lockTip(u.floor)}</p></div>`;
      return `<div class="card">${spr('u_' + u.id, st)}<h3>${u.names[st]}<small>Lv ${lv}</small></h3><p>${u.trait}</p><p class="mv"><b>${u.mv.name}</b> ${u.mv.desc}</p>
        <dl><div><dt>${t('hp')}</dt><dd>${num(s.hp)}</dd></div><div><dt>${t('atk')}</dt><dd>${num(s.atk)}</dd></div><div><dt>${t('mana')}</dt><dd>${u.cost}</dd></div></dl>${pick ? `<button class="team" data-team="${u.id}" aria-pressed="${deck.includes(u.id)}">${t(deck.includes(u.id) ? 'teamIn' : 'teamOut')}</button>` : ''}${upBtn('u:' + u.id, u.up, lv, true)}</div>`;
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
      <h2>${t('army')}${pick ? ` <small>${t('team', deck.length, D.DECK)}</small>` : ''}${deck.length > 1 ? ` <button class="plan" data-plan>${t('plan')}</button>` : ''}</h2><div class="grid">${units}</div><h2>${t('skills')}</h2><div class="grid">${skills}</div>`;
    Art.paint($('#hall')); $('#hall').scrollTop = top; $('#souls').textContent = num(save.souls);
  }
  function team(id) {      // 編隊：最多十隻，最少一隻
    const d = inDeck(), i = d.indexOf(id);
    if (i >= 0 ? d.length < 2 : d.length >= D.DECK) { Snd.play('no'); return modal(`<h2>${t('team', d.length, D.DECK)}</h2><p>${t(i >= 0 ? 'teamMin' : 'teamFull')}</p>`, `<button class="hot" data-close>${t('done')}</button>`); }
    if (i >= 0) d.splice(i, 1); else d.push(id);
    save.deck = d; store(); Snd.play('click'); hall(); $(`[data-team="${id}"]`).focus({ preventScroll: true });
  }
  // 自動設定：邊幾種兵自動出，同埋優先次序（上面嗰個排先）
  const planList = () => { const r = save.plan?.order, at = u => { const i = r ? r.indexOf(u.id) : 0; return i < 0 ? 99 : i; }; return D.deck(save).sort((p, q) => at(p) - at(q) || q.cost - p.cost); };
  function plan(focus) {
    const old = $('#modal .plan') && !$('#modal').hidden ? $('#modal .mb').scrollTop : 0, l = planList(), off = save.plan?.off || [];
    modal(`<h2>${t('plan')}</h2><p>${t('planTip')}</p><ol class="plan">${l.map((u, i) => { const st = D.stageOf(save.units[u.id]), n = u.names[st], on = !off.includes(u.id); return `<li class="${on ? '' : 'no'}"><b>${i + 1}</b>${spr('u_' + u.id, st, 120)}<span>${n}<small>${u.cost}</small></span>
      <button data-pon="${u.id}" aria-pressed="${on}" aria-label="${n}">${t(on ? 'planOn' : 'planOff')}</button><button data-pup="${u.id}" aria-label="${t('planUp')} ${n}" ${i ? '' : 'disabled'}>▲</button><button data-pdn="${u.id}" aria-label="${t('planDn')} ${n}" ${i < l.length - 1 ? '' : 'disabled'}>▼</button></li>`; }).join('')}</ol>`,
      `<button class="hot" data-pok>${t('done')}</button><button data-pre ${save.plan ? '' : 'disabled'}>${t('planReset')}</button>`);
    $('#modal .mb').scrollTop = old; if (focus) { const e = $(focus); (e.disabled ? e.parentNode.querySelector('button:not(:disabled)') : e).focus({ preventScroll: true }); e.closest('li')?.scrollIntoView({ block: 'nearest' }); }
  }
  function planDo(d) {
    if ('pre' in d) { save.plan = null; store(); return plan(); }
    const id = d.pon || d.pup || d.pdn, p = save.plan ||= { off: [], order: null };
    if (d.pon) p.off = p.off.includes(id) ? p.off.filter(x => x !== id) : [...p.off, id];
    else { const l = planList().map(u => u.id), i = l.indexOf(id), j = i + (d.pup ? -1 : 1); if (!(j in l)) return; [l[i], l[j]] = [l[j], l[i]]; p.order = [...l, ...(p.order || []).filter(x => !l.includes(x))]; }
    store(); plan(d.pon ? `[data-pon="${id}"]` : d.pup ? `[data-pup="${id}"]` : `[data-pdn="${id}"]`);
  }
  function upgrade(key) {
    const [k, id] = key.split(':'), u = k === 'u' && D.UNITS.find(x => x.id === id), base = u ? u.up : k === 's' ? D.SKILLS.find(x => x.id === id).up : k === 'lord' ? 45 : 50;
    const box = u ? save.units : k === 's' ? save.skills : save, f = id || k, c = D.upCost(base, box[f]);
    if (box[f] >= D.MAX_LV || save.souls < c) return;
    save.souls -= c; box[f]++; store();
    const st = D.stageOf(box[f]), evo = u && st > D.stageOf(box[f] - 1);
    Snd.play(evo ? 'evo' : 'up'); hall(); $(`[data-up="${key}"]`)?.focus({ preventScroll: true });
    if (evo) modal(`<h2>${t('evoTitle')}</h2><div class="evo">${spr('u_' + id, st - 1, 200)}<b>→</b>${spr('u_' + id, st, 200)}</div><p>${t('evoMsg', u.names[st - 1], u.names[st])}</p>`, `<button class="hot" data-close>${t('nice')}</button>`, spr('u_' + id, st, 512), 'win');
  }

  // ---- 戰鬥 ----
  let ui = {};
  // 新一種夢，第一次入去先播插圖
  const dreamTale = i => { const x = dream && D.SCENES.find(x => x.at === 'd' + ((i / PER | 0) + 1)); return x && !save.seen.includes(x.id) ? [x.id] : []; };
  function fight(floor) {
    const tale_ = dreamTale(floor); if (tale_.length) { modal(''); return story(tale_, () => fight(floor)); }
    sel = floor; if (isBoss(floor) && !dream) for (const x of D.SCENES) if (x.at === floor + 1) new Image().src = `assets/${x.id}.webp`;
    b = new Battle(floor, save, Math.random, dream); paused = false; acc = 0; endT = 0; window.__b = b;
    // 出招圖：我哋出戰嗰隊、今關敵人同首領
    const pose = (id, st) => 'u_' + id + (st ? '_' + st : '') + '_atk', all = b.waves.flat();
    Art.need([...b.cards.map(c => pose(c.u.id, D.stageOf(c.lv))), ...new Set(all.map(k => (D.FOES[k].img ? 'u_slime_1' : 'e_' + D.FOES[k].id) + '_atk')), D.HEROES[chOf(floor)].img + '_atk', D.HEROES[chOf(floor) % PART].img + '_atk',
      ...(all.includes('x') || b.rule === 'swap' ? D.UNITS.slice(0, 9).flatMap(u => [pose(u.id, 1), pose(u.id, 2)]) : []), ...(b.rule === 'swap' ? Object.values(D.FOES).filter(f => !f.img).map(f => 'e_' + f.id + '_atk') : []), ...(b.rule === 'slime' ? [pose('slime', 1), pose('slime', D.stageOf(save.units.slime))] : [])]);
    go('battle'); view ||= new View($('#cv')); view.fit(); view.reset(); modal('');
    $('#cards').innerHTML = b.cards.map((c, i) => `<button data-i="${i}" title="${c.u.trait}${t('key', (i + 1) % 10)}">${spr('u_' + c.u.id, D.stageOf(c.lv), 130)}<span>${c.u.names[D.stageOf(c.lv)]}</span><b>${c.cost}</b><i></i></button>`).join('')
      + Array.from({ length: Math.max(0, D.DECK - b.cards.length) }, (_, i) => D.UNITS.filter(u => u.floor > save.cleared && u.floor < D.TOWER)[i]).map(u => `<div class="none">${u ? t('lockedShort', u.floor) : ''}</div>`).join('');
    $('#skills').innerHTML = b.skills.map((k, i) => `<button data-i="${i}" aria-label="${k.s.name}" title="${k.s.name}: ${k.s.desc}${t('key', 'QWERT'[i])}"><img src="assets/${k.s === D.HELP ? D.HEROES[chOf(floor) % PART].img : 's_' + k.s.id}.webp" alt="" draggable="false"><i></i></button>`).join('');
    Art.paint($('#cards')); fitNames();
    ui = { cards: $$('#cards button').map(e => [e, e.querySelector('i')]), skills: $$('#skills button').map(e => [e, e.querySelector('i')]), prev: {} };
    $('#hbar').hidden = $('#cut').hidden = true;
    b.cards.forEach((c, i) => c.off && ui.cards[i][0].classList.add('off')); ui.cost = ui.cards.map(([e]) => e.querySelector('b'));
    speed(); banner(`${dream ? '' : flr(floor)} ${nameOf(floor)}`, dream || floor > 1 ? lineOf(floor) : floor ? t('hint2') : t('hint1'), 3.4);
    hud();
  }
  // 卡名有字長過張卡：縮細嗰個名，唔好由字中間斷開
  function fitNames() {
    for (const e of $$('#cards span')) {
      e.style.fontSize = ''; e.style.overflowWrap = 'normal';
      for (let z = parseFloat(getComputedStyle(e).fontSize); e.scrollWidth > e.clientWidth && z > 8;) e.style.fontSize = (z -= .5) + 'px';
      if (e.scrollWidth > e.clientWidth) e.style.overflowWrap = '';      // 縮到底都放唔落先准斷
    }
  }
  function banner(t, s = '', d = 2) { const e = $('#banner'); e.textContent = t; if (s) { const m = document.createElement('small'); m.textContent = s; e.append(m); } e.classList.add('show'); bannerT = d; }
  // 勇者登場特寫
  function cutIn(h) {
    bannerT = .01; const c = $('#cut'); c.innerHTML = `${spr(h.def.img, 0, 512)}<div><b>${heroName(h.def, h.elite, h.dream)}</b><span>${t('quote', h.def.line)}</span></div>`; Art.paint(c);
    c.hidden = false; cutT = 2.6;
  }
  function speed() { $('#speed').textContent = '×' + save.speed; }
  const set = (id, v, fn) => { if (ui.prev[id] !== v) { ui.prev[id] = v; fn(v); } };   // 有變先寫 DOM
  function hud() {
    const L = b.lord, T = (id, v) => set(id, v, v => $(id).textContent = v);
    set('lhp', (L.hp / L.max * 100).toFixed(1), v => $('#lhp').style.width = v + '%'); T('#lhpt', num(Math.ceil(L.hp)));
    T('#wave', t('wave', b.wave, b.waves.length));
    set('mana', (b.money / b.cap).toFixed(3), v => $('#mana i').style.transform = `scaleX(${v})`); T('#mana b', t('manaBar', b.money | 0, b.cap | 0, Math.round(b.rate)));
    set('next', b.canCall() ? Math.ceil(b.waveT) : -1, v => { const e = $('#next'); e.hidden = v < 0; e.innerHTML = ic('horn') + t(b.wavesLeft === 1 ? 'callHero' : 'callWave', v); });
    b.cards.forEach((c, i) => { const [e, o] = ui.cards[i]; set('c' + i, (c.cd / c.u.cd).toFixed(2), v => o.style.transform = `scaleY(${v})`); set('q' + i, c.off ? t('dayOff') : c.cost + (c.left >= 0 ? ' ×' + c.left : ''), v => ui.cost[i].textContent = v); set('p' + i, !!c.off || c.left === 0 || b.money < c.cost, v => e.classList.toggle('poor', v)); });
    b.skills.forEach((k, i) => { const [e, o] = ui.skills[i]; set('s' + i, Math.ceil(k.cd * 5), () => { const p = k.cd / k.s.cd * 100; o.style.background = p ? `conic-gradient(rgba(29,18,38,.82) ${p}%,transparent 0)` : 'none'; o.textContent = k.cd > 0 ? Math.ceil(k.cd) : ''; }); });
    const h = b.hero; if (h) { set('hb', heroName(h.def, h.elite, h.dream), v => { $('#hbar').hidden = false; $('#hname').textContent = v; }); set('hhp', (h.hp / h.max * 100).toFixed(1), v => $('#hhp').style.width = v + '%'); }
  }
  // 傷害排名：魔王（普攻加技能）同每個兵種。頭三名直接見到，撳開睇晒
  function damage() {
    const l = Object.entries(b.dealt).filter(x => x[1] >= 1).sort((p, q) => q[1] - p[1]), sum = l.reduce((a, x) => a + x[1], 0); if (!l.length) return '';
    const who = id => { const u = D.UNITS.find(x => x.id === id), c = b.cards.find(x => x.u.id === id), st = u ? D.stageOf(c ? c.lv : save.units[id]) : 0; return id === 'lord' ? [spr('lord', 0, 120), t('lordN')] : u ? [spr('u_' + id, st, 120), u.names[st]] : (h => [spr(h.img, 0, 120), h.name])(D.HEROES.find(x => x.id === id)); };
    const pc = v => { const p = v / sum * 100; return p < 1 ? '<1%' : Math.round(p) + '%'; };
    return `<details class="dmg"><summary><b>${t('rank')}</b><span>${l.slice(0, 3).map(([id, v]) => `<i>${who(id)[0]}${pc(v)}</i>`).join('')}</span></summary>
      <ol>${l.map(([id, v]) => { const [pic, name] = who(id); return `<li>${pic}<span>${name}</span><em>${num(Math.round(v))}</em><em>${pc(v)}</em><s style="width:${v / l[0][1] * 100}%"></s></li>`; }).join('')}</ol></details>`;
  }
  function end() {
    const P = prog(), r = b.result(), f = b.floor, first = r.win && f >= P.cleared, got = first ? r.base * 3 : r.base, un = first && !dream ? D.unlocks(f + 1) : { units: [], skills: [] };
    save.souls += got; if (r.win) { P.cleared = Math.max(P.cleared, f + 1); P.stars[f] = Math.max(P.stars[f] || 0, r.stars); }
    if (first && !dream) D.join(save, f + 1);
    const dmg = damage(); store(); b = null; Snd.music(false);
    const news = un.units.map(u => `<div>${spr('u_' + u.id)}${t('newUnit', u.names[0])}</div>`).concat(un.skills.map(s => `<div><img src="assets/s_${s.id}.webp" alt="">${t('newSkill', s.name)}</div>`)).join('');
    const next = r.win && can(f + 1); if (next && first) sel = f + 1;
    const fin = !dream && first && (f === D.TOWER - 1 ? 'finMsg' : f === LAST ? 'finMsg2' : '');
    const tales = D.SCENES.filter(x => r.win && !save.seen.includes(x.id) && (x.at === 'all' ? D.towerStars(save) === D.TOWER * 3 : x.at === 'every' ? D.everyStar(save) === (LAST + 1 + D.DREAMS.length * PER) * 3 : x.at === 'home' ? D.openFinal(save) : first && !dream && x.at === f + 1)).map(x => x.id);
    story(tales, () => modal(`<h2>${t(fin === 'finMsg2' ? 'fin2' : fin ? 'fin' : r.win ? 'win' : 'lose')}</h2>${r.win ? stars(r.stars) : ''}
      <p${fin ? "" : ` class="say"`}>${t(fin ? fin : r.win ? 'star' + r.stars : 'loseMsg')}</p>
      <div class="gain">${SOUL} +${num(got)}</div>${news ? `<div class="got">${news}</div>` : ''}${dmg}`,
      `<button class="hot" data-to="hall">${t('toHall')}</button>${next ? `<button data-fight="${f + 1}">${t('next')}</button>` : `<button data-fight="${f}">${t('again')}</button>`}<button data-to="tower">${t('toTower')}</button>`,
      spr(r.win ? 'lord_win' : 'lord_lose', 0, 512), r.win ? 'win' : 'lose'));
  }
  function pause(on) {
    if (!b || b.over || on === paused) return; paused = on;
    pauseUi(on);
  }
  function pauseUi(on) {
    modal(on ? `<h2>${t('paused')}</h2><p class="keys">${t('keys')}</p>${damage()}` : '', `<button class="hot" data-resume>${t('resume')}</button><button data-plan>${t('plan')}</button><button data-quit>${t('quit')}</button>`, spr('lord', 0, 512));
  }
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (b) {
      if (!paused) {
        acc += dt * (b.over ? 1 : save.speed);
        while (acc >= 1 / 60) { b.step(1 / 60); if (save.auto) autoPlay(b, save.plan); acc -= 1 / 60; }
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
        view.draw(b, dt, 1, b.over ? 1 : save.speed); hud();
        if (b.over && (endT += dt) > 1.8) end();
      }
    }
    requestAnimationFrame(frame);
  }

  // ---- 操作 ----
  const tap = (ok) => { if (!ok) Snd.play('no'); };
  $('#cards').onclick = e => { const x = e.target.closest('button'); if (x && b) tap(b.deploy(+x.dataset.i)); };
  $('#skills').onclick = e => { const x = e.target.closest('button'); if (x && b) tap(b.cast(+x.dataset.i)); };
  $('#next').onclick = () => b && b.callWave();
  $('#pause').onclick = () => pause(true);
  $('#speed').onclick = () => { save.speed = save.speed % 3 + 1; store(); speed(); };
  const autoUi = () => { const e = $('#auto'); e.textContent = t(save.auto ? 'autoOn' : 'autoOff'); e.setAttribute('aria-pressed', save.auto); e.title = t('autoTip') + t('key', 'A'); };
  const autoFlip = () => { save.auto = !save.auto; store(); autoUi(); Snd.play('click'); };
  $('#auto').onclick = autoFlip;
  const muteUi = () => { Snd.mute = save.mute; $$('.mute').forEach(x => { x.innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z${save.mute ? 'M15.5 8 14 9.5l2.5 2.5-2.5 2.5 1.5 1.5 2.5-2.5 2.5 2.5 1.5-1.5-2.5-2.5L22 9.500 20.500 8 18 10.500z' : 'M15 8.200v7.600a4 4 0 0 0 0-7.600zM15 4.300v2a6 6 0 0 1 0 11.400v2a8 8 0 0 0 0-15.400z'}"/></svg>`; x.title = t(save.mute ? 'soundOff' : 'soundOn'); x.setAttribute('aria-label', x.title); }); };
  $$('.mute').forEach(x => x.onclick = () => { save.mute = !save.mute; store(); muteUi(); });
  $('#floors').onclick = e => { const p = e.target.closest('[data-part]'); if (p) { const n = +p.dataset.part; dream = n === 2; sel = latest(); if (!n) sel = Math.min(sel, D.TOWER - 1); chap = sel / PER | 0; Snd.play(dream ? 'blob' : 'click'); tower(); $(`[data-part="${n}"]`).focus({ preventScroll: true }); if (dream) story(dreamTale(sel)); return; }
    const c = e.target.closest('[data-ch]'); if (c) { chap = +c.dataset.ch; sel = Math.min(latest(), chap * PER + PER - 1); Snd.play('click'); return tower(); } const x = e.target.closest('[data-f]'); if (x) { sel = +x.dataset.f; Snd.play('click'); tower(); } };
  $('#info').onclick = e => { if (e.target.closest('#fight')) fight(sel); };
  $('#hall').onclick = e => { const x = e.target.closest('[data-up],[data-team],[data-plan]'); if (x) 'plan' in x.dataset ? (Snd.play('click'), plan()) : x.dataset.team ? team(x.dataset.team) : upgrade(x.dataset.up); };
  $$('#nav [data-go]').forEach(x => x.onclick = () => { Snd.play('click'); go(x.dataset.go); });
  // ---- 打賞（淨係 App Store 版）----
  const dressUp = () => { const x = D.TIPS.find(x => x.skin && x.skin === save.skin); Art.skin = x && Shell.owned.includes(x.id) ? x.skin : ''; };
  function tips(note = '') {
    modal(`<h2>${t('tip')}</h2><p>${t('tipMsg')}</p><p class="note" role="status">${note}</p><div class="tips">${D.TIPS.map(x => {
      const own = Shell.owned.includes(x.id), price = Shell.prices[x.pid];
      return `<div>${x.skin ? spr('lord_' + x.skin, 0, 300) : `<img src="assets/${x.pic}.webp" alt="">`}<b>${x.name}</b><small>${x.gift}</small><div class="act">${!own ? `<button class="hot" data-buy="${x.id}" ${price ? '' : 'disabled'}>${price || '…'}</button>` : `${x.skin ? `<button data-wear="${x.skin}">${t(Art.skin === x.skin ? 'unwear' : 'wear')}</button>` : ''}<button data-look="${x.pic}">${t('look')}</button>`}</div></div>`; }).join('')}</div>`,
      `<button data-restore>${t('restore')}</button><button class="hot" data-close>${t('done')}</button>`);
    $('#modal>div').classList.add('wide');
  }
  const tipOpen = () => !!$('#modal:not([hidden]) .tips');
  function openTips() { tips(); Shell.load().catch(() => false).then(ok => tipOpen() && tips(ok ? '' : t('tipOff'))); }
  async function tipDo(d) {
    $$('#modal button').forEach(x => x.disabled = true);      // 等 App Store 視窗，唔好撳兩次
    if (d.buy) {
      const x = D.TIPS.find(x => x.id === d.buy), r = await Shell.buy(x);
      if (r !== 'ok') return tips(r === 'cancel' ? '' : t(r === 'wait' ? 'tipWait' : 'tipFail'));
      if (x.skin) { save.skin = x.skin; store(); }
      dressUp(); Snd.play('evo'); modal(''); return story([x.pic], () => { refresh(); tips(); });
    }
    try { const n = await Shell.restore(); dressUp(); tips(n ? t('restored', n) : t('restoreNone')); refresh(); } catch { tips(t('tipOff')); }
  }
  const refresh = () => { if (!$('#tower').hidden) tower(); if (!$('#hall').hidden) hall(); if (!$('#album').hidden) album(); };
  Shell.change = () => { dressUp(); if (!b) refresh(); if (tipOpen()) tips(); }; dressUp();
  $('#tip').hidden = !Shell.app; $('#tip').onclick = () => { Snd.play('click'); openTips(); };
  // ---- 設定 ----
  function settings() {
    modal(`<h2>${t('settings')}</h2><div class="set"><section><h3>${t('language')}</h3><div class="langs">${Lang.order.map(k => `<button data-lang="${k}" lang="${Lang.packs[k].tag}" aria-pressed="${k === save.lang}">${Lang.packs[k].name}</button>`).join('')}</div></section>
      <section><h3>${t('sound')}</h3><button data-sound aria-pressed="${!save.mute}">${t(save.mute ? 'soundOff' : 'soundOn')}</button>
      ${PWA.mode() ? `<h3>${t('install')}</h3>${PWA.mode() === 'ios' ? `<p>${t('installIos')}</p>` : `<button data-install>${t('installBtn')}</button>`}` : ''}
      ${Shell.app ? `<button data-tips>${t('tip')}</button>` : ''}
      <h3 class="pg">${t('progress')}</h3><button data-reset>${t('reset')}</button></section></div>`, `<button class="hot" data-close>${t('done')}</button>`);
  }
  // 換語言：換文字、換字體，再重畫而家嗰版
  function language(id) {
    Lang.use(id); save.lang = Lang.id; const p = Lang.p, root = document.documentElement;
    root.lang = p.tag; document.title = t('title');
    root.style.setProperty('--disp', `"${p.disp}"`); root.style.setProperty('--body', Lang.font);
    $$('[data-t]').forEach(e => e.innerHTML = t(e.dataset.t));
    for (const k of ['speed', 'pause']) { $('#' + k).title = t(k); $('#' + k).setAttribute('aria-label', t(k)); }
    $('#nav .settings').setAttribute('aria-label', t('settings'));
    muteUi(); autoUi(); home(); refresh();
  }
  $$('.settings').forEach(x => x.onclick = () => { Snd.play('click'); settings(); });
  $('#modal').onclick = e => {
    const x = e.target.closest('button'); if (!x) return; const d = x.dataset; Snd.play('click');
    if ('resume' in d) return pause(false);
    if ('plan' in d) return plan();
    if (d.pon || d.pup || d.pdn || 'pre' in d) return planDo(d);
    if ('pok' in d) return b ? pauseUi(true) : modal('');
    if ('quit' in d) { b = null; paused = false; modal(''); return go('tower'); }
    if ('wipe' in d) { dream = false; save = { ...(TEST ? D.trialSave() : D.newSave()), mute: save.mute, auto: save.auto, speed: save.speed, lang: save.lang, skin: save.skin }; sel = latest(); store(); home(); modal(''); return go('tower'); }
    if (d.lang) { language(d.lang); store(); settings(); return $(`[data-lang="${save.lang}"]`).focus({ preventScroll: true }); }
    if ('sound' in d) { save.mute = !save.mute; store(); muteUi(); settings(); return $('[data-sound]').focus({ preventScroll: true }); }
    if ('tips' in d) return openTips();
    if (d.buy || 'restore' in d) return tipDo(d);
    if ('wear' in d) { save.skin = Art.skin === d.wear ? '' : d.wear; store(); dressUp(); refresh(); return tips(); }
    if (d.look) { modal(''); return story([d.look], () => tips()); }
    if ('install' in d) return PWA.install().then(() => settings());
    if ('reset' in d) return modal(`<h2>${t('resetQ')}</h2><p>${t('resetMsg')}</p>`, `<button data-close>${t('no')}</button><button class="hot" data-wipe>${t('wipe')}</button>`, spr('lord_lose', 0, 512), 'lose');
    if (d.fight) return fight(+d.fight);
    modal(''); if (d.to) go(d.to);
  };
  $('#start').onclick = () => {
    Snd.unlock(); Snd.play('hero'); go('tower');
    if (!save.cleared && !save.seen.includes('st_0')) return story(['st_0']);
    if (save.cleared >= D.TOWER && !save.seen.includes('st_7')) return story(['st_7']);
    const gift = gifted ? 0 : D.tribute(save.cleared, away); gifted = true;
    if (gift) { save.souls += gift; store(); $('#souls').textContent = num(save.souls); modal(`<h2>${t('giftTitle')}</h2><p>${t('giftMsg', Math.min(12, Math.floor(away)))}</p><div class="gain">${SOUL} +${num(gift)}</div>`, `<button class="hot" data-close>${t('take')}</button>`, spr('u_slime', D.stageOf(save.units.slime), 512), 'win'); }
  };
  addEventListener('pointerdown', () => Snd.unlock());
  addEventListener('resize', fitNames);
  addEventListener('keydown', e => {
    if (tale && !e.repeat && (e.key === 'Escape' || e.key === 'ArrowRight')) return e.key === 'Escape' ? $('#story [data-skip]').click() : $('#story [data-more]').click();
    if (!b || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'escape') { e.preventDefault(); return pause(!paused); }
    if (paused) return;
    if (/^\d$/.test(k)) tap(b.deploy((+k + 9) % 10)); else if ('qwert'.includes(k)) tap(b.cast('qwert'.indexOf(k))); else if (k === 'n') b.callWave(); else if (k === 'a') autoFlip();
  });
  document.addEventListener('visibilitychange', () => document.hidden && pause(true));

  window.endNow = end; Object.defineProperty(window, '__s', { get: () => save });      // 測試用
  language(save.lang);
  Art.load(p => $('#load i').style.width = p * 100 + '%').then(() => { $('#load').hidden = true; $('#start').hidden = false; requestAnimationFrame(frame); });
}
