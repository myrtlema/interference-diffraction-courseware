#!/usr/bin/env python3
"""交叉一致性檢查：題號、素材編號、節次在各資料檔之間是否對得上；實拍是否都有作者與授權。"""
import json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent / 'content'
J = {f.stem: json.loads(f.read_text(encoding='utf-8')) for f in R.glob('*.json')}
issues, info = [], []
Q = {}
for ws in J['worksheets']['worksheets']:
    for a in ws.get('activities', []):
        for q in a['questions']:
            Q[q['id']] = ws['lesson']
            if not q['id'].startswith(f"L{ws['lesson']}-"): issues.append(f"題號 {q['id']} 的節次前綴與所屬第{ws['lesson']}節不符")
A = {a['id']: a for a in J['assets']['items']}
render = J['layout']['asset_render']
placed_q, placed_a = [], []
for n, segs in J['layout']['lessons'].items():
    L = next(l for l in J['lessons']['lessons'] if str(l['lesson']) == n)
    if len(segs) != len(L['segments']): issues.append(f"第{n}節 layout 段數 {len(segs)} 與教案時間表 {len(L['segments'])} 不符")
    for sg in segs:
        for b in sg['blocks']:
            if b['t'] in ('q', 'revise'):
                placed_q.append(b['id'])
                if b['id'] not in Q: issues.append(f"layout 第{n}節引用不存在的題號 {b['id']}")
                elif b['t'] == 'q' and str(Q[b['id']]) != n: issues.append(f"{b['id']} 放在第{n}節，但屬於第{Q[b['id']]}節")
            if b['t'] == 'asset' or b['t'] in ('compare', 'gallery'):
                for i in ([b['id']] if b['t'] == 'asset' else b['ids']):
                    placed_a.append(i)
                    if i not in A: issues.append(f"layout 引用不存在的素材 {i}")
                    elif A[i]['lesson'] not in (0, int(n)): info.append(f"{i}（07A 標第{A[i]['lesson']}節）也用在第{n}節：{b.get('title', '')}")
            if 'gate' in b and b['gate'] not in Q: issues.append(f"揭示閘門指向不存在的題號 {b['gate']}")
            if b['t'] == 'core' and b['id'] not in {c['id'] for c in J['core_questions']['cards']}: issues.append(f"核心題 {b['id']} 不存在")
            if b['t'] == 'core':
                c = next(c for c in J['core_questions']['cards'] if c['id'] == b['id'])
                if str(c['lesson']) != n: issues.append(f"核心題 {c['id']} 屬第{c['lesson']}節卻放在第{n}節")
for q in Q:
    if q not in placed_q: issues.append(f"題號 {q} 沒有放在任何一節")
for l in J['lessons']['lessons']:
    for s in l['segments']:
        for q in s.get('questions', []):
            if q not in Q: issues.append(f"教案第{l['lesson']}節時間表引用不存在的題號 {q}")
for d in J['difficulties']['quick']:
    for q in d.get('questions', []):
        if q not in Q: issues.append(f"學習困難 {d['id']} 引用不存在的題號 {q}")
for q, r in J['ai_rules']['questions'].items():
    if q not in Q: issues.append(f"AI 規則引用不存在的題號 {q}")
    for e in r['errors']:
        if e not in J['ai_rules']['errors']: issues.append(f"AI 規則 {q} 引用不存在的錯誤類型 {e}")
ai_q = {q['id'] for ws in J['worksheets']['worksheets'] for a in ws.get('activities', []) for q in a['questions'] if q.get('ai')}
for q in ai_q - set(J['ai_rules']['questions']): issues.append(f"{q} 開了 AI 追問但沒有規則")
for i, a in A.items():
    if i.startswith(('IMG', 'SIM')):
        r = render.get(i)
        if not r: issues.append(f"素材 {i} 沒有呈現設定")
        elif i not in placed_a and not r.get('same') and not r.get('placed') and r.get('web') is not False and not any(i in (render[g].get('gallery') or []) for g in render if not g.startswith('_')):
            issues.append(f"素材 {i} 沒有放在任何一節")
        if '真實觀察' in a['kind'] and (not a.get('author') or not a.get('license')): issues.append(f"實拍 {i} 缺作者或授權")
        if '真實觀察' in a['kind'] and r and r.get('photo') and not a.get('url') and not r.get('gallery'): info.append(f"實拍 {i} 沒有來源網址（07A 原本就沒列）")
for c in J['core_questions']['cards']:
    if c['node'] not in {n['id'] for n in J['nodes']['nodes']}: issues.append(f"核心題 {c['id']} 的節點 {c['node']} 不存在")
print('問題', len(issues)); [print(' -', x) for x in issues]
print('提示', len(info)); [print(' -', x) for x in info]
