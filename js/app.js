/* 干涉與繞射　線上教材：核心（資料索引、學習紀錄、模式、共用元件） */
(function () {
  'use strict';
  const D = window.UNIT_DATA, CFG = window.IDR_CONFIG;
  const P = CFG.storagePrefix;
  // 讓 append 接受陣列，並略過 null（學生模式下教師區塊回傳 null）
  const _append = Element.prototype.append;
  Element.prototype.append = function (...n) { return _append.apply(this, n.flat(9).filter(x => x != null && x !== false)); };

  /* ── 小工具 ── */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat(9)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
    return el;
  }
  const $ = (s, r = document) => r.querySelector(s);
  const now = () => new Date().toISOString();
  const fmtTime = iso => iso ? new Date(iso).toLocaleString('zh-TW', { hour12: false }) : '';
  const T = x => (x && typeof x === 'object' && 'text' in x) ? x.text : (x || '');

  /* ── 資料索引 ── */
  const IDX = { q: {}, act: {}, asset: {}, card: {}, node: {}, diff: {}, ladder: {}, script: {} };
  for (const ws of D.worksheets.worksheets) for (const a of (ws.activities || [])) for (const q of a.questions) {
    IDX.q[q.id] = q; IDX.act[q.id] = Object.assign({ lesson: ws.lesson, wsStatus: ws.status }, a);
  }
  for (const a of D.assets.items) IDX.asset[a.id] = a;
  for (const c of D.core_questions.cards) IDX.card[c.id] = c;
  for (const n of D.nodes.nodes) IDX.node[n.id] = n;
  for (const d of D.difficulties.quick) IDX.diff[d.id] = d;
  for (const l of D.difficulties.ladders) IDX.ladder[l.difficulty] = l;
  for (const s of D.media_scripts.scripts) IDX.script[s.id] = s;
  const lessonOf = n => D.lessons.lessons.find(l => l.lesson === n);

  /* ── 模式 ── */
  const Mode = {
    get: () => localStorage.getItem(P + 'mode') === 'teacher' ? 'teacher' : 'student',
    isT: () => Mode.get() === 'teacher',
    toggle() {
      if (Mode.isT()) { localStorage.setItem(P + 'mode', 'student'); Store.op('mode', 'student'); location.reload(); return; }
      const pin = prompt('輸入教師 PIN（預設 0000，可在 js/config.js 修改）');
      if (pin === null) return;
      if (pin === CFG.teacherPin) { localStorage.setItem(P + 'mode', 'teacher'); Store.op('mode', 'teacher'); location.reload(); }
      else alert('PIN 不正確，維持學生模式。');
    }
  };
  // 教師內容：學生模式回傳 null，不進 DOM
  function tOnly(title, ...kids) {
    if (!Mode.isT()) return null;
    return h('div', { class: 't-only' }, h('span', { class: 't-tag' }, '教師' + (title ? '｜' + title : '')), ...kids);
  }

  /* ── 學習紀錄（localStorage） ── */
  const Store = {
    code: () => localStorage.getItem(P + 'current') || '',
    key: c => P + 'rec:' + c,
    rec: null,
    load() {
      const c = Store.code();
      if (!c) { Store.rec = null; return null; }
      try { Store.rec = JSON.parse(localStorage.getItem(Store.key(c))); } catch (e) { Store.rec = null; }
      if (!Store.rec) Store.rec = { student_code: c, material_version: T(D.unit.meta.version) + '｜' + CFG.onlineVersion, created: now(), answers: {}, working: {}, reveals: {}, ops: [], ai: {} };
      return Store.rec;
    },
    save() { if (Store.rec) { Store.rec.updated = now(); localStorage.setItem(Store.key(Store.rec.student_code), JSON.stringify(Store.rec)); } },
    setCode(c) { localStorage.setItem(P + 'current', c); Store.load(); Store.op('login', c); },
    codes() { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P + 'rec:')) out.push(k.slice((P + 'rec:').length)); } return out.sort(); },
    op(type, target, detail) {
      if (!Store.rec) return;
      Store.rec.ops.push({ time: now(), page: location.pathname.split('/').pop() || 'index.html', type, target: target || '', detail: detail || '' });
      if (Store.rec.ops.length > 3000) Store.rec.ops.shift();
      Store.save();
    },
    clear(c) { localStorage.removeItem(Store.key(c)); if (Store.code() === c) localStorage.removeItem(P + 'current'); }
  };

  function askCode(force) {
    if (Store.code() && !force) return;
    const dlg = h('dialog', { 'aria-labelledby': 'code-t' });
    const inp = h('input', { type: 'text', id: 'code-in', autocomplete: 'off', placeholder: '例如 10215', value: force ? '' : '' });
    const msg = h('p', { class: 'status small' });
    const go = () => {
      const v = inp.value.trim();
      if (!/^[\w\-一-龥]{2,20}$/.test(v)) { msg.textContent = '代碼要 2–20 個字，只能用英數字、底線、連字號或中文。'; msg.classList.add('warn'); return; }
      Store.setCode(v); dlg.close(); location.reload();
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    dlg.append(
      h('h2', { id: 'code-t', style: 'margin-top:0' }, '輸入學生代碼'),
      h('p', { class: 'small muted' }, '作答、修訂和 AI 追問會依代碼存在這台電腦的瀏覽器裡。重新整理不會遺失，下課前請到「我的紀錄」下載。'),
      h('label', { for: 'code-in' }, '學生代碼'), inp, msg,
      h('div', { class: 'row', style: 'display:flex;gap:.5rem;margin-top:.8rem' },
        h('button', { class: 'btn primary', onclick: go }, '開始'),
        force ? h('button', { class: 'btn quiet', onclick: () => dlg.close() }, '取消') : null)
    );
    if (!force) dlg.addEventListener('cancel', e => e.preventDefault());
    document.body.append(dlg); dlg.showModal(); inp.focus();
  }

  /* ── 頂端與頁尾 ── */
  const NAV = [['index.html', '單元首頁'], ['lesson1.html', '第1節'], ['lesson2.html', '第2節'], ['lesson3.html', '第3節'], ['assessment.html', '評量'], ['extension.html', '延伸資源'], ['record.html', '我的紀錄']];
  function header(band) {
    const here = location.pathname.split('/').pop() || 'index.html';
    const nav = [...NAV]; if (Mode.isT()) nav.push(['teacher.html', '教師總覽']);
    const canvas = h('canvas', { class: 'band', 'aria-hidden': 'true' });
    const top = h('header', { class: 'top' }, canvas,
      h('nav', { class: 'nav', 'aria-label': '主選單' },
        h('a', { class: 'brand', href: 'index.html' }, D.unit.title),
        h('div', { class: 'links' }, nav.map(([f, t]) => h('a', { href: f, 'aria-current': f === here ? 'page' : null }, t))),
        h('div', { class: 'me' },
          h('button', { class: 'code', onclick: () => askCode(true), title: '切換學生代碼' }, Store.code() ? '代碼 ' + Store.code() : '輸入代碼'),
          h('button', { class: Mode.isT() ? 'mode-teacher' : '', onclick: Mode.toggle, 'aria-pressed': Mode.isT() ? 'true' : 'false' }, Mode.isT() ? '教師模式' : '學生模式'))));
    document.body.prepend(h('a', { class: 'skip', href: '#main' }, '跳到主要內容'), top);
    requestAnimationFrame(() => window.IDRSims && IDRSims.band(canvas, band || 'double'));
  }
  function footer() {
    const m = D.unit.meta;
    document.body.append(h('footer', { class: 'site' },
      h('p', null, `原教材設計：${T(m.designer)}｜${T(m.version)}｜${CFG.onlineVersion}`),
      h('p', null, '照片依各自授權標示作者與來源；標「本整合重製」的圖與模擬，是因原檔未附，依素材清單用途與需求腳本重新製作。')));
  }

  /* ── 素材卡 ── */
  function kindOf(a) {
    if (/真實觀察/.test(a.kind)) return /模型/.test(a.kind) ? ['obs', '真實觀察＋模型'] : ['obs', '真實觀察'];
    if (a.kind === '版面') return ['layout', '版面'];
    return ['model', '模型'];
  }
  function zoom(src, alt, id) {
    const dlg = h('dialog', { class: 'zoom' }, h('img', { src, alt }), h('button', { class: 'btn', onclick: () => dlg.close() }, '關閉'));
    dlg.addEventListener('close', () => { Store.op('zoom-close', id); dlg.remove(); });
    document.body.append(dlg); dlg.showModal(); Store.op('zoom-open', id);
  }
  function credit(a) {
    const parts = [];
    if (a.author) parts.push(a.author);
    if (a.license && !(a.license === '自製' && /自製/.test(a.author || ''))) parts.push(a.license);
    const el = h('div', { class: 'credit' }, parts.join('｜'));
    if (a.url) el.append('｜', h('a', { href: a.url, target: '_blank', rel: 'noopener' }, 'Wikimedia 來源頁'));
    return el;
  }
  function assetCard(id, opts) {
    opts = opts || {};
    const a = IDX.asset[id]; if (!a) return h('p', { class: 'status warn' }, '找不到素材 ' + id);
    const r = D.layout.asset_render[id] || {};
    if (r.web === false) return null;
    if (r.gallery && !opts.inner) return h('figure', { class: 'asset obs' },
      h('figcaption', null, h('span', { class: 'kind obs' }, '真實觀察'), h('strong', null, a.use), h('div', { class: 'credit' }, a.author)),
      h('div', { class: 'gallery', style: 'padding:0 .8rem .8rem' }, r.gallery.map(g => assetCard(g, { inner: true, small: true }))));
    const [k, label] = kindOf(a);
    const fig = h('figure', { class: 'asset ' + k, id: 'asset-' + id });
    if (r.photo) {
      const alt = a.use;
      fig.append(h('div', { class: 'media' }, h('img', { src: r.photo, alt, loading: 'lazy', tabindex: '0',
        onclick: () => zoom(r.photo, alt, id), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoom(r.photo, alt, id); } } })));
    }
    if (r.comp && window.IDRSims) {
      const box = h('div', { class: 'media light' });
      fig.append(box);
      IDRSims.render(r.comp, box, { id, lesson: a.lesson });
    }
    if (!r.photo && !r.comp) fig.append(h('div', { class: 'placeholder' }, `［佔位］${a.file}：${a.use}`));
    const cap = h('figcaption', null, h('span', { class: 'kind ' + k }, label), h('span', null, a.use));
    if (!opts.small || true) cap.append(credit(a));
    if (r.photo_from && IDX.asset[r.photo_from]) cap.append(h('div', { class: 'credit' }, '照片：'), credit(IDX.asset[r.photo_from]));
    if (r.note) cap.append(h('div', { class: 'credit' }, (r.comp && !r.photo ? '本整合重製：' : '') + r.note));
    if (Mode.isT()) cap.append(h('div', { class: 'credit mono' }, `${a.id}｜07A：${a.file}${a.alias ? '｜08：' + a.alias : ''}${a.req ? '｜原需求：' + a.req : ''}`));
    fig.append(cap);
    return fig;
  }
  function gated(qid, build) {
    const wrap = h('div', { 'data-gate': qid });
    const draw = () => {
      wrap.innerHTML = '';
      const open = Mode.isT() || (Store.rec && Store.rec.reveals[qid]);
      if (open) { const el = build(); if (el) wrap.append(el); }
      else {
        const q = IDX.q[qid];
        wrap.append(h('div', { class: 'locked', role: 'note' }, h('strong', null, '先完成預測'), h('div', null, `${q ? q.label : qid} 填完並按「交出預測」後，這裡才會顯示實拍或模擬結果。`)));
      }
    };
    draw();
    document.addEventListener('idr:reveal', e => { if (e.detail === qid) draw(); });
    return wrap;
  }

  /* ── 正文 ── */
  function textBlock(nodeId, paras) {
    const n = IDX.node[nodeId];
    return h('section', { class: 'text' }, h('div', { class: 'node-tag' }, `知識節點 ${n.id}　${n.name}`),
      paras.map(i => h('p', null, n.body[i].text)));
  }
  function condBlock(nodeId) {
    const n = IDX.node[nodeId];
    return h('section', { class: 'cond' }, h('h3', null, `成立條件與易混淆處｜節點 ${n.id}`), h('p', null, n.conditions.text),
      h('div', { class: 'refs' }, '參考來源：', n.references.map(r => h('span', null, h('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.title), `（${r.checked}查核；查核重點：${r.focus}）`))),
      tOnly('核心理解', h('p', null, n.core.text)));
  }

  /* ── 核心題卡 ── */
  function coreCard(id) {
    const c = IDX.card[id];
    return h('aside', { class: 'core', 'aria-label': '核心問題' },
      h('div', { class: 'tag' }, `核心問題 ${c.id}｜第${c.lesson}節 ${c.stage}`),
      h('p', { class: 'cq' }, c.core_question),
      h('p', { class: 'small muted' }, '學習目標：' + c.goal),
      tOnly(`${c.function}｜${c.audience}`,
        h('dl', null,
          h('dt', null, '知識節點與核心概念'), h('dd', null, c.concepts),
          h('dt', null, '預期證據'), h('dd', null, c.evidence),
          h('dt', null, '答案要素'), h('dd', null, c.answer_elements),
          h('dt', null, '常見迷思與錯誤'), h('dd', null, c.misconceptions),
          h('dt', null, '成功規準'), h('dd', null, Object.entries(c.criteria).map(([k, v]) => h('div', null, h('strong', null, k + '：'), v))),
          c.check_ref ? [h('dt', null, '條件核對'), h('dd', null, c.check_ref)] : null)));
  }

  /* ── 提示階梯（教師） ── */
  function ladderBlock(diffId) {
    const d = IDX.diff[diffId]; if (!d) return null;
    const l = IDX.ladder[diffId];
    const extra = D.ai_rules.errors[diffId];
    const levels = l ? l.levels : (extra && extra.levels);
    return tOnly(`學習困難｜${d.name}`,
      h('p', null, h('strong', null, '學生表現：'), d.student, '　', h('strong', null, '引導方式：'), d.guide, '　', h('strong', null, '改善判準：'), d.criterion),
      l ? h('p', null, h('strong', null, `單項引導（${l.question}）：`), l.student, '　學習重點：', l.focus) : null,
      levels ? h('table', { class: 'data' }, h('tr', null, h('th', null, '提示層次'), h('th', null, '提問或行動'), h('th', null, '對照材料')),
        levels.map(v => h('tr', null, h('td', null, `${v.level} ${v.name}`), h('td', null, v.prompt), h('td', null, v.materials || '（本整合補，見 AI 規則）')))) : null,
      !l && extra ? h('p', { class: 'small' }, '此困難在 10 只有速查一列；三層提示依衝突 C7 補成，出處：' + extra.origin) : null);
  }

  window.IDR = { D, CFG, IDX, h, $, T, now, fmtTime, Mode, Store, tOnly, askCode, header, footer, assetCard, gated, textBlock, condBlock, coreCard, ladderBlock, lessonOf, kindOf };
})();
