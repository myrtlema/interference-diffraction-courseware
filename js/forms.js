/* 作答表單：選擇、文字、畫圖、表格、CER；初稿與修訂分開保存；AI 追問區 */
(function () {
  'use strict';
  const { h, IDX, Store, Mode, tOnly, fmtTime, now } = window.IDR;

  const CER_SOURCES = ['真實觀察（實拍、現場示範）', '模型（模擬、示意圖）', '水波類比'];

  /* ── 讀寫欄位 ── */
  function emptyData(q) { const d = {}; q.parts.forEach((p, i) => { d['p' + i] = p.type === 'grid' || p.type === 'table' ? {} : p.type === 'cer' ? { claim: '', evidence: '', reasoning: '', sources: [] } : ''; }); return d; }
  function isComplete(q, d) {
    return q.parts.every((p, i) => {
      const v = d['p' + i];
      switch (p.type) {
        case 'choice': return !!v && !(/^其他：/.test(v) && v.replace(/^其他：/, '').trim() === '');
        case 'text': return !!(v && String(v).trim());
        case 'draw': return !!(v && String(v).trim()) || !!String(d['p' + i + '_text'] || '').trim(); // 畫圖或文字描述擇一
        case 'grid': return p.rows.every(r => p.cols.every(c => v && v[r] && v[r][c.name]));
        case 'table': return p.rows.every(r => p.cols.every(c => v && v[r] && (v[r][c] || '').trim()));
        case 'cer': return v && v.claim.trim() && v.evidence.trim() && v.reasoning.trim() && v.sources.length > 0;
      }
      return true;
    });
  }
  function textOf(q, d) {
    const out = [];
    q.parts.forEach((p, i) => {
      const v = d['p' + i];
      if (p.type === 'draw') {
        const tx = String(d['p' + i + '_text'] || '').trim();
        if (v || tx) out.push((v ? '［畫圖］' : '') + (tx ? '［文字描述］' + tx : ''));
        return;
      }
      if (!v) return;
      if (p.type === 'choice' || p.type === 'text') out.push(v);
      else if (p.type === 'table') for (const r of p.rows) for (const c of p.cols) out.push(`${r}${c}：${(v[r] || {})[c] || ''}`);
      else if (p.type === 'grid') for (const r of p.rows) for (const c of p.cols) out.push(`${r}${c.name}：${(v[r] || {})[c.name] || ''}`);
      else if (p.type === 'cer') out.push(`主張：${v.claim}`, `證據：${v.evidence}（來源：${v.sources.join('、')}）`, `推理：${v.reasoning}`);
    });
    return out.join('\n');
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* ── 畫圖欄 ── */
  function drawField(p, val, onChange, qid) {
    const W = 720, H = p.bg === 'rope3' ? 360 : p.bg === 'film' ? 300 : 200;
    const bg = h('canvas', { width: W, height: H, 'aria-hidden': 'true', style: 'position:absolute;inset:0;pointer-events:none' });
    const cv = h('canvas', { width: W, height: H, role: 'img', 'aria-label': (p.label || '作圖區') + '：用滑鼠、觸控筆或手指畫；也可以在下方改用文字描述' });
    const wrap = h('div', { class: 'draw-wrap' }, bg, cv);
    window.IDRSims && IDRSims.drawBg(bg, p.bg || 'screen');
    const ctx = cv.getContext('2d');
    if (val) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0); im.src = val; }
    let down = false, last = null, tool = 'pen';
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    cv.addEventListener('pointerdown', e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!down) return; const p2 = pos(e);
      ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = '#17202B'; ctx.lineWidth = tool === 'eraser' ? 22 : (p.bg === 'screen' || !p.bg ? 10 : 3); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p2); ctx.stroke(); last = p2;
    });
    const end = () => { if (!down) return; down = false; onChange(isBlank() ? '' : cv.toDataURL('image/png')); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    function isBlank() { const d = ctx.getImageData(0, 0, W, H).data; for (let i = 3; i < d.length; i += 16) if (d[i]) return false; return true; }
    const penB = h('button', { type: 'button', class: 'btn quiet on', onclick: () => { tool = 'pen'; penB.classList.add('on'); erB.classList.remove('on'); } }, '畫筆');
    const erB = h('button', { type: 'button', class: 'btn quiet', onclick: () => { tool = 'eraser'; erB.classList.add('on'); penB.classList.remove('on'); } }, '橡皮擦');
    const tools = h('div', { class: 'draw-tools' }, penB, erB,
      h('button', { type: 'button', class: 'btn quiet', onclick: () => { ctx.clearRect(0, 0, W, H); onChange(''); } }, '全部清除'),
      h('span', { class: 'small muted' }, p.bg === 'screen' || !p.bg ? '深色代表暗，留白代表亮。' : ''));
    return h('div', null, wrap, tools);
  }

  /* ── 題目卡 ── */
  function questionCard(qid, opts) {
    opts = opts || {};
    const q = IDX.q[qid], act = IDX.act[qid];
    if (!q) return h('p', { class: 'status warn' }, '找不到題目 ' + qid);
    const rec = Store.rec;
    const ans = rec ? (rec.answers[qid] || { versions: [] }) : { versions: [] };
    const lastSaved = ans.versions.length ? ans.versions[ans.versions.length - 1].data : null;
    let data = JSON.parse(JSON.stringify((rec && rec.working[qid]) || lastSaved || emptyData(q)));

    const card = h('article', { class: 'q', id: 'q-' + qid + (opts.suffix || ''), 'aria-labelledby': 'ql-' + qid + (opts.suffix || '') });
    const status = h('span', { class: 'status', 'aria-live': 'polite' });
    const saveBtn = h('button', { type: 'button', class: 'btn primary' });
    const reason = h('input', { type: 'text', placeholder: '修訂理由／保留初稿的理由（例如：看了實拍後發現…）', 'aria-label': '修訂理由' });
    const reasonWrap = h('div', { class: 'part', hidden: !ans.versions.length }, h('span', { class: 'lbl' }, '修訂理由／保留初稿的理由'), reason);
    const hist = h('div');
    let aiPanel = null;

    function change() {
      if (!Store.rec) return;
      Store.rec.working[qid] = data; Store.save();
      refresh();
    }
    function refresh() {
      const comp = isComplete(q, data);
      const versions = (Store.rec && Store.rec.answers[qid] || { versions: [] }).versions;
      const first = versions.length === 0;
      saveBtn.textContent = q.gate === 'reveal' && first ? '交出預測' : first ? '儲存初稿' : '儲存修訂';
      if (aiPanel) aiPanel.update(comp);
      if (q.gate === 'reveal' && first && !comp) status.textContent = '全部欄位填完才能交出預測。';
    }

    function save(silent) {
      if (!Store.rec) { window.IDR.askCode(); return false; }
      const A = Store.rec.answers[qid] = Store.rec.answers[qid] || { versions: [] };
      const prev = A.versions.length ? A.versions[A.versions.length - 1].data : null;
      if (prev && same(prev, data)) { if (!silent) { status.textContent = '內容沒有改變，不需要另存修訂。'; } return true; }
      const comp = isComplete(q, data);
      if (q.gate === 'reveal' && !A.versions.length && !comp) { status.textContent = '預測還沒填完：請勾選、作圖（或用文字描述）並寫理由。'; status.classList.add('warn'); return false; }
      A.versions.push({ kind: A.versions.length ? 'revision' : 'draft', data: JSON.parse(JSON.stringify(data)), reason: A.versions.length ? reason.value.trim() : '', complete: comp, time: now() });
      delete Store.rec.working[qid];
      if (q.gate === 'reveal' && comp && !Store.rec.reveals[qid]) {
        Store.rec.reveals[qid] = now(); Store.op('reveal', qid, '交出預測後揭示結果');
        setTimeout(() => document.dispatchEvent(new CustomEvent('idr:reveal', { detail: qid })), 0);
      }
      Store.op(A.versions.length === 1 ? 'save-draft' : 'save-revision', qid);
      Store.save();
      reason.value = ''; reasonWrap.hidden = false; status.classList.remove('warn');
      status.textContent = (A.versions.length === 1 ? (q.gate === 'reveal' ? '預測已交出' : '初稿已儲存') : `修訂 ${A.versions.length - 1} 已儲存`) + '｜' + fmtTime(now()) + (comp ? '' : '（尚有欄位未填）');
      renderHist(); refresh();
      return true;
    }
    saveBtn.addEventListener('click', () => save(false));

    function renderHist() {
      hist.innerHTML = '';
      const versions = (Store.rec && Store.rec.answers[qid] || { versions: [] }).versions;
      if (!versions.length) return;
      hist.append(h('details', { class: 'history' }, h('summary', null, `作答紀錄（${versions.length} 版）`),
        versions.map((v, i) => h('div', { class: 'ver' },
          h('strong', null, i === 0 ? '初稿' : `修訂 ${i}`), `｜${fmtTime(v.time)}${v.reason ? '｜理由：' + v.reason : ''}\n`, textOf(q, v.data),
          q.parts.map((p, j) => p.type === 'draw' && v.data['p' + j] ? h('img', { src: v.data['p' + j], alt: `${q.label} ${i === 0 ? '初稿' : '修訂' + i} 的作圖` }) : null)))));
    }

    /* 欄位 */
    const fields = h('div');
    q.parts.forEach((p, i) => {
      const key = 'p' + i, nm = qid + '-' + i + (opts.suffix || '');
      const part = h('div', { class: 'part' });
      if (p.label) part.append(h('span', { class: 'lbl', id: nm + '-l' }, p.label));
      if (p.type === 'choice') {
        const box = h('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': 'ql-' + qid + (opts.suffix || '') });
        p.options.forEach(o => {
          const other = /^其他/.test(o);
          const cur = data[key] || '';
          const checked = other ? /^其他：/.test(cur) : cur === o;
          const r = h('input', { type: 'radio', name: nm, checked: checked ? true : null });
          const oin = other ? h('input', { type: 'text', 'aria-label': '其他說明', value: checked ? cur.replace(/^其他：/, '') : '' }) : null;
          r.addEventListener('change', () => { data[key] = other ? '其他：' + (oin.value || '') : o; change(); });
          if (oin) oin.addEventListener('input', () => { r.checked = true; data[key] = '其他：' + oin.value; change(); });
          box.append(h('label', null, r, other ? '其他：' : o, oin));
        });
        part.append(box);
      } else if (p.type === 'text') {
        const ta = h('textarea', { rows: p.rows || 2, 'aria-labelledby': p.label ? nm + '-l' : 'ql-' + qid + (opts.suffix || '') });
        ta.value = data[key] || '';
        ta.addEventListener('input', () => { data[key] = ta.value; change(); });
        part.append(ta);
      } else if (p.type === 'draw') {
        part.append(drawField(p, data[key], v => { data[key] = v; change(); }, qid));
        // 不方便畫圖（例如只用鍵盤）時，可改用文字描述，兩者擇一即可
        const alt = h('textarea', { rows: 2, id: nm + '-alt', placeholder: p.bg === 'rope3' ? '例如：同向時重疊處變成兩倍高，之後兩個脈衝各自往原方向走；反向時…' : p.bg === 'film' ? '例如：一路在上表面反射，另一路…' : '例如：中央是亮的，往兩側…' });
        alt.value = data[key + '_text'] || '';
        alt.addEventListener('input', () => { data[key + '_text'] = alt.value; change(); });
        part.append(h('label', { class: 'lbl', for: nm + '-alt', style: 'margin-top:.5rem' }, '不方便畫圖時，可改用文字描述（畫圖或文字擇一即可）'), alt);
      } else if (p.type === 'grid') {
        const tb = h('table', { class: 'grid-q' }, h('tr', null, h('th', null, ''), p.cols.map(c => h('th', null, c.name))));
        p.rows.forEach(r => tb.append(h('tr', null, h('th', null, r), p.cols.map(c => h('td', null, c.options.map(o => {
          const inp = h('input', { type: 'radio', name: nm + r + c.name, checked: (data[key][r] || {})[c.name] === o ? true : null });
          inp.addEventListener('change', () => { data[key][r] = data[key][r] || {}; data[key][r][c.name] = o; change(); });
          return h('label', null, inp, ' ', o);
        }))))));
        part.append(h('div', { class: 'table-scroll' }, tb));
      } else if (p.type === 'table') {
        const tb = h('table', { class: 'grid-q' }, h('tr', null, h('th', null, ''), p.cols.map(c => h('th', null, c))));
        p.rows.forEach(r => tb.append(h('tr', null, h('th', null, r), p.cols.map(c => {
          const ta = h('textarea', { rows: 2, 'aria-label': r + ' ' + c }); ta.value = (data[key][r] || {})[c] || '';
          ta.addEventListener('input', () => { data[key][r] = data[key][r] || {}; data[key][r][c] = ta.value; change(); });
          return h('td', null, ta);
        }))));
        part.append(h('div', { class: 'table-scroll' }, tb));
      } else if (p.type === 'cer') {
        const v = data[key];
        const mk = (k, lab, ph) => { const ta = h('textarea', { rows: 2, placeholder: ph, 'aria-label': lab }); ta.value = v[k]; ta.addEventListener('input', () => { v[k] = ta.value; change(); }); return h('label', null, h('span', { class: 'lbl' }, lab), ta); };
        part.append(h('div', { class: 'cer' },
          mk('claim', '主張（Claim）', '用一句話回答問題'),
          mk('evidence', '證據（Evidence）', '寫出你引用的觀察，越具體越好'),
          h('div', { class: 'src-pick' }, h('span', null, '證據來源：'), CER_SOURCES.map(s => {
            const cb = h('input', { type: 'checkbox', checked: v.sources.includes(s) ? true : null });
            cb.addEventListener('change', () => { v.sources = cb.checked ? [...new Set([...v.sources, s])] : v.sources.filter(x => x !== s); change(); });
            return h('label', null, cb, ' ', s);
          })),
          mk('reasoning', '推理（Reasoning）', '用原理把證據連到主張')));
      }
      fields.append(part);
    });

    card.append(
      h('div', { class: 'q-head' },
        h('span', { class: 'q-label', id: 'ql-' + qid + (opts.suffix || '') }, (act.lesson ? `第${act.lesson}節 ` : '') + q.label),
        h('span', { class: 'q-act' }, `活動${act.order}　${act.name}`),
        q.draft ? h('span', { class: 'badge draft', title: '原學習單未附，題幹由本整合草擬' }, '草擬題，待教師確認') : null,
        q.cer ? h('span', { class: 'badge' }, 'CER') : null),
      opts.note ? h('p', { class: 'small muted' }, opts.note) : null,
      h('p', { class: 'stem' }, q.stem),
      fields,
      reasonWrap,
      h('div', { class: 'q-actions' }, saveBtn, status),
      hist);

    if (q.ai && window.IDRAI) { aiPanel = IDRAI.panel(q, () => data, () => save(true), isComplete, textOf); card.append(aiPanel.el); }

    const to = q.teacher_only;
    if (to) card.append(tOnly(q.draft ? '參考答案（草擬）' : '參考答案與判讀',
      h('p', null, to.answer.text),
      to.errors && to.errors.length ? [h('strong', null, '常見錯誤與引導'), h('ul', null, to.errors.map(e => h('li', null, e.text)))] : null,
      h('p', { class: 'small mono' }, '出處：' + (q.src || (q.derived_from || []).join('；')))));

    renderHist(); refresh();
    if (ans.versions.length) status.textContent = `已儲存 ${ans.versions.length} 版｜最後 ${fmtTime(ans.versions[ans.versions.length - 1].time)}` + (rec && rec.working[qid] ? '（有尚未儲存的修改，已暫存）' : '');
    else if (rec && rec.working[qid]) status.textContent = '有尚未儲存的作答，已暫存在這台電腦。';
    return card;
  }

  window.IDRForms = { questionCard, isComplete, textOf, emptyData };
})();
