# 將字體縮到淨係遊戲用到嘅字，砌 fonts/。改咗文字之後要行：python tools/fonts.py <原裝字體資料夾>
# 冇俾資料夾就淨係檢查有冇漏字。原裝字體：github.com/google/fonts（OFL）。要 pip install fonttools brotli
import io, re, sys, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / 'fonts'
FACES = {  # 語言: [(檔名, CSS 名, 原裝檔, 粗幼)]
    'zh-Hant': [('body-tc', 'Noto Sans TC', 'NotoSansTC', 1), ('disp-tc', 'WDXL Lubrifont TC', 'WDXLLubrifontTC', 0)],
    'zh-Hans': [('body-sc', 'Noto Sans SC', 'NotoSansSC', 1), ('disp-sc', 'WDXL Lubrifont SC', 'WDXLLubrifontSC', 0)],
    'ja': [('body-ja', 'Noto Sans JP', 'NotoSansJP', 1), ('disp-ja', 'WDXL Lubrifont JP N', 'WDXLLubrifontJPN', 0)],
    'ko': [('body-ko', 'Noto Sans KR', 'NotoSansKR', 1), ('disp-ko', 'Black Han Sans', 'BlackHanSans', 0)],
    'es': [], 'fr': [],   # 同英文用同一套字體
    'en': [('body-en', 'Noto Sans', 'NotoSans', 1)],
}
read = lambda p: (ROOT / p).read_text('utf8')
ascii_ = ''.join(map(chr, range(32, 127))) + '×★→…—·£€¥₩₹₫฿₱₽₺'
text = {k: ascii_ + (read('js/data.js') + read('js/i18n.js') + read('index.html') if k == 'zh-Hant' else read(f'js/lang/{k}.js')) + read(f'js/lang2/{k}.js') for k in FACES}
names = ''.join(re.findall(r"name: '([^']+)', tag", read('js/i18n.js') + ''.join(read(f'js/lang/{k}.js') for k in FACES if k != 'zh-Hant')))
want = {}
for k, fs in FACES.items():
    for f in fs: want[f[0]] = set(text[k] + names)
want['body-en'] |= set(text['es'] + text['fr'] + '\u202f'); want['disp-tc'] |= set(text['es'] + text['fr'] + '\u202f')
want['disp-tc'] |= set(text['en'])   # 英文標題都用呢隻
from fontTools.ttLib import TTFont
if len(sys.argv) > 1:
    from fontTools import subset
    from fontTools.varLib import instancer
    OUT.mkdir(exist_ok=True); css, missing = [], {}
    for k, fs in FACES.items():
        for f, family, src, var in fs:
            font = TTFont(pathlib.Path(sys.argv[1]) / f'{src}.ttf')
            missing[f] = ''.join(sorted(c for c in want[f] - set(map(chr, font.getBestCmap())) if c > ' '))
            o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'locl', 'palt', 'ccmp', 'mark']
            s = subset.Subsetter(o); s.populate(text=''.join(want[f])); s.subset(font)
            if var:   # 縮細咗先收窄粗幼，快好多
                tmp = io.BytesIO(); font.flavor = None; font.save(tmp); tmp.seek(0)
                font = instancer.instantiateVariableFont(TTFont(tmp), {'wght': (500, 900), **({'wdth': 100} if src == 'NotoSans' else {})})
            subset.save_font(font, str(OUT / f'{f}.woff2'), o)
            css.append(f'@font-face{{font-family:"{family}";src:url({f}.woff2) format("woff2");font-weight:{"500 900" if var else "400"};font-display:swap}}')
    (OUT / 'fonts.css').write_text('/* tools/fonts.py 生成 */\n' + '\n'.join(css) + '\n', 'utf8', newline='\n')
    (OUT / 'missing.json').write_text(json.dumps(missing, ensure_ascii=False, indent=1), 'utf8', newline='\n')   # 原裝字體本身冇嘅字，用系統字體頂上
known = json.loads(read('fonts/missing.json')); bad = 0
for f, chars in want.items():
    lost = {c for c in chars - set(map(chr, TTFont(OUT / f'{f}.woff2').getBestCmap())) if c > ' '} - set(known[f])
    if lost: bad = 1; print(f, 'missing', ''.join(sorted(lost)))
print('fonts need rebuilding' if bad else 'OK: fonts cover all text'); sys.exit(bad)
