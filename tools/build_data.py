#!/usr/bin/env python3
"""把 content/*.json 打包成 js/data.js（file:// 無法 fetch，所以包成全域變數）。
換單元時：改 content/*.json → 執行 python3 tools/build_data.py。"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
data = {}
for f in sorted((root / 'content').glob('*.json')):
    data[f.stem] = json.loads(f.read_text(encoding='utf-8'))
out = root / 'js' / 'data.js'
out.write_text('// 自動產生，勿手改。來源：content/*.json\nwindow.UNIT_DATA = ' +
               json.dumps(data, ensure_ascii=False) + ';\n', encoding='utf-8')
print('wrote', out, len(data), 'files')
