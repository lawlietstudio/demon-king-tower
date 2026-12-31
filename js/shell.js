// App Store 版（Capacitor）先有嘅嘢：打賞同存檔備份。網頁版冇 Capacitor，全部自動收埋。
(function (g) {
  const C = g.Capacitor, app = !!(C && C.isNativePlatform && C.isNativePlatform()), KEY = 'demon-king-tower-v1', OWN = 'demon-king-tower-tips';
  if (app) document.documentElement.classList.add('native');
  const tips = app && C.isPluginAvailable('NativePurchases'), Pref = app && C.registerPlugin('Preferences'), Buy = tips && C.registerPlugin('NativePurchases'), T = g.DATA.TIPS;
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const S = g.Shell = { app, tips, owned: [], prices: {}, change() { }, save(json) { if (app) Pref.set({ key: KEY, value: json }).catch(() => { }); } };
  if (!app) return;
  // iOS 空間唔夠嗰陣可能清走 localStorage，所以存檔會抄多份入系統；localStorage 冇咗就攞返嚟
  if (!read(KEY)) Pref.get({ key: KEY }).then(({ value }) => { if (value) { localStorage.setItem(KEY, value); location.reload(); } }).catch(() => { });

  if (!tips) return;   // 冇包內購插件（capacitor.config.json 嘅 includePlugins）就係免費版，冇打賞
  // 已買嘅以 App Store 為準（退款會收返）；問唔到就用上次嘅答案，離線都有得着
  try { S.owned = JSON.parse(read(OWN)) || []; } catch { }
  const set = ids => { S.owned = T.filter(x => ids.includes(x.pid)).map(x => x.id); try { localStorage.setItem(OWN, JSON.stringify(S.owned)); } catch { } S.change(); };
  S.sync = async () => { const { purchases } = await Buy.getPurchases({ onlyCurrentEntitlements: true }); set(purchases.map(p => p.productIdentifier)); };
  S.load = async () => { const { products } = await Buy.getProducts({ productIdentifiers: T.map(x => x.pid), productType: 'inapp' }); for (const p of products) S.prices[p.identifier] = p.priceString; return products.length > 0; };
  // 回傳 'ok'、'wait'（等屋企人批准）、'cancel' 或者 'fail'
  S.buy = async x => {
    try { const r = await Buy.purchaseProduct({ productIdentifier: x.pid, productType: 'inapp', quantity: 1 }); set([...T.filter(t => S.owned.includes(t.id)).map(t => t.pid), r.productIdentifier]); return S.owned.includes(x.id) ? 'ok' : 'fail'; }
    catch (e) { const m = String(e && e.message); return /cancel/i.test(m) ? 'cancel' : /pending/i.test(m) ? 'wait' : 'fail'; }
  };
  S.restore = async () => { await Buy.restorePurchases(); await S.sync(); return S.owned.length; };
  Buy.addListener('transactionUpdated', () => S.sync().catch(() => { }));   // 遲咗批准、其他裝置買咗、退款
  S.sync().catch(() => { });
})(window);
