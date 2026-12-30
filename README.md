# 魔王之塔

類似貓咪大戰爭嘅網頁塔防：你係魔王，派魔塔風魔物擋住一波波冒險者，最後一波係勇者。24 層、10 種魔物（Lv10、Lv20 進化）、4 個魔王技能。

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
| `assets/` | 圖（Codex imagegen 生成） |

改完數值行 `node tools/sim.mjs 5`，會用 bot 打足 24 層五轉，列出每層要試幾多次。

改完排版行 `node tools/test-layout.mjs`，會用真 Chrome 逐個手機尺寸同語言檢查啲掣有冇走位（加資料夾名可以出埋截圖）。

加或者改文字之後行 `node tools/check-i18n.mjs`，會搵漏譯同寫死嘅中文。加新語言就喺 `js/lang/` 加一個檔，再加入 `i18n.js` 嘅 `order` 同 `index.html`。

## Deploy

係 PWA：`tools/stage.mjs` 會砌 `_site/`，自動填好 `sw.js` 嘅檔案清單同版本。跟住行 `node tools/test-pwa.mjs` 會用真 Chrome 測安裝、斷網同更新。更新後要開多一次先見到新版。

push 去 `main` 就會自動更新 GitHub Pages。
