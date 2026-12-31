// 註冊離線快取同處理安裝。本機開發唔註冊（加 ?sw 先會），費事食舊檔。
(function (g) {
  let ask = null;
  const nav = navigator, app = g.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  let framed = true; try { framed = g.self !== g.top; } catch { }
  g.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  g.addEventListener('appinstalled', () => { ask = null; });
  // 真正見到嘅高度。iOS 轉向或者返嚟之後會遲少少先報啱，所以隔一陣再量
  // （打橫開 app 時頂部嗰條空位係 iOS bug，網頁攞唔返：bugs.webkit.org/show_bug.cgi?id=336512）
  const size = () => {
    const v = g.visualViewport, h = v && Math.abs(v.scale - 1) < .01 ? Math.min(v.height, g.innerHeight) : g.innerHeight, st = document.documentElement.style;
    st.setProperty('--h', h + 'px'); st.setProperty('--vh', h / 100 + 'px'); document.documentElement.classList.toggle('low', h <= 330);
    if (g.scrollX || g.scrollY) g.scrollTo(0, 0);
  };
  const resize = () => { size(); for (const t of [80, 300, 800]) setTimeout(size, t); };
  for (const e of ['resize', 'orientationchange', 'pageshow']) g.addEventListener(e, resize);
  g.visualViewport?.addEventListener('resize', resize); document.addEventListener('visibilitychange', () => document.hidden || resize()); resize();
  g.PWA = {
    mode: () => app || framed || g.Shell.app ? '' : ask ? 'prompt' : ios ? 'ios' : '',   // 空 = 裝咗或者裝唔到，唔使顯示
    async install() { const a = ask; ask = null; if (a) { await a.prompt(); await a.userChoice; } },
  };
  if (!framed && !g.Shell.app && !/\/trial2?\//.test(location.pathname) && 'serviceWorker' in nav && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search))) nav.serviceWorker.register('sw.js').catch(() => { });
  if (app && nav.storage && nav.storage.persist) nav.storage.persist().catch(() => { });   // 裝咗就請瀏覽器唔好清存檔
})(window);
