#!/usr/bin/env python3
"""逐句覆蓋檢查：把 _source/*.md 切成句子，扣掉範本提示，逐句比對網站全文（學生版＋教師版）。

網站全文來自 tools/_site_text/*.json（在教師模式下逐頁執行 tools/dump_text.js 匯出）。
比對規則：
  1. 正規化（NFKC、去空白與標點符號、轉小寫）後，句子整句出現在網站全文 → 「原句」。
  2. 否則把句子依逗號、頓號、冒號等切成子句，長度 ≥4 的子句全部出現 → 「改排」（內容都在，只是拆欄或換順序）。
  3. 其餘 → 「遺漏」。
  正規化後少於 6 個字的片段視為欄位標籤（例如「單元名稱」），不計入分母，另列數量。
  不適合放上網站的句子列在 EXCLUDE（附理由），從分母扣除並另外列出。
用法：python3 tools/coverage.py  → 產生 COVERAGE.md
"""
import html, json, pathlib, re, unicodedata, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / '_source'
SITE = ROOT / 'tools' / '_site_text'

# 範本提示：句中含這些片段就把片段去掉，剩下不足 6 字即視為提示
HINTS = ['灰字為填寫提示，黑字為示範內容', '灰字為填寫提示', '黑字為示範內容', '每個節點填一份', '請直接撰寫學生可閱讀的文字', '欄位可隨內容延伸', '知識節點正文填寫表',
         '教師填寫用', '淺灰提示可於完稿時刪除', '先完成總覽，再依活動複製第二頁', '依取得資訊與形成解釋的順序填寫', '可自行增刪活動', '活動內容填寫表',
         '每個活動填一份', '學生版使用前，移除淺灰提示及下方兩個教師專用欄', '先規劃全單元，再逐題複製題目卡', '核心教學題目卡', '每題填一張',
         '答案要素、常見迷思及成功規準供教師判讀，提供學生時請移除', '本頁填前測', '本頁填後測', '交叉格只填題號', '每題依主要作答需求歸類一次',
         '依自然科學領域課綱「科學認知」六層次設欄', '未涵蓋的交叉格填「—」', '不必每層均有題', '填寫提醒', '占分比＝該列配分÷該份評量總分×100%', '可增刪內容列',
         '由實際命題及審題教師填寫姓名與確認日期', '依原清單精簡欄位，保留既有素材編號、檔案位置、教學用途與來源', '本表不含需求腳本及公版',
         '每張圖片填一份', '可用文字、手繪或貼圖表達', '大型草圖填於下一頁', '可手繪、貼草圖照片或電腦繪圖', '標出物件位置、文字、比較關係與箭頭含義', '以下為構圖示範',
         '每個鏡頭填一列，可增刪', '畫面欄可手繪或貼圖，每列約4公分，可再加高', '以鏡號對應旁白與動作', '接續前頁鏡號', '畫面欄可手繪或貼圖，並與旁白、動作逐列對照',
         '每個模擬填一份', '操作表每列一項功能', '參數分為程式固定與學生可調', '介面可畫圖或貼圖', '程式固定：寫入程式、學生不能更改', '學生可調：列出控制項、預設值、單位、範圍與步進',
         '操作表對應上頁參數', '下方可手繪或貼圖，標出顯示區、控制項與回饋位置', '每項困難可複製本頁', '（可扣課綱代碼）', '填寫範例', '填寫示範', '填寫示例',
         '點選檔案名稱可開啟來源', '示範一個活動；', '素材對照前頁，畫面草圖見次頁。', '□通過 □待修', '隨堂測驗加註節次。', '對應圖片：同向與反向脈衝完全重疊比較圖。',
         '多模態呈現 容易誤解處', '波的疊加圖片輸出示意圖', '波的疊加動畫影片分鏡續頁', '模擬操作與介面示意', '模擬介面輸出示意圖', '參數設定與操作回饋']

# 只在「整句就是它」或「句首是它」時才算提示的短詞（避免誤刪正文中的同樣字眼）
HINTS_WHOLE = ['命題教師', '審題教師', '日期：', '姓名／日期', '實測結果', '教師確認', '工程師確認']

# 不適合放上網站的句子（從分母扣除），以子字串比對原句
EXCLUDE = {
    '同向與反向脈衝完全重疊比较。': '07B 內嵌圖的替代文字含簡體字「比较」；網站的替代文字改為「比較」，其餘文字相同。',
}


def norm(s):
    s = unicodedata.normalize('NFKC', html.unescape(s)).lower()
    return ''.join(ch for ch in s if not unicodedata.category(ch)[0] in 'PSZC')


def md_to_lines(text):
    urls = [html.unescape(u) for u in re.findall(r'https?://[^\s)"\]<>]+', text)]
    t = re.sub(r'<img[^>]*alt="([^"]*)"[^>]*>', r'\n\1\n', text)
    t = re.sub(r'<a href="([^"]*)">', ' ', t)
    t = re.sub(r'<br\s*/?>|</p>|</td>|</th>|</tr>|<p>', '\n', t)
    t = re.sub(r'<[^>]+>', '', t)
    t = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', t)
    t = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', t)
    t = re.sub(r'\{[^}]*\}', '', t)
    t = t.replace('**', '').replace('\\', '')
    lines = []
    for ln in t.split('\n'):
        ln = re.sub(r'^\s*#+\s*', '', ln)
        for cell in ln.split('|'):
            cell = cell.strip()
            if cell and not re.fullmatch(r'[-:\s]+', cell):
                lines.append(cell)
    return lines, urls


def sentences(lines):
    out = []
    for ln in lines:
        for part in re.split(r'(?<=[。？！；])|　', ln):
            part = part.strip()
            if part:
                out.append(part)
    return out


def strip_hints(s):
    s = re.sub(r'^[一二三四五六七八九十]+\s+', '', s)  # 章節編號「一 」「二 」
    for hw in HINTS_WHOLE:
        if s.startswith(hw):
            return ''
    s = re.sub(r'提示：[^。]*', '', s)
    for hnt in HINTS:
        s = s.replace(hnt, '')
    return s


def load_site():
    texts, hrefs = [], set()
    for f in sorted(SITE.glob('*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        texts.append(d['text']); texts.extend(d.get('attrs', []))
        hrefs.update(urllib.parse.unquote(h).rstrip('/') for h in d.get('hrefs', []))
    return norm('\n'.join(texts)), hrefs


def main():
    corpus, hrefs = load_site()
    report, total = [], {'sent': 0, 'exact': 0, 'reform': 0, 'miss': 0}
    for f in sorted(SRC.glob('*.md')):
        lines, urls = md_to_lines(f.read_text(encoding='utf-8'))
        res = {'short_found': 0, 'short_miss': [], 'exact': 0, 'reform': 0, 'reform_list': [], 'miss': [], 'hint': 0, 'label': 0, 'excluded': []}
        seen = set()
        for s in sentences(lines):
            raw = s
            s2 = strip_hints(s)
            if norm(s2) != norm(re.sub(r'^[一二三四五六七八九十]+\s+', '', raw)) and len(norm(s2)) < 6:
                res['hint'] += 1; continue
            n = norm(s2)
            if not n:
                continue  # 只有符號（例如「—」「□」）
            if len(n) < 6:
                res['label'] += 1
                if n and n in corpus: res['short_found'] += 1
                elif n: res['short_miss'].append(raw)
                continue
            if n in seen:
                continue
            seen.add(n)
            ex = next((why for k, why in EXCLUDE.items() if k in raw), None)
            if ex:
                res['excluded'].append((raw, ex)); continue
            if n in corpus:
                res['exact'] += 1; continue
            clauses = [norm(c) for c in re.split(r'[，、：:；。？！（）()「」『』／/｜|→＝=＋+\s]', s2)]
            clauses = [c for c in clauses if len(c) >= 4]
            if clauses and all(c in corpus for c in clauses):
                res['reform'] += 1; res['reform_list'].append(raw)
            else:
                res['miss'].append(raw)
        bad_urls = [u for u in dict.fromkeys(urllib.parse.unquote(u).rstrip('/') for u in urls) if u not in hrefs and not any(u in h or h in u for h in hrefs)]
        n_sent = res['exact'] + res['reform'] + len(res['miss'])
        report.append((f.stem, n_sent, res, bad_urls))
        total['sent'] += n_sent; total['exact'] += res['exact']; total['reform'] += res['reform']; total['miss'] += len(res['miss'])

    out = ['# COVERAGE：逐句覆蓋檢查', '',
           '由 `tools/coverage.py` 產生。比對對象是網站在教師模式下的全文（學生版內容加教師欄位），含替代文字與連結；網站全文由 `tools/dump_text.js` 逐頁匯出到 `tools/_site_text/`。',
           '', '「原句」＝整句原文出現在網站；「改排」＝句子拆成子句後每一段都出現（拆欄、換行或調整順序）；「遺漏」＝找不到。範本提示與少於 6 字的短片段（欄位標籤、題號、配分、百分比）不計入覆蓋率；短片段另外統計「在網站出現」的比例，未出現的逐一列在下方。', '',
           '| 檔案 | 計入句數 | 原句 | 改排 | 遺漏 | 覆蓋率 | 扣除：範本提示／短片段／不適合 | 短片段在網站出現 | 連結未出現 |', '|---|---|---|---|---|---|---|---|---|']
    for stem, n, r, bu in report:
        cov = 100.0 * (r['exact'] + r['reform']) / n if n else 100.0
        out.append(f"| {stem} | {n} | {r['exact']} | {r['reform']} | {len(r['miss'])} | {cov:.1f}% | {r['hint']}／{r['label']}／{len(r['excluded'])} | {r['short_found']}/{r['label']} | {len(bu)} |")
    tc = 100.0 * (total['exact'] + total['reform']) / total['sent']
    out += [f"| **合計** | {total['sent']} | {total['exact']} | {total['reform']} | {total['miss']} | **{tc:.1f}%** | | | |", '']
    for stem, n, r, bu in report:
        if r['miss'] or bu or r['excluded'] or r['reform_list'] or r['short_miss']:
            out.append(f'## {stem}')
            for s in r['miss']:
                out.append(f'- 遺漏：{s}')
            for u in bu:
                out.append(f'- 連結未出現：{u}')
            for s in r['reform_list']:
                out.append(f'- 改排（內容都在，拆開呈現）：{s}')
            for s in r['short_miss']:
                out.append(f'- 短片段未出現（欄位標籤或空白格，非內容句）：{s}')
            for s, why in r['excluded']:
                out.append(f'- 不適合放（{why}）：{s}')
            out.append('')
    (ROOT / 'COVERAGE.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
    print(f"total {total}  coverage {tc:.1f}%")
    for stem, n, r, bu in report:
        print(stem, n, r['exact'], r['reform'], len(r['miss']), len(bu))


if __name__ == '__main__':
    main()
