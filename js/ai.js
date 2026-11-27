/* AI 追問：預設用離線規則（依 10 的 L1→L2→L3 階梯）；可在 config.js 開啟真實 AI。
   原則：一次一個問題、最多三句、不給答案；同一錯誤連續兩層提示後仍在，就轉老師。 */
(function () {
  'use strict';
  const { h, D, CFG, IDX, Store, Mode, tOnly, now, fmtTime } = window.IDR;
  const R = D.ai_rules;

  function ladder(errId, qid) {
    const e = R.errors[errId];
    if (e.ladder_from) return IDX.ladder[errId].levels;
    if (errId === 'E-missing') {
      const qr = R.questions[qid] || {};
      return e.levels.map(l => Object.assign({}, l, { prompt: l.level === 'L2' ? qr.l2 : l.level === 'L3' ? qr.l3 : l.prompt }));
    }
    return e.levels;
  }

  function detect(q, data, text) {
    const qr = R.questions[q.id]; if (!qr) return null;
    for (const eid of qr.errors) {
      const e = R.errors[eid];
      if (e.check === 'L2-Q4-grid') {
        const g = data.p0 || {};
        const want = { 'B亮紋': { 相位: '同相', 干涉: '建設性', 光強: '較強' }, 'D暗紋': { 相位: '反相', 干涉: '破壞性', 光強: '理想下為零' } };
        for (const r in want) for (const c in want[r]) if ((g[r] || {})[c] && g[r][c] !== want[r][c]) return eid;
        continue;
      }
      if (e.match && e.match.some(k => text.includes(k))) return eid;
    }
    if (qr.require && qr.require.some(group => !group.some(k => text.includes(k)))) return 'E-missing';
    return null;
  }

  /* 規則引擎：回傳 {text, level, err, kind} */
  function rulesNext(q, data, text, userMsg) {
    const st = Store.rec.ai[q.id] = Store.rec.ai[q.id] || { err: null, level: 0, stuck: 0, gaveL3: false, handoff: false, history: [] };
    const lesson = String(IDX.act[q.id].lesson);
    if (userMsg && R.answer_request.match.some(k => userMsg.includes(k)))
      return { text: (R.answer_request.reply_by_lesson || {})[lesson] || R.answer_request.reply, level: '—', err: 'answer-request', kind: 'redirect' };
    if (st.handoff) return { text: R.handoff, level: '—', err: st.err, kind: 'stop' };
    const err = detect(q, data, text);
    if (err) {
      if (err === st.err) {
        st.stuck += 1;
        if (st.stuck >= 2) { st.handoff = true; return { text: R.handoff, level: '轉教師', err, kind: 'stop' }; }
        st.level = Math.min(st.level + 1, 3);
      } else { st.err = err; st.stuck = 0; st.level = 1; st.gaveL3 = false; }
      const lv = ladder(err, q.id)[st.level - 1];
      if (st.level === 3) st.gaveL3 = true;
      return { text: lv.prompt, level: `${lv.level} ${lv.name}`, err, kind: 'hint' };
    }
    // 沒有偵測到錯誤：先給一次「連結說明」，之後才說可以收尾
    if (!st.gaveL3) {
      const prev = st.err; st.gaveL3 = true; st.stuck = 0;
      const lv = prev ? ladder(prev, q.id)[2] : { level: 'L3', name: '連結說明', prompt: (R.questions[q.id] || {}).l3 };
      st.err = null;
      if (lv && lv.prompt) return { text: lv.prompt, level: `${lv.level} ${lv.name}`, err: prev ? prev + '（已修正）' : null, kind: 'hint' };
    }
    st.err = null;
    return { text: R.done, level: '—', err: null, kind: 'done' };
  }

  /* 真實 AI（預設關閉）：失敗就丟出錯誤，由介面提供重試／離線提示／略過 */
  async function remoteNext(q, text, userMsg) {
    const c = CFG.ai;
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), c.timeoutMs || 12000);
    try {
      const sys = R.principles.map(p => p.text).join('\n') + '\n只能用一個問題回應，最多三句，不可給出答案或可直接繳交的句子。';
      const res = await fetch(c.endpoint, { method: 'POST', signal: ctrl.signal,
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.apiKey },
        body: JSON.stringify({ model: c.model, system: sys, question: q.stem, answer: text, message: userMsg || '' }) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      return { text: String(j.text || j.reply || '').split(/(?<=[。？！?])/).slice(0, 3).join(''), level: 'AI', err: null, kind: 'hint' };
    } finally { clearTimeout(tm); }
  }

  function panel(q, getData, saveSilently, isComplete, textOf) {
    const log = h('div', { class: 'log', 'aria-live': 'polite' });
    const note = h('p', { class: 'small muted' });
    const msg = h('input', { type: 'text', placeholder: '想問 AI 的話（可不填）', 'aria-label': '想問 AI 的話' });
    const askB = h('button', { type: 'button', class: 'btn primary' }, '請 AI 追問');
    const skipB = h('button', { type: 'button', class: 'btn quiet' }, '略過 AI');
    const body = h('div', { class: 'body' }, note, log, h('div', { class: 'row' }, msg), h('div', { class: 'row' }, askB, skipB));
    const fold = h('button', { type: 'button', class: 'btn quiet', 'aria-expanded': 'true' }, '收合');
    const el = h('section', { class: 'ai', 'aria-label': 'AI 追問' }, h('header', null, h('strong', null, 'AI 追問'), fold), body,
      tOnly('AI 規則', h('p', { class: 'small' }, `${CFG.ai.enabled ? '已開啟真實 AI（失敗時改用離線規則）' : '離線規則比對（config.js 的 ai.enabled=false）'}。本題比對的困難：${((R.questions[q.id] || {}).errors || []).map(e => R.errors[e].name).join('、')}；必要環節：${((R.questions[q.id] || {}).require || []).map(g => g.join('/')).join('＋')}。`)));
    fold.addEventListener('click', () => { body.hidden = !body.hidden; fold.textContent = body.hidden ? '展開' : '收合'; fold.setAttribute('aria-expanded', String(!body.hidden)); });

    function paint() {
      log.innerHTML = '';
      const st = Store.rec && Store.rec.ai[q.id];
      if (!st) return;
      for (const m of st.history) log.append(h('div', { class: 'msg' + (m.role === 'student' ? ' me' : '') + (m.kind === 'stop' ? ' stop' : '') },
        m.role === 'ai' && m.level && m.level !== '—' ? h('span', { class: 'lv' }, m.level) : null, m.role === 'student' ? '我：' : '', m.text));
      if (st.handoff) askB.disabled = true;
    }
    function update(complete) {
      const st = Store.rec && Store.rec.ai[q.id];
      askB.disabled = !complete || !!(st && st.handoff);
      note.textContent = !Store.rec ? '請先輸入學生代碼。' : st && st.handoff ? '已轉請老師協助，原稿和提示歷程都保留著。' : complete ? '作答已完整。AI 只會追問，不會給答案；你也可以略過。' : '請先完成選項與解釋，才能請 AI 追問。';
    }
    function push(entry) { const st = Store.rec.ai[q.id]; st.history.push(Object.assign({ time: now() }, entry)); if (entry.kind === 'stop') st.handoff = true; Store.save(); paint(); }

    async function ask(useRules) {
      const data = getData();
      if (!isComplete(q, data)) { update(false); return; }
      saveSilently();
      const text = textOf(q, data); const userMsg = msg.value.trim();
      Store.rec.ai[q.id] = Store.rec.ai[q.id] || { err: null, level: 0, stuck: 0, gaveL3: false, handoff: false, history: [] };
      push({ role: 'student', text: userMsg ? userMsg : '（送出目前作答）', snapshot: text });
      msg.value = '';
      let out;
      if (CFG.ai.enabled && !useRules) {
        try { out = await remoteNext(q, text, userMsg); }
        catch (e) {
          Store.op('ai-fail', q.id, String(e));
          log.append(h('div', { class: 'msg stop' }, 'AI 沒有回應（可能斷網或逾時）。你的作答已保存。',
            h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => ask(false) }, '重試'),
              h('button', { class: 'btn', onclick: () => ask(true) }, '改用離線提示'), h('button', { class: 'btn quiet', onclick: skip }, '略過 AI'))));
          return;
        }
      } else out = rulesNext(q, data, text, userMsg);
      push({ role: 'ai', text: out.text, level: out.level, err: out.err, kind: out.kind });
      Store.op('ai-ask', q.id, `${out.level}｜${out.err || ''}`);
      update(true);
    }
    function skip() { if (!Store.rec) return; Store.op('ai-skip', q.id); body.hidden = true; fold.textContent = '展開'; }
    askB.addEventListener('click', () => ask(false));
    skipB.addEventListener('click', skip);
    paint(); update(isComplete(q, getData()));
    return { el, update };
  }

  window.IDRAI = { panel, rulesNext, detect };
})();
