# 魔王之塔

類似貓咪大戰爭嘅網頁塔防：你係魔王，派魔塔風魔物擋住一波波冒險者，最後一波係勇者。第一部 7 章 56 層、7 位勇者、10 種魔物（Lv10、Lv20 進化）、4 個魔王技能，每章有劇情插圖，全部三星有真結局，仲有角色圖鑑。

份量照每日玩約一個鐘、七日爆機去調（×1 速約 7 個鐘），但冇任何時間鎖，想一口氣肝完都得。

## 第二部之後（`version4` branch）

- 目標係 30 日份量，一樣冇時間鎖。Version 1 備份喺 `version1` branch。
- 戰鬥中唔使再升魔力爐：100 秒內自己燒到最旺（`js/battle.js` 嘅 `step`）。
- 第二部「反攻人間」第 8 至 15 章（64 關）、發夢模式 14 個夢（112 關，每個夢一條怪規則），最終章要發晒所有夢先開。文字喺 `js/lang2/`。
- 第二部有 5 種新魔物，解鎖咗就全部出得戰。
- 難度：`data.js` 嘅 `HARD` 逐段倍率，由 `node tools/calib.mjs` 校出嚟；打過 200 秒會「加時」。
- 測試：`node tools/test-damage.mjs`（傷害排名對數）、`node tools/test-story.mjs`、`node tools/test-rules.mjs <資料夾> <0-3>`。
- 招式：`data.js` 嘅 `MOVES`（冷卻、倍率、範圍），效果喺 `battle.js` 嘅 `move`，畫面喺 `render.js` 嘅 `move`，名喺 `js/lang2/`。普通攻擊嘅樣喺 `LOOK`。出招圖係 `assets/<名>_atk.webp`，頭要同企定嗰張一樣大。`node tools/shot-moves.mjs <資料夾> slime,bat` 用慢鏡截圖。
- 自動：開住嗰陣撳兵卡就轉數字，`save.prio` 每種兵 0 至 3（冇寫當 2），0 唔出，數字大先出，`js/auto.js` 用。預設行為影響難度校準，改咗要重新行 `calib.mjs`。
- 五階：`data.js` 嘅 `STAGES`，圖係 `u_<名>_1` 至 `_4`（加 `_atk` 係出招），第四、五階名喺 `js/lang2/` 嘅 `evo`。
- 平衡：`node tools/balance.mjs` 量每隻單打幾強，`duo` 量配搭，`tune` 計要乘幾多。`node tools/upgrade.mjs 9 42 dream` 量同一筆魂升邊樣最抵。
- GM：試玩網址加 `?gm`，全部解鎖，設定入面可以較等級，獨立存檔。
- 試玩：網址加 `?trial`，用獨立存檔，一開就去到第二部。`START=trial node tools/sim.mjs 3 1 v` 淨係模擬新內容。

## 開始

網上玩：https://lawlietstudio.github.io/demon-king-tower/

或者直接雙擊 `index.html`，唔使安裝。進度存喺瀏覽器。

## 操作

撳卡出兵、撳圓掣放技能。鍵盤：`1`–`0` 出兵，`Q W E R` 技能，`N` 叫下一波，`A` 開關自動戰鬥，空白鍵暫停。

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
