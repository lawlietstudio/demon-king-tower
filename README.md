# 魔王之塔

類似貓咪大戰爭嘅網頁塔防：你係魔王，派魔塔風魔物擋住一波波冒險者，最後一波係勇者。7 章 56 層、7 位勇者、10 種魔物（Lv10、Lv20 進化）、4 個魔王技能，每章有劇情插圖，全部三星有真結局，仲有角色圖鑑。

份量照每日玩約一個鐘、七日爆機去調（×1 速約 7 個鐘），但冇任何時間鎖，想一口氣肝完都得。

## 開始

網上玩：https://lawlietstudio.github.io/demon-king-tower/

或者直接雙擊 `index.html`，唔使安裝。進度存喺瀏覽器。

## 操作

撳卡出兵、撳圓掣放技能。鍵盤：`1`–`0` 出兵，`Q W E R` 技能，`F` 魔力爐，`N` 叫下一波，`A` 開關自動戰鬥，空白鍵暫停。

勇者頭上嗌招就係蓄力，用「魔王咆哮」或者「滅世魔雷」可以打斷。

## 改嘢

| 檔案 | 內容 |
|---|---|
| `js/data.js` | 兵種、敵人、勇者、關卡、升級價錢，所有數值 |
| `js/battle.js` | 戰鬥引擎，唔掂畫面 |
| `js/auto.js` | 自動戰鬥，模擬器都用佢 |
| `js/i18n.js`、`js/lang/` | 介面文字同譯本；繁中關卡同兵種文字喺 `data.js` |
| `js/render.js` | 畫面、特效、音效 |
| `js/main.js` | 介面、存檔 |
| `assets/` | 圖（Codex imagegen 生成）；`st_*`、`end_*` 係劇情插圖，`key_*` 係封面 |

改完數值行 `node tools/sim.mjs 2`，會用 bot 由頭打到尾兩轉，列出每章（每日）要幾多分鐘、幾多場；`node tools/sim.mjs 2 1 v` 睇埋逐層。

橫向同直向係兩套版面，喺 `css/style.css` 尾段：`orientation:landscape` 係橫向，`max-height:500px` 係橫向手機。

改完排版行 `node tools/test-layout.mjs`，會用真 Chrome 逐個手機尺寸同語言檢查啲掣有冇走位（加資料夾名可以出埋截圖）。

加或者改文字之後行 `node tools/check-i18n.mjs`，會搵漏譯同寫死嘅中文。加新語言就喺 `js/lang/` 加一個檔，再加入 `i18n.js` 嘅 `order` 同 `index.html`。

## 字體

`fonts/` 係縮細咗、淨係包遊戲用到嘅字（OFL 授權）。改咗文字之後行 `python tools/fonts.py` 檢查有冇漏字；有漏就由 [google/fonts](https://github.com/google/fonts) 下載原裝字體，再行 `python tools/fonts.py <字體資料夾>`。

## App Store 版

用 Capacitor 9 包住同一份遊戲，要 Node 24。`npm ci && npm run app` 會砌 `www/` 再同步去 `ios/`；有 Mac 就 `npm run open` 用 Xcode 27 開。冇 Mac 都得，GitHub Actions 嘅「iOS app」會喺雲端編譯同截圖。

打賞喺 `js/shell.js`（商店）同 `js/data.js` 嘅 `TIPS`（內容）。`node tools/test-app.mjs` 用假商店測購買、還原、退款、存檔備份同瀏海位置。

### 打賞開關

1.0 係免費版，冇打賞。`capacitor.config.json` 嘅 `includePlugins` 冇列 `@capgo/native-purchases`，所以唔會包內購插件同禮物圖，遊戲亦會自動收埋打賞。想開返就加返佢入去，行 `npm run app`，再換返 `appstore/store-text.md` 最尾嗰段文字。測打賞用 `node tools/stage.mjs --app --tips && node tools/test-app.mjs`。

### 上架步驟

1. 加入 Apple Developer Program，喺 App Store Connect 簽好 Paid Apps 協議，填好銀行同稅務資料。未搞掂之前，商店唔會回傳價錢。
2. 登記 Bundle ID `com.lawlietstudio.demonkingtower`，開返個 app。想改 ID 就要喺第一次上傳之前改（`capacitor.config.json` 同 Xcode 專案）。
3. 開三個 **Non-Consumable** 內購，ID 要一模一樣：

   | Product ID | 建議價錢 | 禮物 |
   |---|---|---|
   | `demonkingtower.tip.milktea` | US$0.99 | 插圖 |
   | `demonkingtower.tip.chicken` | US$2.99 | 浴袍魔王 + 插圖 |
   | `demonkingtower.tip.bathtub` | US$6.99 | 純金魔王 + 插圖 |

   第一次送審，要喺 app 版本頁面揀埋三個內購一齊送。
4. 私隱政策同支援網址：`https://lawlietstudio.github.io/demon-king-tower/privacy.html`。App Privacy 揀「Data Not Collected」。
5. 冇 Mac 上傳：喺 App Store Connect 開一條 Admin 權限嘅 API key，喺 GitHub repo 設定 secrets `ASC_KEY_ID`、`ASC_ISSUER_ID`、`ASC_KEY_P8`（成個 .p8 內容）、`APPLE_TEAM_ID`，再手動行「iOS app」並剔 upload。
6. 用 TestFlight 同 Sandbox 帳戶試買、還原，先好送審。

有 Mac 嘅話，可以喺 Xcode scheme 揀 `ios/App/Tips.storekit`，唔使開商店都試到購買。

## Deploy

係 PWA：`tools/stage.mjs` 會砌 `_site/`，自動填好 `sw.js` 嘅檔案清單同版本。跟住行 `node tools/test-pwa.mjs` 會用真 Chrome 測安裝、斷網同更新。更新後要開多一次先見到新版。

push 去 `main` 就會自動更新 GitHub Pages。

試玩版：https://lawlietstudio.github.io/demon-king-tower/trial/ 由 `version3` 砌，https://lawlietstudio.github.io/demon-king-tower/trial2/ 由 `version4` 砌（加 `?gm` 全部解鎖）。推咗之後要行 `gh workflow run pages.yml` 先會更新。
