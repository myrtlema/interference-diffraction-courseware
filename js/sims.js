/* Canvas／SVG 模擬與重製圖（原檔未附，依 07A 用途與 07B 規格重製；全部離線可用） */
(function () {
  'use strict';
  const { h, Store } = window.IDR;
  const C = { ink: '#17202B', ink2: '#4A5563', rule: '#CDD4DC', laser: '#D7263D', violet: '#4B3FD8', model: '#2F55C8', paper: '#FFFFFF', obs: '#A84B0C' };
  const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const op = (t, d) => Store.op('sim', t, d);
  const btn = (label, fn, cls) => h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, label);
  const sinc2 = x => x === 0 ? 1 : (Math.sin(x) / x) ** 2;
  function hidpi(cv, w, hgt) { const r = Math.min(2, window.devicePixelRatio || 1); cv.width = w * r; cv.height = hgt * r; const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); return c; }
  function svg(w, hgt, inner, label) { const d = document.createElement('div'); d.innerHTML = `<svg viewBox="0 0 ${w} ${hgt}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" font-family='${FONT}'>${inner}</svg>`; return d.firstChild; }
  function wl2rgb(nm) { // 波長→近似顏色
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else r = 1;
    const f = nm < 420 ? .3 + .7 * (nm - 380) / 40 : nm > 700 ? .3 + .7 * (780 - nm) / 80 : 1;
    return [r, g, b].map(v => Math.round(255 * Math.pow(v * f, .8)));
  }

  /* ── 頂端條紋帶（全站識別） ── */
  function profile(kind, u) { // u: -1..1
    if (kind === 'water') return Math.abs(Math.cos(u * 9 * Math.PI)) * (0.55 + 0.45 * Math.cos(u * 1.4));
    if (kind === 'single') return sinc2(u * 3.2 * Math.PI) ** .55;
    if (kind === 'dim') return 0.35 * Math.cos(u * 11 * Math.PI) ** 2 * sinc2(u * 1.4 * Math.PI);
    return Math.cos(u * 11 * Math.PI) ** 2 * sinc2(u * 1.4 * Math.PI);
  }
  function band(cv, kind) {
    const w = cv.clientWidth || 1200, hh = 14; const c = hidpi(cv, w, hh);
    const col = kind === 'single' ? [120, 100, 255] : kind === 'water' ? [120, 170, 230] : kind === 'dim' ? [200, 210, 220] : [235, 50, 70];
    for (let x = 0; x < w; x++) { const I = profile(kind, (x / w) * 2 - 1); c.fillStyle = `rgba(${col},${I.toFixed(3)})`; c.fillRect(x, 0, 1, hh); }
  }
  function hero(cv) {
    const w = cv.clientWidth || 1100, hh = 220; const c = hidpi(cv, w, hh);
    c.fillStyle = '#0B0E13'; c.fillRect(0, 0, w, hh);
    for (let x = 0; x < w; x++) {
      const u = x / w; const I = Math.cos(Math.PI * (u - 0.1) * 5) ** 2 * (0.25 + 0.75 * sinc2((u - 0.5) * 2.2 * Math.PI));
      const g = c.createLinearGradient(0, 0, 0, hh);
      g.addColorStop(0, `rgba(215,38,61,0)`); g.addColorStop(.5, `rgba(235,55,75,${I})`); g.addColorStop(1, `rgba(215,38,61,0)`);
      c.fillStyle = g; c.fillRect(x, 0, 1, hh);
    }
  }

  /* ── 畫圖欄背景 ── */
  function drawBg(cv, kind) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.font = `15px ${FONT}`; c.fillStyle = C.ink2; c.strokeStyle = C.rule; c.lineWidth = 1;
    if (kind === 'rope3') {
      const cols = ['相遇前', '完全重疊', '通過後'], rows = ['同向', '反向'];
      const x0 = 60, cw = (W - x0) / 3, rh = (H - 30) / 2;
      cols.forEach((t, i) => c.fillText(t, x0 + i * cw + cw / 2 - 28, 20));
      rows.forEach((t, j) => { c.fillText(t, 10, 30 + j * rh + rh / 2 + 5);
        cols.forEach((_, i) => { c.strokeStyle = C.rule; c.setLineDash([]); c.strokeRect(x0 + i * cw + 4, 30 + j * rh + 4, cw - 8, rh - 8);
          c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x0 + i * cw + 10, 30 + j * rh + rh / 2); c.lineTo(x0 + (i + 1) * cw - 10, 30 + j * rh + rh / 2); c.stroke(); c.setLineDash([]); }); });
    } else if (kind === 'film') {
      c.fillStyle = '#EAF2FB'; c.fillRect(0, 130, W, 70); c.fillStyle = C.ink2;
      c.strokeStyle = C.ink; c.beginPath(); c.moveTo(0, 130); c.lineTo(W, 130); c.moveTo(0, 200); c.lineTo(W, 200); c.stroke();
      c.fillText('空氣', 12, 60); c.fillText('薄膜（肥皂水或油）', 12, 170); c.fillText('空氣或水', 12, 250); c.fillText('上表面', W - 70, 124); c.fillText('下表面', W - 70, 218);
      c.strokeStyle = C.obs; c.lineWidth = 3; c.beginPath(); c.moveTo(150, 20); c.lineTo(250, 128); c.stroke();
      c.beginPath(); c.moveTo(250, 128); c.lineTo(238, 110); c.moveTo(250, 128); c.lineTo(230, 120); c.stroke(); c.fillStyle = C.obs; c.fillText('白光', 120, 20);
      c.fillStyle = C.ink2; c.fillText('👁 眼睛', W - 150, 30);
    } else { // screen
      c.fillStyle = '#FAFAFA'; c.fillRect(30, 40, W - 60, H - 80); c.strokeStyle = C.ink2; c.strokeRect(30, 40, W - 60, H - 80);
      c.fillStyle = C.ink2; c.fillText('屏幕（左）', 34, 30); c.fillText('中央', W / 2 - 15, 30); c.fillText('（右）', W - 80, 30);
      c.setLineDash([4, 4]); c.beginPath(); c.moveTo(W / 2, 40); c.lineTo(W / 2, H - 40); c.stroke(); c.setLineDash([]);
    }
  }

  /* ── 繩波（MS-3 規格） ── */
  const pulse = (x, xc, hgt) => { const u = x - xc; return Math.abs(u) < 10 ? hgt * (0.5 + 0.5 * Math.cos(Math.PI * u / 10)) : 0; }; // 全寬 20%
  function drawRope(c, W, H, st) {
    c.clearRect(0, 0, W, H); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    const L = 56, R = W - 20, pw = R - L, ph = (H - 70) / 2;
    const X = p => L + pw * p / 100;
    const panels = [{ y0: 26, title: '① 分波模型　A 細實線／B 虛線' }, { y0: 26 + ph + 30, title: '② 合成繩形　粗實線' }];
    c.font = `14px ${FONT}`;
    panels.forEach((pn, k) => {
      const Y = v => pn.y0 + ph / 2 - v * (ph / 2) / 3;
      c.fillStyle = C.ink2; c.fillText(pn.title, L, pn.y0 - 8);
      c.strokeStyle = C.rule; c.lineWidth = 1; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(R, Y(0)); c.stroke();
      c.beginPath(); c.moveTo(L, Y(3)); c.lineTo(L, Y(-3)); c.stroke();
      c.fillStyle = C.ink2; c.font = `12px ${FONT}`; c.fillText('+3', L - 26, Y(3) + 4); c.fillText('0', L - 16, Y(0) + 4); c.fillText('−3', L - 26, Y(-3) + 4); c.font = `14px ${FONT}`;
      c.setLineDash([2, 4]); c.strokeStyle = C.ink2; c.beginPath(); c.moveTo(X(50), Y(3)); c.lineTo(X(50), Y(-3)); c.stroke(); c.setLineDash([]); c.fillText('P', X(50) + 5, Y(-3) - 4);
      const line = (f, w, dash, col) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); for (let p = 0; p <= 100; p += .25) { const y = Y(f(p)); p ? c.lineTo(X(p), y) : c.moveTo(X(p), y); } c.stroke(); c.setLineDash([]); };
      if (k === 0) { line(p => pulse(p, st.xA, st.hA), 2, [], C.ink); line(p => pulse(p, st.xB, st.hB), 2.4, [8, 6], C.model);
        if (st.labels !== false) { c.fillStyle = C.ink; c.fillText('A', X(st.xA) - 4, Y(st.hA) + (st.hA >= 0 ? -8 : 18)); c.fillStyle = C.model; c.fillText('B', X(st.xB) - 4, Y(st.hB) + (st.hB >= 0 ? -8 : 18)); } }
      else line(p => pulse(p, st.xA, st.hA) + pulse(p, st.xB, st.hB), 4, [], C.ink);
    });
    c.fillStyle = C.ink2; c.font = `12px ${FONT}`; c.fillText('位置（畫面寬度 %）　模型｜理想線性介質', L, H - 6);
    if (st.overlay) { c.font = `bold 16px ${FONT}`; c.fillStyle = C.laser; c.fillText(st.overlay, R - c.measureText(st.overlay).width, 18); }
    if (st.nums) { c.font = `bold 18px ${FONT}`; c.fillStyle = C.ink; c.fillText(st.nums, X(50) + 14, panels[1].y0 + 18); }
  }
  function rope(box, opts) {
    const W = 860, H = 400; const cv = h('canvas', { role: 'img', 'aria-label': '繩波疊加模擬：上區為分波 A、B，下區為合成繩形，P 點在畫面中央。' });
    const c = hidpi(cv, W, H);
    const st = { hA: 1, hB: 1, t: 0, playing: false };
    const read = h('div', { class: 'readout', 'aria-live': 'polite' });
    const sA = h('input', { type: 'range', min: -1.5, max: 1.5, step: .1, value: 1, 'aria-label': '脈衝高度 A（含正負號）' });
    const sB = h('input', { type: 'range', min: -1.5, max: 1.5, step: .1, value: 1, 'aria-label': '脈衝高度 B（含正負號）' });
    const vA = h('span', { class: 'mono' }), vB = h('span', { class: 'mono' });
    const fmt = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
    function frame() {
      const s = { xA: 25 + 5 * st.t, xB: 75 - 5 * st.t, hA: st.hA, hB: st.hB };
      drawRope(c, W, H, s);
      const a = pulse(50, s.xA, s.hA), b = pulse(50, s.xB, s.hB);
      read.textContent = `t = ${st.t.toFixed(1)} 秒｜P 點：A = ${fmt(a)}，B = ${fmt(b)}，合成 = ${fmt(a + b)}（相對單位）${st.playing ? '' : '｜暫停中'}`;
      vA.textContent = fmt(st.hA); vB.textContent = fmt(st.hB);
    }
    let last = 0;
    function loop(ts) { if (!st.playing) return; if (last) st.t += (ts - last) / 1000; last = ts; if (st.t >= 17) { st.t = 17; st.playing = false; } frame(); if (st.playing) requestAnimationFrame(loop); }
    const reset = () => { st.t = 0; st.playing = false; last = 0; frame(); };
    sA.addEventListener('input', () => { st.hA = +sA.value; reset(); op(opts.id, '調整高度A ' + sA.value); });
    sB.addEventListener('input', () => { st.hB = +sB.value; reset(); op(opts.id, '調整高度B ' + sB.value); });
    const setCase = (a, b, name) => { st.hA = a; st.hB = b; sA.value = a; sB.value = b; reset(); op(opts.id, '切換案例 ' + name); };
    box.append(h('div', { class: 'sim' }, cv,
      h('div', { class: 'controls' },
        h('label', null, '脈衝高度 A（含正負號）', sA, vA), h('label', null, '脈衝高度 B（含正負號）', sB, vB)),
      h('div', { class: 'controls' },
        btn('同向（+1, +1）', () => setCase(1, 1, '同向')), btn('反向（+1, −1）', () => setCase(1, -1, '反向')),
        btn('播放', () => { if (st.t >= 17) st.t = 0; st.playing = true; last = 0; op(opts.id, '播放'); requestAnimationFrame(loop); }, 'primary'),
        btn('暫停', () => { st.playing = false; frame(); op(opts.id, '暫停'); }),
        btn('重設', () => { setCase(1, 1, '重設'); })),
      read, h('p', { class: 'small muted' }, '調整高度或切換案例會回到起始畫面。程式固定：脈衝全寬 20%、波速每秒 5% 畫面寬度、起始位置 A 25%／B 75%、位移刻度 −3～+3、P 在 50%。負值表示脈衝向下。')));
    frame();
  }
  function ropeStart(box) {
    const W = 860, H = 400; const cv = h('canvas', { role: 'img', 'aria-label': '題圖：兩個等大、向上的脈衝 A、B 分在左右，正相向傳播，尚未相遇。' });
    const c = hidpi(cv, W, H); drawRope(c, W, H, { xA: 25, xB: 75, hA: 1, hB: 1, overlay: '相遇前　A →　← B' });
    box.append(h('div', { class: 'sim' }, cv));
  }

  /* ── 36 秒動畫（MS-2 分鏡） ── */
  function anim(box, opts) {
    const W = 860, H = 400; const cv = h('canvas', { role: 'img', 'aria-label': '波的疊加動畫：同向與等大反向兩個案例，字幕同步顯示旁白。' });
    const c = hidpi(cv, W, H);
    const cap = h('div', { class: 'caption-bar', 'aria-live': 'polite' });
    const S = window.IDR.IDX.script['MS-2'].shots;
    let t = 0, playing = false, last = 0;
    function state(t) {
      let s = { hA: 1, hB: 1, xA: 25, xB: 75 }, shot = 0;
      if (t < 6) { const m = Math.max(0, t - 1); s.xA = 25 + 5 * m; s.xB = 75 - 5 * m; shot = 0; }
      else if (t < 14) { s.xA = s.xB = 50; shot = 1; s.overlay = '教學定格'; s.nums = (t >= 7 ? '+1' : '') + (t >= 8 ? ' +1' : '') + (t >= 9 ? ' ＝ +2' : ''); }
      else if (t < 20) { const m = t - 14; s.xA = 50 + 5 * m; s.xB = 50 - 5 * m; shot = 2; }
      else if (t < 28) { s.hB = -1; shot = 3; if (t < 21) s.overlay = '新案例：等大反向'; else if (t < 26) { const m = t - 21; s.xA = 25 + 5 * m; s.xB = 75 - 5 * m; } else { s.xA = s.xB = 50; s.overlay = '教學定格'; s.nums = '+1 −1 ＝ 0'; } }
      else { s.hB = -1; const m = Math.min(t - 28, 6); s.xA = 50 + 5 * m; s.xB = 50 - 5 * m; shot = 4; if (t >= 34) s.overlay = '重疊暫時，通過後各自傳播'; }
      return [s, shot];
    }
    function frame() { const [s, shot] = state(t); drawRope(c, W, H, s); cap.textContent = `${S[shot].no}（${S[shot].time}）「${S[shot].narration}」`; }
    function loop(ts) { if (!playing) return; if (last) t += (ts - last) / 1000; last = ts; if (t >= 36) { t = 36; playing = false; } frame(); if (playing) requestAnimationFrame(loop); }
    box.append(h('div', { class: 'sim' }, cv, cap, h('div', { class: 'controls' },
      btn('播放', () => { if (t >= 36) t = 0; playing = true; last = 0; op(opts.id, '動畫播放'); requestAnimationFrame(loop); }, 'primary'),
      btn('暫停', () => { playing = false; op(opts.id, '動畫暫停'); }), btn('從頭播放', () => { t = 0; playing = true; last = 0; op(opts.id, '動畫重播'); requestAnimationFrame(loop); }))));
    frame();
  }

  /* ── MS-1 兩種完全重疊比較圖 ── */
  function ms1(box) {
    const pathOf = (fn, x0, y0, w, sc) => { let d = ''; for (let p = 0; p <= 100; p += 1) d += (p ? 'L' : 'M') + (x0 + w * p / 100).toFixed(1) + ' ' + (y0 - fn(p) * sc).toFixed(1); return d; };
    let s = `<rect width="960" height="480" fill="#fff"/><text x="480" y="30" text-anchor="middle" font-size="22" font-weight="700" fill="${C.ink}">兩種完全重疊的比較</text>`;
    [['同向位移', 1, 1, '＋1＋1＝＋2'], ['反向位移', 1, -1, '＋1－1＝0']].forEach(([t, a, b, eq], i) => {
      const x0 = 40 + i * 470, w = 420;
      s += `<text x="${x0 + w / 2}" y="62" text-anchor="middle" font-size="18" fill="${C.ink}">${t}</text>`;
      [[130, '分波 A（細實線）、B（虛線）'], [320, '完全重疊當下的合成繩形']].forEach(([y0, lab], k) => {
        s += `<line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0}" stroke="${C.rule}"/><text x="${x0}" y="${y0 - 52}" font-size="13" fill="${C.ink2}">${lab}</text><text x="${x0 + w + 4}" y="${y0 + 4}" font-size="11" fill="${C.ink2}">平衡</text>`;
        s += `<line x1="${x0 + w / 2}" y1="${y0 - 70}" x2="${x0 + w / 2}" y2="${y0 + 70}" stroke="${C.ink2}" stroke-dasharray="2 4"/><text x="${x0 + w / 2 + 4}" y="${y0 + 68}" font-size="12" fill="${C.ink2}">P</text>`;
        if (!k) { s += `<path d="${pathOf(p => pulse(p, 50, a), x0, y0, w, 30)}" fill="none" stroke="${C.ink}" stroke-width="2"/><path d="${pathOf(p => pulse(p, 50, b), x0, y0, w, 30)}" fill="none" stroke="${C.model}" stroke-width="2.4" stroke-dasharray="8 6"/>`; }
        else s += `<path d="${pathOf(p => pulse(p, 50, a) + pulse(p, 50, b), x0, y0, w, 30)}" fill="none" stroke="${C.ink}" stroke-width="4"/><text x="${x0 + w / 2 + 12}" y="${y0 - 66}" font-size="18" font-weight="700" fill="${C.ink}">P：${eq}</text>`;
      });
    });
    s += `<text x="480" y="430" text-anchor="middle" font-size="14" fill="${C.ink2}">理想線性介質中的模型示意。只在完全重疊當下相消，之後兩脈衝仍各自傳播。兩欄使用相同尺度。</text>`;
    s += `<text x="480" y="456" text-anchor="middle" font-size="14" fill="${C.ink}">同向重疊時位移相加而增大；等大反向時完全重疊當下合成位移為零。</text>`;
    box.append(h('div', { class: 'sim' }, svg(960, 480, s, '兩種完全重疊的比較：同向時 P 點 +1+1=+2；反向時 +1−1=0。上排為分波，下排為合成繩形。')));
  }

  /* ── 水波干涉（2D 俯視） ── */
  function water(box, opts) {
    const W = 640, H = 420, gw = 320, gh = 210, lam = 26, sep = 3.2 * lam;
    const S1 = [W / 2 - sep / 2, 40], S2 = [W / 2 + sep / 2, 40];
    const cv = h('canvas', { role: 'img', 'aria-label': '水波干涉俯視模擬：上方兩個同相波源 S1、S2。點選水面可看該位置一個週期的起伏紀錄。' });
    const c = hidpi(cv, W, H);
    const off = h('canvas'); off.width = gw; off.height = gh; const oc = off.getContext('2d'); const img = oc.createImageData(gw, gh);
    const k = 2 * Math.PI / lam, r1 = new Float32Array(gw * gh), r2 = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = i * W / gw, y = j * H / gh; r1[j * gw + i] = Math.hypot(x - S1[0], y - S1[1]); r2[j * gw + i] = Math.hypot(x - S2[0], y - S2[1]); }
    const amp = r => 1 / Math.sqrt(1 + r / (3 * lam));
    const disp = (x, y, ph) => { const a = Math.hypot(x - S1[0], y - S1[1]), b = Math.hypot(x - S2[0], y - S2[1]); return amp(a) * Math.cos(k * a - ph) + amp(b) * Math.cos(k * b - ph); };
    const ampAt = (x, y) => { const a = Math.hypot(x - S1[0], y - S1[1]), b = Math.hypot(x - S2[0], y - S2[1]); const A1 = amp(a), A2 = amp(b); return Math.sqrt(A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(k * (a - b))); };
    let ph = 0, playing = !reduce, showAmp = false, last = 0; const picks = [];
    // A 在中垂線（腹線），B 在路程差 λ/2（節線）
    const A = [W / 2, 300]; let B = [W / 2 + 10, 300]; for (let x = W / 2; x < W; x += .5) { const d = Math.hypot(x - S1[0], 300 - S1[1]) - Math.hypot(x - S2[0], 300 - S2[1]); if (d >= lam / 2) { B = [x, 300]; break; } }
    const info = h('div', { class: 'readout', 'aria-live': 'polite' }, '點選水面上的兩個位置（最多兩個），下方會畫出一個週期的起伏紀錄。');
    function frame() {
      const d = img.data;
      for (let n = 0; n < gw * gh; n++) {
        const a1 = amp(r1[n]), a2 = amp(r2[n]);
        let v = showAmp ? Math.sqrt(a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(k * (r1[n] - r2[n]))) / 2 : (a1 * Math.cos(k * r1[n] - ph) + a2 * Math.cos(k * r2[n] - ph)) / 2;
        const L = showAmp ? 20 + 220 * v : 128 + 110 * v;
        d[4 * n] = L * .55; d[4 * n + 1] = L * .78; d[4 * n + 2] = Math.min(255, L * 1.05 + 20); d[4 * n + 3] = 255;
      }
      oc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(off, 0, 0, W, H);
      c.font = `13px ${FONT}`;
      [S1, S2].forEach((s, i) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(s[0], s[1], 5, 0, 7); c.fill(); c.fillText('S' + (i + 1), s[0] - 8, s[1] - 10); });
      [['A', A], ['B', B]].forEach(([n, p]) => { c.strokeStyle = '#FFD166'; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], 7, 0, 7); c.stroke(); c.fillStyle = '#FFD166'; c.fillText(n, p[0] + 10, p[1] + 4); });
      picks.forEach((p, i) => { c.strokeStyle = i ? '#FF8FA3' : '#9BF6FF'; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.stroke(); c.fillStyle = c.strokeStyle; c.fillText('點' + (i + 1), p[0] + 12, p[1] - 8); });
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, H - 22, W, 22); c.fillStyle = '#fff'; c.fillText(showAmp ? '目前顯示：一段時間內的振幅（亮＝振幅大，暗＝振幅小）｜模型' : '目前顯示：某一瞬間的水面高低（亮＝波峰，暗＝波谷）｜模型，2D 俯視重製，非真實水槽', 8, H - 7);
      drawChart();
    }
    const chart = h('canvas', { role: 'img', 'aria-label': '所選位置一個週期內的起伏紀錄' }); const cc = hidpi(chart, W, 140);
    function drawChart() {
      cc.clearRect(0, 0, W, 140); cc.fillStyle = '#fff'; cc.fillRect(0, 0, W, 140); cc.strokeStyle = C.rule; cc.beginPath(); cc.moveTo(40, 70); cc.lineTo(W - 10, 70); cc.stroke();
      cc.font = `12px ${FONT}`; cc.fillStyle = C.ink2; cc.fillText('起伏', 4, 20); cc.fillText('一個週期 →', W - 80, 135);
      picks.forEach((p, i) => { cc.strokeStyle = i ? '#E0457B' : '#1A9BB0'; cc.lineWidth = 2.5; cc.beginPath();
        for (let s = 0; s <= 200; s++) { const x = 40 + (W - 50) * s / 200, y = 70 - 30 * disp(p[0], p[1], ph + 2 * Math.PI * s / 200); s ? cc.lineTo(x, y) : cc.moveTo(x, y); } cc.stroke(); });
      if (!picks.length) cc.fillText('（尚未選點）', W / 2 - 40, 60);
    }
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(); pickAt([(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]); });
    function pickAt(p) {
      if (picks.length >= 2) picks.shift(); picks.push(p);
      info.textContent = picks.map((q, i) => `點${i + 1}（${Math.round(q[0])}, ${Math.round(q[1])}）一週期內最大起伏約 ${(ampAt(q[0], q[1])).toFixed(2)}`).join('｜');
      op(opts.id, '選點 ' + picks.map(q => q.map(Math.round).join(',')).join(' / ')); frame();
    }
    function loop(ts) { if (!playing) return; if (last) ph += (ts - last) / 1000 * 2 * Math.PI * 0.6; last = ts; frame(); requestAnimationFrame(loop); }
    box.append(h('div', { class: 'sim' }, cv, chart,
      h('div', { class: 'controls' },
        btn('播放', () => { if (!playing) { playing = true; last = 0; requestAnimationFrame(loop); } op(opts.id, '播放'); }, 'primary'),
        btn('暫停', () => { playing = false; op(opts.id, '暫停'); }),
        btn('切換：瞬間水面／一段時間的振幅', () => { showAmp = !showAmp; op(opts.id, showAmp ? '顯示振幅' : '顯示瞬間'); frame(); }),
        btn('選 A 點', () => pickAt(A)), btn('選 B 點', () => pickAt(B)),
        btn('清除選點', () => { picks.length = 0; frame(); })),
      info, h('p', { class: 'small muted' }, '兩波源同頻率、同相振動。A、B 是 Q4 題圖的兩個位置。原 WebGL 模擬的波源距離、頻率調整與法拉第波延伸未重製。')));
    frame(); if (playing) requestAnimationFrame(loop);
  }
  function waterAB(box) {
    const s = `<rect width="640" height="320" fill="#EEF4FA"/>
      <circle cx="278" cy="40" r="7" fill="${C.model}"/><circle cx="362" cy="40" r="7" fill="${C.model}"/>
      <text x="252" y="28" font-size="14" fill="${C.ink}">S₁</text><text x="372" y="28" font-size="14" fill="${C.ink}">S₂</text>
      <line x1="320" y1="40" x2="320" y2="300" stroke="${C.ink2}" stroke-dasharray="4 5"/>
      <circle cx="320" cy="250" r="8" fill="none" stroke="${C.laser}" stroke-width="3"/><text x="300" y="282" font-size="16" font-weight="700" fill="${C.laser}">A</text>
      <circle cx="372" cy="250" r="8" fill="none" stroke="${C.laser}" stroke-width="3"/><text x="384" y="256" font-size="16" font-weight="700" fill="${C.laser}">B</text>
      <line x1="278" y1="40" x2="320" y2="250" stroke="${C.ink2}"/><line x1="362" y1="40" x2="320" y2="250" stroke="${C.ink2}"/>
      <text x="20" y="200" font-size="14" fill="${C.ink}">A：到 S₁、S₂ 的距離相等</text><text x="420" y="200" font-size="14" fill="${C.ink}">B：到兩波源的距離</text><text x="420" y="220" font-size="14" fill="${C.ink}">相差半個波長</text>
      <text x="20" y="306" font-size="12" fill="${C.ink2}">題圖（模型示意，未依比例）：兩個點波源同步上下振動</text>`;
    box.append(h('div', { class: 'sim' }, svg(640, 320, s, '題圖：兩個點波源 S1、S2；A 點到兩波源距離相等，B 點到兩波源距離相差半個波長。')));
  }

  /* ── 惠更斯原理示意 ── */
  function huygens(box) {
    let s = `<rect width="720" height="320" fill="#fff"/>`;
    for (let x = 30; x < 230; x += 30) s += `<line x1="${x}" y1="30" x2="${x}" y2="290" stroke="${C.model}" stroke-width="2"/>`;
    s += `<text x="40" y="22" font-size="14" fill="${C.ink}">入射平面波（波面）</text><path d="M60 160 L200 160" stroke="${C.ink2}" stroke-width="2" marker-end="url(#ar)"/>`;
    s += `<defs><marker id="ar" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${C.ink2}"/></marker></defs>`;
    s += `<rect x="250" y="20" width="10" height="100" fill="${C.ink}"/><rect x="250" y="135" width="10" height="50" fill="${C.ink}"/><rect x="250" y="200" width="10" height="100" fill="${C.ink}"/>`;
    [127, 193].forEach((y, i) => { s += `<circle cx="255" cy="${y}" r="4" fill="${C.laser}"/><text x="230" y="${y + 4}" font-size="13" fill="${C.laser}" text-anchor="end">S${['₁', '₂'][i]}</text>`;
      for (let r = 30; r <= 210; r += 30) s += `<path d="M${255} ${y - r} A ${r} ${r} 0 0 1 ${255} ${y + r}" fill="none" stroke="${C.model}" stroke-opacity="${1 - r / 260}" stroke-width="1.6"/>`; });
    s += `<text x="300" y="306" font-size="13" fill="${C.ink2}">窄縫上的點可視為發出次波的波源；弧線是波面（模型線條，不是可見的光路）。</text>`;
    box.append(h('div', { class: 'sim' }, svg(720, 320, s, '惠更斯原理示意：平面波到達雙狹縫，兩個狹縫各自發出半圓形次波。')));
  }

  /* ── 雙狹縫次波模型（M02：播放、暫停、重置、選 B／D） ── */
  function slitBD(box, opts) {
    const W = 760, H = 420, sx = 90, cy = 200, d = 64, sy = [cy - d / 2, cy + d / 2], scr = 690, lam = 30;
    const dist = (y, i) => Math.hypot(scr - sx, y - sy[i]);
    let yD = cy; for (let y = cy; y > 0; y -= .25) if (dist(y, 1) - dist(y, 0) >= lam / 2) { yD = y; break; }
    const pts = { B: cy, D: yD };
    const cv = h('canvas', { role: 'img', 'aria-label': '雙狹縫次波模型：左側兩個狹縫發出圓形波面，右側屏幕上標出 B 與 D 兩個位置。可選 B 或 D 比較兩列波到達的振動。' });
    const c = hidpi(cv, W, H);
    const chart = h('canvas', { role: 'img', 'aria-label': '所選位置：從 S1、S2 到達的振動與合成' }); const cc = hidpi(chart, W, 150);
    let ph = 0, playing = false, sel = null, last = 0;
    function frame() {
      c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
      c.save(); c.beginPath(); c.rect(sx, 0, scr - sx, H); c.clip();
      for (let i = 0; i < 2; i++) for (let r = (ph / (2 * Math.PI)) * lam % lam; r < 700; r += lam) {
        c.strokeStyle = i ? 'rgba(47,85,200,.45)' : 'rgba(23,32,43,.45)'; c.lineWidth = 1.4; c.beginPath(); c.arc(sx, sy[i], r, -Math.PI / 2, Math.PI / 2); c.stroke(); }
      c.restore();
      c.fillStyle = C.ink; c.fillRect(sx - 6, 0, 8, sy[0] - 5); c.fillRect(sx - 6, sy[0] + 5, 8, d - 10); c.fillRect(sx - 6, sy[1] + 5, 8, H - sy[1]);
      c.font = `14px ${FONT}`; c.fillText('S₁', sx - 34, sy[0] + 5); c.fillText('S₂', sx - 34, sy[1] + 5); c.fillText('雙狹縫', sx + 10, 18);
      c.fillStyle = C.ink2; c.fillRect(scr, 10, 4, H - 40); c.fillText('屏幕', scr - 10, 18 + H - 30 + 6);
      // 屏幕上的時間平均光強（模型）
      for (let y = 10; y < H - 30; y++) { const df = dist(y, 1) - dist(y, 0); const I = Math.cos(Math.PI * df / lam) ** 2; c.fillStyle = `rgba(215,38,61,${I.toFixed(2)})`; c.fillRect(scr + 8, y, 18, 1); }
      for (const [n, y] of Object.entries(pts)) { c.fillStyle = sel === n ? C.laser : C.ink; c.beginPath(); c.arc(scr, y, 6, 0, 7); c.fill(); c.font = `bold 16px ${FONT}`; c.fillText(n, scr - 26, y + 5); }
      if (sel) { const y = pts[sel]; c.lineWidth = 2; c.strokeStyle = C.ink; c.beginPath(); c.moveTo(sx, sy[0]); c.lineTo(scr, y); c.stroke(); c.strokeStyle = C.model; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(sx, sy[1]); c.lineTo(scr, y); c.stroke(); c.setLineDash([]); }
      c.fillStyle = C.ink2; c.font = `12px ${FONT}`; c.fillText('路徑示意｜非實拍｜未依比例｜屏幕旁紅帶為理想時間平均光強（模型）', sx + 10, H - 8);
      // 圖表
      cc.fillStyle = '#fff'; cc.fillRect(0, 0, W, 150); cc.font = `12px ${FONT}`;
      if (!sel) { cc.fillStyle = C.ink2; cc.fillText('選 B 點或 D 點，比較兩列波到達該處時的振動。', 20, 75); return; }
      const y = pts[sel], p1 = 2 * Math.PI * dist(y, 0) / lam, p2 = 2 * Math.PI * dist(y, 1) / lam;
      const rows = [['從 S₁ 到達', s => Math.cos(s - p1), C.ink, 1.6, []], ['從 S₂ 到達', s => Math.cos(s - p2), C.model, 1.6, [6, 4]], ['合成', s => Math.cos(s - p1) + Math.cos(s - p2), C.laser, 3, []]];
      rows.forEach(([lab, f, col, lw, dash], i) => { const y0 = 26 + i * 46; cc.fillStyle = col; cc.fillText(lab, 6, y0 + 4); cc.strokeStyle = C.rule; cc.lineWidth = 1; cc.setLineDash([]); cc.beginPath(); cc.moveTo(80, y0); cc.lineTo(W - 10, y0); cc.stroke();
        cc.strokeStyle = col; cc.lineWidth = lw; cc.setLineDash(dash); cc.beginPath(); for (let s = 0; s <= 300; s++) { const x = 80 + (W - 90) * s / 300, v = f(ph + 4 * Math.PI * s / 300); s ? cc.lineTo(x, y0 - v * 9) : cc.moveTo(x, y0 - v * 9); } cc.stroke(); cc.setLineDash([]); });
      cc.fillStyle = C.ink2; cc.fillText(`${sel} 點的振動（兩個週期；模型）`, W - 200, 146);
    }
    function loop(ts) { if (!playing) return; if (last) ph += (ts - last) / 1000 * 2 * Math.PI * .5; last = ts; frame(); requestAnimationFrame(loop); }
    const bB = btn('B 點', () => pick('B')), bD = btn('D 點', () => pick('D'));
    function pick(n) { sel = n; bB.classList.toggle('on', n === 'B'); bD.classList.toggle('on', n === 'D'); bB.setAttribute('aria-pressed', n === 'B'); bD.setAttribute('aria-pressed', n === 'D'); op(opts.id, '選' + n + '點'); frame(); }
    box.append(h('div', { class: 'sim' }, cv, chart, h('div', { class: 'controls' },
      btn('播放', () => { if (!playing) { playing = true; last = 0; requestAnimationFrame(loop); } op(opts.id, '播放'); }, 'primary'),
      btn('暫停', () => { playing = false; op(opts.id, '暫停'); }),
      btn('重置', () => { playing = false; ph = 0; sel = null; bB.classList.remove('on'); bD.classList.remove('on'); op(opts.id, '重置'); frame(); }),
      h('span', null, '比較位置：'), bB, bD)));
    frame();
  }

  /* ── 雙狹縫屏幕亮度（SIM-3 重製） ── */
  function patternStrip(c, W, y0, hgt, I, rgb) { for (let x = 0; x < W; x++) { const v = I(x); c.fillStyle = `rgb(${rgb.map(k => Math.round(k * v)).join(',')})`; c.fillRect(x, y0, 1, hgt); } }
  function curve(c, W, y0, hgt, I, col) { c.strokeStyle = C.rule; c.beginPath(); c.moveTo(0, y0 + hgt); c.lineTo(W, y0 + hgt); c.stroke(); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let x = 0; x < W; x++) { const y = y0 + hgt - I(x) * hgt; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  function slitScreen(box, opts) {
    const W = 760, H = 230; const cv = h('canvas', { role: 'img', 'aria-label': '雙狹縫屏幕亮度模型：上方為屏幕明暗條紋，下方為亮度曲線。' }); const c = hidpi(cv, W, H);
    const st = { lam: 633, d: 0.25, L: 1.0 }, a = 0.04, half = 30; // mm
    const mk = (lab, k, min, max, step, unit) => { const s = h('input', { type: 'range', min, max, step, value: st[k], 'aria-label': lab }); const v = h('span', { class: 'mono' }); s.addEventListener('input', () => { st[k] = +s.value; draw(); op(opts.id, lab + ' ' + s.value); }); return [h('label', null, lab, s, v), v, unit]; };
    const ctl = [mk('波長', 'lam', 400, 700, 1, 'nm'), mk('縫距', 'd', 0.1, 0.5, 0.01, 'mm'), mk('屏距', 'L', 0.5, 2, 0.05, 'm')];
    function draw() {
      const lamMm = st.lam * 1e-6, Lmm = st.L * 1000;
      const I = x => { const y = (x / W * 2 - 1) * half; const s = y / Lmm; return Math.cos(Math.PI * st.d * s / lamMm) ** 2 * sinc2(Math.PI * a * s / lamMm); };
      c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); patternStrip(c, W, 10, 70, I, wl2rgb(st.lam)); curve(c, W, 100, 100, I, C.ink);
      c.fillStyle = C.ink2; c.font = `12px ${FONT}`; c.fillText('屏幕上的明暗（理想模型，不是實拍）', 6, 96); c.fillText('−3 cm', 4, 222); c.fillText('中央', W / 2 - 12, 222); c.fillText('+3 cm', W - 40, 222);
      ctl[0][1].textContent = st.lam + ' nm'; ctl[1][1].textContent = st.d.toFixed(2) + ' mm'; ctl[2][1].textContent = st.L.toFixed(2) + ' m';
    }
    box.append(h('div', { class: 'sim' }, cv, h('div', { class: 'controls' }, ctl.map(x => x[0])), h('p', { class: 'small muted' }, '只用來辨認規律、和實拍比較；不推導條紋位置公式。縫寬固定 0.04 mm。白光切換未重製。')));
    draw();
  }
  /* ── 單狹縫理想圖樣（可調縫寬） ── */
  function singlePattern(box, opts) {
    const W = 760, H = 230; const cv = h('canvas', { role: 'img', 'aria-label': '單狹縫繞射理想圖樣：上方為屏幕明暗，下方為亮度曲線；可調縫寬。' }); const c = hidpi(cv, W, H);
    let a = 0.08; const lam = 405e-6, L = 1000, half = 30;
    const s = h('input', { type: 'range', min: 0.03, max: 0.2, step: 0.005, value: a, 'aria-label': '縫寬' }); const v = h('span', { class: 'mono' });
    s.addEventListener('input', () => { a = +s.value; draw(); op(opts.id, '縫寬 ' + s.value); });
    function draw() {
      const I = x => { const y = (x / W * 2 - 1) * half; return sinc2(Math.PI * a * (y / L) / lam); };
      c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); patternStrip(c, W, 10, 70, x => Math.pow(I(x), .6), wl2rgb(405)); curve(c, W, 100, 100, I, C.ink);
      c.fillStyle = C.ink2; c.font = `12px ${FONT}`; c.fillText('屏幕上的明暗（理想模型，條帶亮度經提亮以便看見旁側亮紋）', 6, 96); c.fillText('−3 cm', 4, 222); c.fillText('中央', W / 2 - 12, 222); c.fillText('+3 cm', W - 40, 222);
      v.textContent = a.toFixed(3) + ' mm';
    }
    box.append(h('div', { class: 'sim' }, cv, h('div', { class: 'controls' }, h('label', null, '縫寬', s, v), h('span', { class: 'small muted' }, '波長固定 405 nm、屏距 1 m、遠場。'))));
    draw();
  }
  /* ── 雙狹縫與單狹縫的次波源分布 ── */
  function sources(box) {
    let s = `<rect width="760" height="300" fill="#fff"/>`;
    const panel = (x0, title, ys, gap) => {
      let t = `<text x="${x0 + 170}" y="24" text-anchor="middle" font-size="16" font-weight="700" fill="${C.ink}">${title}</text>`;
      t += `<rect x="${x0 + 60}" y="40" width="10" height="${gap[0] - 40}" fill="${C.ink}"/>`;
      for (let i = 0; i < gap.length - 1; i += 2) t += `<rect x="${x0 + 60}" y="${gap[i + 1]}" width="10" height="${(gap[i + 2] || 260) - gap[i + 1]}" fill="${C.ink}"/>`;
      ys.forEach(y => { t += `<circle cx="${x0 + 65}" cy="${y}" r="4" fill="${C.laser}"/>`; for (let r = 25; r <= 100; r += 25) t += `<path d="M${x0 + 65} ${y - r} A ${r} ${r} 0 0 1 ${x0 + 65} ${y + r}" fill="none" stroke="${C.model}" stroke-opacity="${.9 - r / 140}"/>`; });
      return t;
    };
    s += panel(0, '雙狹縫：兩個分立的次波源', [130, 170], [120, 140, 160, 180]);
    s += panel(380, '單狹縫：縫內連續分布的次波源', [124, 132, 140, 148, 156, 164, 172], [118, 178]);
    s += `<text x="380" y="285" text-anchor="middle" font-size="13" fill="${C.ink2}">兩者都用「次波疊加」解釋；差別在參與疊加的次波源怎麼分布。（模型示意）</text>`;
    box.append(h('div', { class: 'sim' }, svg(760, 300, s, '比較圖：左為雙狹縫的兩個分立次波源，右為單狹縫內連續分布的多個次波源，各自發出次波。')));
  }
  /* ── 薄膜兩路反射光（可調膜厚，延伸） ── */
  function film(box, opts) {
    const wrap = h('div', { class: 'sim' }); let t = 300; // nm
    const s = h('input', { type: 'range', min: 100, max: 700, step: 10, value: t, 'aria-label': '膜厚（延伸）' }); const v = h('span', { class: 'mono' });
    const holder = h('div');
    function color(tn) { // 簡化模型：n=1.33，近垂直入射，上表面反射多半個波長相位
      let R = 0, G = 0, B = 0, n = 0;
      for (let l = 400; l <= 700; l += 10) { const dlt = 4 * Math.PI * 1.33 * tn / l + Math.PI; const I = (1 - Math.cos(dlt)) / 2; const [r, g, b] = wl2rgb(l); R += r * I; G += g * I; B += b * I; n++; }
      const m = Math.max(R, G, B) || 1; return `rgb(${[R, G, B].map(x => Math.round(255 * x / m)).join(',')})`;
    }
    function draw() {
      const th = 40 + t / 700 * 80, y1 = 130, y2 = y1 + th;
      const x0 = 200, xa = 300, ang = .7, xb = xa + th * Math.tan(.45) * 2;
      holder.innerHTML = svg(760, 320, `<rect width="760" height="320" fill="#fff"/>
        <rect x="0" y="${y1}" width="760" height="${th}" fill="#EAF2FB"/><line x1="0" y1="${y1}" x2="760" y2="${y1}" stroke="${C.ink}"/><line x1="0" y1="${y2}" x2="760" y2="${y2}" stroke="${C.ink}"/>
        <text x="12" y="60" font-size="14" fill="${C.ink2}">空氣</text><text x="12" y="${y1 + th / 2 + 5}" font-size="14" fill="${C.ink2}">薄膜</text><text x="12" y="${y2 + 40}" font-size="14" fill="${C.ink2}">空氣或水</text>
        <text x="640" y="${y1 - 6}" font-size="13" fill="${C.ink2}">上表面</text><text x="640" y="${y2 + 18}" font-size="13" fill="${C.ink2}">下表面</text>
        <line x1="${x0}" y1="30" x2="${xa}" y2="${y1}" stroke="${C.obs}" stroke-width="3"/><text x="${x0 - 30}" y="26" font-size="14" fill="${C.obs}">白光</text>
        <line x1="${xa}" y1="${y1}" x2="${xa + 100}" y2="30" stroke="${C.ink}" stroke-width="2.5"/><text x="${xa + 60}" y="70" font-size="14" font-weight="700" fill="${C.ink}">① 上表面反射</text>
        <line x1="${xa}" y1="${y1}" x2="${(xa + xb) / 2}" y2="${y2}" stroke="${C.model}" stroke-width="2.5"/><line x1="${(xa + xb) / 2}" y1="${y2}" x2="${xb}" y2="${y1}" stroke="${C.model}" stroke-width="2.5"/>
        <line x1="${xb}" y1="${y1}" x2="${xb + 100}" y2="30" stroke="${C.model}" stroke-width="2.5" stroke-dasharray="7 5"/><text x="${xb + 70}" y="100" font-size="14" font-weight="700" fill="${C.model}">② 進入薄膜、下表面反射</text>
        <text x="560" y="26" font-size="14" fill="${C.ink}">👁 兩路光在這個方向重疊</text>
        <rect x="560" y="250" width="60" height="40" fill="${color(t)}" stroke="${C.rule}"/><text x="630" y="268" font-size="12" fill="${C.ink2}">反射光的</text><text x="630" y="284" font-size="12" fill="${C.ink2}">顏色（延伸）</text>
        <text x="12" y="308" font-size="12" fill="${C.ink2}">剖面為模型示意，未依比例。顏色由簡化模型估算，只作定性參考；本單元不計算膜厚或顏色。</text>`, `薄膜剖面：白光在上表面反射成①，另一部分進入薄膜在下表面反射成②，兩路光朝同一方向重疊干涉。目前膜厚 ${t} 奈米。`).outerHTML;
      v.textContent = t + ' nm';
    }
    s.addEventListener('input', () => { t = +s.value; draw(); op(opts.id, '膜厚 ' + t); });
    wrap.append(holder, h('div', { class: 'controls' }, h('label', null, '膜厚（延伸）', s, v)));
    box.append(wrap); draw();
  }
  /* ── 實驗架設示意（只畫器材位置，不畫光線） ── */
  function setup(box, kind) {
    const slitLab = kind === 'single' ? '可調單狹縫' : '雙狹縫';
    const screen = kind === 'predict' ? `<rect x="600" y="60" width="16" height="160" fill="#fff" stroke="${C.ink}"/><text x="608" y="148" font-size="40" text-anchor="middle" fill="${C.laser}">?</text><text x="560" y="250" font-size="14" fill="${C.laser}">你預測屏幕上會看到什麼？</text>` : `<rect x="600" y="60" width="16" height="160" fill="#fff" stroke="${C.ink}"/>`;
    const s = `<rect width="720" height="280" fill="#fff"/><line x1="40" y1="200" x2="660" y2="200" stroke="${C.ink2}" stroke-width="6"/>
      <rect x="60" y="120" width="110" height="46" rx="4" fill="${C.ink}"/><text x="115" y="148" text-anchor="middle" font-size="14" fill="#fff">雷射</text><text x="115" y="110" text-anchor="middle" font-size="12" fill="${C.ink2}">教師操作，勿直視</text>
      <rect x="330" y="100" width="12" height="90" fill="${C.ink}"/><text x="336" y="88" text-anchor="middle" font-size="14" fill="${C.ink}">${slitLab}</text>
      ${screen}<text x="608" y="48" text-anchor="middle" font-size="14" fill="${C.ink}">屏幕</text>
      <text x="40" y="268" font-size="12" fill="${C.ink2}">只呈現器材位置，不畫光線路徑；未依比例。</text>`;
    box.append(h('div', { class: 'sim' }, svg(720, 280, s, `${slitLab}實驗架設的空間位置：左為雷射、中為${slitLab}、右為屏幕。`)));
  }

  function render(comp, box, opts) {
    const map = { rope, 'rope-start': ropeStart, anim, ms1, water, 'water-ab': waterAB, huygens, 'slit-bd': slitBD, 'slit-screen': slitScreen, 'single-pattern': singlePattern, sources, film,
      'setup-double': b => setup(b, 'double'), 'setup-predict': b => setup(b, 'predict'), 'setup-single': b => setup(b, 'single'), cover: b => { const cv = h('canvas'); b.append(cv); requestAnimationFrame(() => hero(cv)); } };
    (map[comp] || (b => b.append(h('div', { class: 'placeholder' }, '［佔位］' + comp))))(box, opts || {});
  }
  window.IDRSims = { render, band, hero, drawBg };
})();
