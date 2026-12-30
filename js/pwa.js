// 註冊離線快取同處理安裝。本機開發唔註冊（加 ?sw 先會），費事食舊檔。
(function (g) {
  let ask = null;
  const nav = navigator, app = g.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  let framed = true; try { framed = g.self !== g.top; } catch { }
  g.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  g.addEventListener('appinstalled', () => { ask = null; });
  g.PWA = {
    mode: () => app || framed ? '' : ask ? 'prompt' : ios ? 'ios' : '',   // 空 = 裝咗或者裝唔到，唔使顯示
    async install() { const a = ask; ask = null; if (a) { await a.prompt(); await a.userChoice; } },
  };
  if (!framed && 'serviceWorker' in nav && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search))) nav.serviceWorker.register('sw.js').catch(() => { });
  if (app && nav.storage && nav.storage.persist) nav.storage.persist().catch(() => { });   // 裝咗就請瀏覽器唔好清存檔
})(window);
