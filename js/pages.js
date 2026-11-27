/* 各頁面渲染 */
(function () {
  'use strict';
  const I = window.IDR;
  const { h, D, IDX, T, Store, Mode, tOnly, fmtTime } = I;
  const F = () => window.IDRForms;
  const main = () => document.getElementById('main');
  const POE = { P: '預測', O: '觀察', E: '解釋', CER: '論證', R: '修訂／反思' };
  const ROLE_LABEL = { 1: '建立規則', 2: '遷移至光', 3: '應用統整' };

  function boot(band, needCode) {
    Store.load(); I.header(band); I.footer();
    if (needCode && !Store.code()) I.askCode();
  }
  const kvList = pairs => h('dl', { class: 'kv' }, pairs.filter(p => p[1]).map(([k, v]) => [h('dt', null, k), h('dd', null, v)]));

  /* ── 首頁 ── */
  function index() {
    boot('double', false);
    const u = D.unit, m = main();
    const heroCv = h('canvas', { 'aria-hidden': 'true' });
    m.append(
      h('section', { class: 'hero' }, heroCv,
        h('div', { class: 'path-steps', 'aria-hidden': 'true' }, u.learning_path.steps.map(s => h('div', null, s))),
        h('div', { class: 'over' },
          h('p', { class: 'mono', style: 'color:#9AA6B3;margin:0' }, `${T(u.meta.subject)}｜${T(u.meta.grade)}｜${T(u.meta.periods)}`),
          h('h1', null, u.title),
          h('p', null, T(u.overview.core_conclusion)))),
      h('p', { class: 'small muted' }, '上方的明暗條紋，是光通過狹縫後在屏幕上留下的分布。這個單元要回答的就是：它從哪裡來。學習路徑：' + u.learning_path.steps.join(' → ') + '。'),
      h('h2', null, '核心問題'),
      h('p', { class: 'ask' }, T(u.design_basis.core_question)),
      h('p', null, T(u.design_basis.core_understanding)),
      h('h2', null, '三節課'),
      h('div', { class: 'lesson-cards' }, u.lesson_overview.map(l => {
        const L = I.lessonOf(l.lesson);
        return h('a', { class: 'lesson-card', href: `lesson${l.lesson}.html` },
          h('div', { class: 'no' }, `第${l.lesson}節`), h('h3', { style: 'margin:.1rem 0 .4rem' }, L.title),
          h('p', { class: 'small' }, `${l.function}：${l.question}`),
          h('p', { class: 'small muted' }, `活動：${l.activity}｜學生主要產出：${l.output}｜${l.time}`));
      })),
      h('h2', null, '知識節點順序：四個節點怎麼接起來'),
      h('div', { class: 'nodes' }, u.node_sequence.map(n => h('div', { class: 'node-card' },
        h('div', { class: 'no' }, '節點 ' + n.node + '｜第' + IDX.node[n.node].lesson + '節'), h('h3', null, n.name), h('p', { class: 'small' }, n.core), h('div', { class: 'link' }, n.link)))),
      I.tOnly('知識節點順序（01）', h('table', { class: 'data' }, h('tr', null, ['順序', '知識節點名稱', '核心知識', '銜接依據'].map(x => h('th', null, x))), u.node_sequence.map(n => h('tr', null, h('td', null, n.node), h('td', null, n.name), h('td', null, n.core), h('td', null, n.link)))), h('p', null, D.nodes.node_check_question.text)),
      h('h2', null, '單元範圍'),
      kvList([['適用對象', T(u.meta.audience)], ['先備知識', T(u.overview.prerequisites)], ['內容範圍', T(u.overview.scope)], ['說明', T(u.overview.intro_note)]]),
      h('h2', null, '學習目標與評量對應'),
      h('div', { class: 'table-scroll' }, h('table', { class: 'data' },
        h('tr', null, h('th', null, '序'), h('th', null, '學習目標'), Mode.isT() ? [h('th', null, '可觀察證據'), h('th', null, '達成規準')] : null),
        u.objectives.map(o => h('tr', null, h('td', { class: 'c' }, o.id), h('td', null, o.text), Mode.isT() ? [h('td', null, o.evidence), h('td', null, o.criterion)] : null)))),
      I.tOnly('教學設計依據｜單元進程與教學準備',
        h('dl', null,
          h('dt', null, '設計理念'), h('dd', null, T(u.design_basis.rationale)),
          h('dt', null, '學生起點'), h('dd', null, T(u.design_basis.student_start)),
          h('dt', null, '範圍與限制'), h('dd', null, T(u.design_basis.limits)),
          h('dt', null, '學習表現'), h('dd', null, u.design_basis.performances.map(p => `${p.code}：${p.text}`).join('　')),
          h('dt', null, '學習內容'), h('dd', null, u.design_basis.contents.map(p => `${p.code}：${p.text}`).join('　')),
          h('dt', null, '教學準備'), h('dd', null, T(u.preparation.setup)),
          h('dt', null, '工具與AI'), h('dd', null, T(u.preparation.ai_tools)),
          h('dt', null, '替代方案'), h('dd', null, T(u.preparation.fallback)),
          h('dt', null, '實施條件'), h('dd', null, T(u.meta.conditions)),
          h('dt', null, '教材檔案'), h('dd', null, T(u.meta.materials)),
          h('dt', null, '設計者'), h('dd', null, T(u.meta.designer) + '｜' + T(u.meta.version) + '｜' + T(u.meta.plan_note)))));
    requestAnimationFrame(() => window.IDRSims && IDRSims.hero(heroCv));
  }

  /* ── 節次頁 ── */
  function blockEl(b, n) {
    const Fm = F();
    switch (b.t) {
      case 'q': return Fm.questionCard(b.id);
      case 'revise': {
        const q = IDX.q[b.id], a = IDX.act[b.id];
        return Fm.questionCard(b.id, { suffix: '-rev', note: `回到第${a.lesson}節 ${q.label} 修訂：先檢查證據與推理，改好後按「儲存修訂」並寫下理由。修訂前後的版本都會保留。` });
      }
      case 'text': return I.textBlock(b.node, b.paras);
      case 'cond': return I.condBlock(b.node);
      case 'core': return I.coreCard(b.id);
      case 'ladder': return I.ladderBlock(b.id);
      case 'asset': return b.gate ? I.gated(b.gate, () => I.assetCard(b.id)) : I.assetCard(b.id);
      case 'anim': {
        const s = IDX.script[b.id];
        const build = () => { const fig = h('figure', { class: 'asset model' }); const box = h('div', { class: 'media light' }); fig.append(box); IDRSims.render('anim', box, { id: b.id });
          fig.append(h('figcaption', null, h('span', { class: 'kind model' }, '模型'), `${s.title.text}（${s.duration_s} 秒，旁白即字幕）`, h('div', { class: 'credit' }, '本整合依 07B 動畫需求腳本重製（原規格為 MP4，網站以 Canvas 播放同一分鏡）。'))); return fig; };
        return b.gate ? I.gated(b.gate, build) : build();
      }
      case 'compare': return h('section', null, h('h3', null, b.title), h('div', { class: 'compare' }, b.ids.map(id => I.assetCard(id))));
      case 'gallery': return h('section', null, h('h3', null, b.title), h('div', { class: 'gallery' }, b.ids.map(id => I.assetCard(id))));
    }
    return null;
  }

  function lesson(n) {
    boot(n === 1 ? 'water' : n === 2 ? 'double' : 'single', true);
    const L = I.lessonOf(n), lay = D.layout.lessons[String(n)], m = main();
    const ws = D.worksheets.worksheets.find(w => w.lesson === n);
    m.append(h('div', { class: 'page-head' },
      h('div', { class: 'eyebrow' }, `第${n}節｜${ROLE_LABEL[n]}｜${L.minutes} 分鐘｜知識節點 ${L.nodes.join('、')}`),
      h('h1', null, L.title),
      h('p', { class: 'lede' }, L.bridge.text),
      ws && ws.status === 'draft' ? h('p', { class: 'small' }, h('span', { class: 'badge draft' }, '草擬題'), ' 本節學習單原檔未附，題目由整合者依教案草擬，正式使用前請老師確認。') : null,
      I.tOnly('本節產出與教材', h('p', null, L.outputs.text), ws && ws.draft_note ? h('p', { class: 'small' }, ws.draft_note) : null)));
    const rail = h('nav', { class: 'rail', 'aria-label': '本節時間軸' }, h('ol', null, L.segments.map((s, i) => h('li', null,
      h('a', { href: '#seg' + i }, h('span', { class: 't' }, s.time), s.poe.map(p => POE[p]).join('・'))))));
    const content = h('div', { class: 'content' });
    L.segments.forEach((s, i) => {
      const sec = h('section', { class: 'seg', id: 'seg' + i, 'aria-labelledby': 'segh' + i });
      sec.append(h('div', { class: 'seg-head' }, h('span', { class: 'time' }, s.time),
        h('h2', { id: 'segh' + i }, s.student.replace(/。$/, '')),
        h('span', { class: 'poe' }, s.poe.map(p => h('span', { title: POE[p] }, p)))),
        h('p', { class: 'ask' }, s.ask),
        I.tOnly('分節教學設計｜教案時間表',
          h('dl', null, h('dt', null, '教師活動與提問'), h('dd', null, `${s.teacher} 問：${s.ask}`),
            h('dt', null, '學生活動與預期表現'), h('dd', null, s.student), h('dt', null, '評量／證據'), h('dd', null, s.evidence), h('dt', null, '教材／備註'), h('dd', null, s.materials))));
      const seg = lay.find(x => x.seg === i);
      if (seg) seg.blocks.forEach(b => { const el = blockEl(b, n); if (el) sec.append(el); });
      content.append(sec);
    });
    // 本節收尾：下載提醒 + 教師區
    content.append(h('section', { class: 'seg' }, h('div', { class: 'seg-head' }, h('h2', null, '下課前')),
      h('p', null, '到「我的紀錄」下載本節作答（JSON 或 CSV），交給老師。', h('a', { href: 'record.html' }, '前往我的紀錄')),
      I.tOnly('教師教學指引',
        h('dl', null, h('dt', null, '專業說明'), h('dd', null, L.teacher_guide.expert.text), h('dt', null, '條件與誤解'), h('dd', null, L.teacher_guide.pitfalls.text))),
      I.tOnly('本節困難速查', h('table', { class: 'data' }, h('tr', null, ['學習困難', '學生表現', '引導方式', '改善判準'].map(x => h('th', null, x))),
        D.difficulties.quick.filter(d => d.lesson === n).map(d => h('tr', null, h('td', null, d.name), h('td', null, d.student), h('td', null, d.guide), h('td', null, d.criterion))))),
      n === 1 ? scriptsBlock() : null,
      n === 2 ? ws03Block(ws) : null,
      n === 2 ? plan08Block() : null));
    m.append(h('div', { class: 'lesson-grid' }, rail, content));
    // 時間軸目前位置
    const links = [...rail.querySelectorAll('a')];
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-40% 0px -55% 0px' });
    content.querySelectorAll('.seg[id]').forEach(s => io.observe(s));
  }

  /* 07B 腳本（教師，第1節） */
  function scriptsBlock() {
    const M = D.media_scripts;
    return I.tOnly('07B 多模態需求腳本（網站依此重製第1節的圖、動畫與模擬）',
      h('p', { class: 'small' }, M.header_note.text + ' ' + M.usage_reminder.text),
      M.scripts.map(s => h('details', null, h('summary', null, `${s.id}｜${{ 'MS-1': '波的疊加圖片需求腳本示範', 'MS-2': '波的疊加動畫影片需求腳本示範', 'MS-3': '波的疊加模擬需求腳本示範' }[s.id]}｜${s.title.text}`),
        s.audience ? h('p', null, s.audience.text) : null,
        h('p', null, s.purpose.text), s.status_note ? h('p', null, s.status_note.text) : null, s.plan_note ? h('p', null, s.plan_note.text) : null,
        s.composition ? [h('strong', null, '畫面構圖與必要元素'), h('ul', null, s.composition.map(x => h('li', null, x.text)))] : null,
        s.labels ? [h('strong', null, '文字與符號標示'), h('ul', null, s.labels.map(x => h('li', null, x.text)))] : null,
        s.legend ? h('p', null, s.legend.text) : null,
        s.shots ? h('div', { class: 'table-scroll' }, h('table', { class: 'data' }, h('tr', null, ['編號／時間', '畫面內容或草圖', '旁白與字幕', '動作與轉場', '備註與素材', '草圖'].map(x => h('th', null, x))),
          s.shots.map(x => h('tr', null, h('td', null, `${x.no} ${x.time}`), h('td', null, x.visual), h('td', null, x.narration), h('td', null, x.action), h('td', null, x.note),
            h('td', null, h('img', { src: 'assets/sketches/07B_' + x.sketch, alt: `鏡頭${x.no}草圖；上區為分波A與B，下區為當下合成繩形。`, style: 'max-width:160px' })))))) : null,
        s.initial ? [h('strong', null, '初始畫面與參數'), h('ul', null, s.initial.map(x => h('li', null, x.text)))] : null,
        s.rules ? [h('strong', null, '變化規則'), h('ul', null, s.rules.map(x => h('li', null, x.text)))] : null,
        s.params ? h('div', { class: 'table-scroll' }, h('table', { class: 'data' }, h('tr', null, ['參數名稱', '設定權限', '預設值與單位', '範圍與步進', '作用與限制'].map(x => h('th', null, x))),
          s.params.map(p => h('tr', null, h('td', null, p.name), h('td', null, p.access), h('td', null, p.default), h('td', null, p.range), h('td', null, p.effect))))) : null,
        s.params_note ? h('p', { class: 'small' }, s.params_note.text) : null,
        s.operations ? h('strong', null, '操作與畫面回饋') : null,
        s.operations ? h('table', { class: 'data' }, h('tr', null, ['操作', '操作與條件', '畫面結果與回饋'].map(x => h('th', null, x))),
          s.operations.map(o => h('tr', null, h('td', null, o.op), h('td', null, o.how), h('td', null, o.feedback)))) : null,
        h('strong', null, '多模態呈現容易誤解處'), h('ul', null, s.pitfalls.map(x => h('li', null, x.text))),
        s.output ? (Array.isArray(s.output) ? h('ul', null, s.output.map(x => h('li', null, x.text))) : h('p', null, s.output.text)) : null,
        s.delivery ? h('p', null, s.delivery.text) : null,
        s.sketch_note ? h('p', { class: 'small' }, s.sketch_note.text) : null,
        s.id === 'MS-1' ? h('img', { src: 'assets/sketches/07B_image1.png', alt: '同向與反向脈衝完全重疊比較。上排為分波，下排為合成繩形；P點同向為加二，反向為零。' }) : null,
        s.id === 'MS-3' ? h('img', { src: 'assets/sketches/07B_image7.png', alt: '模擬介面草圖，左側上下分區顯示分波與合成繩形，右側放置可調高度滑桿、案例與播放按鈕，下方顯示P點數值和固定參數。' }) : null)));
  }
  /* 03 活動總覽（教師，第2節） */
  function ws03Block(ws) {
    const b = ws.basic;
    return I.tOnly('03 紙本學習單：活動總覽',
      h('p', null, b.unit.text), h('p', null, b.period_raw.text + '（衝突 C1：依建議視為第2節）'), h('p', null, h('strong', null, '對應知識節點：'), b.node.text + ' ' + b.prerequisite.text),
      h('strong', null, '學習目標與產出'), h('ul', null, ws.objectives.map(o => h('li', null, o.text))),
      h('table', { class: 'data' }, h('tr', null, ['順序', '活動名稱', '主要任務與題號', '示範時間'].map(x => h('th', null, x))),
        ws.activities.map(a => h('tr', null, h('td', null, a.order), h('td', null, a.name), h('td', null, a.summary), h('td', null, a.minutes + '分鐘')))),
      h('p', { class: 'small' }, b.source_note.text + ' 網站時間以 02 教案為準（衝突 C10）。'),
      ws.activities.map(a => h('details', null, h('summary', null, `活動${a.order}　${a.name}（${a.minutes}分鐘）：情境與操作`), h('p', null, a.scenario.text), h('p', null, a.operation.text))));
  }
  /* 08 數位整合（教師，第2節） */
  function plan08Block() {
    const p = D.digital_plan;
    return I.tOnly('08 數位教材整合規劃：ACT01 解釋雙狹縫亮暗紋',
      h('dl', null, ...Object.values(p.scope).map(v => [h('dt', null, '・'), h('dd', null, v.text)]).flat()),
      h('h4', null, '教材與素材對照'), h('p', { class: 'small' }, '照片授權及模型限制沿用原素材清單。'),
      h('table', { class: 'data' }, h('tr', null, ['編號', '教材位置', '檔案／素材', '使用方式', '本網站對應'].map(x => h('th', null, x))), D.assets.alias_from_08.map(a => h('tr', null, h('td', null, a.alias), h('td', null, a.where), h('td', null, a.name), h('td', null, a.use), h('td', null, a.maps_to)))),
      h('h4', null, '學生操作流程'),
      h('p', null, h('strong', null, '進入條件：'), p.flow.entry.text, '（題號依建議以 03 為準，衝突 C5；08 原寫「' + p.flow.questions_raw + '」）'),
      h('table', { class: 'data' }, h('tr', null, ['步驟', '呈現內容／素材', '學生操作', '系統回應與下一步', '需留紀錄'].map(x => h('th', null, x))),
        p.flow.steps.map(s => h('tr', null, h('td', null, s.step), h('td', null, s.content), h('td', null, s.action), h('td', null, s.response), h('td', null, s.record)))),
      h('p', null, p.flow.layout.text + ' ' + p.flow.operation.text),
      h('img', { src: 'assets/sketches/08_image1.png', alt: '雙狹縫教材介面草圖。左側為正文、實拍和模型切換與播放控制；右側依序為Q4初稿、AI追問、修訂與理由；底部可返回或完成下載。學生初稿中的錯誤解釋用於示範AI引導。', style: 'max-width:420px' }),
      h('p', { class: 'small' }, p.flow.sketch_caption.text),
      h('h4', null, 'AI介入方式'), h('p', { class: 'small' }, '使用模式：□不使用　□複製提示到外部AI　■教材內直接對話'),
      h('p', null, h('strong', null, `AI 介入（${p.ai.id}／${p.ai.topic}，${p.ai.steps}，${p.ai.mode}）：`), [p.ai.note, p.ai.trigger, p.ai.inputs, p.ai.reply, p.ai.stop].map(x => x.text).join(' ')),
      h('h4', null, 'AI回應檢查例'), h('table', { class: 'data' }, h('tr', null, ['學生輸入', '可接受的引導', '不應出現的回覆'].map(x => h('th', null, x))), p.ai.checks.map(c => h('tr', null, h('td', null, c.input), h('td', null, c.good), h('td', null, c.bad)))),
      h('p', { class: 'small' }, '完整驗收情境與交付欄位見「教師總覽」。'));
  }

  /* ── 評量頁 ── */
  function assessment() {
    boot('dim', false);
    const A = D.assessment, m = main();
    m.append(h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, '前測｜隨堂｜後測'), h('h1', null, '評量'),
      h('p', { class: 'lede' }, '單元開始前有前測，第3節課後有隨堂測驗，三節課都上完再做後測。題目由老師另外發給你。')));
    for (const t of A.tests) {
      const sec = h('section', null, h('h2', null, t.name),
        kvList([['範圍', t.scope], ['作答時間', t.time], ['題數與總分', `共${t.items}題；總分${t.total}分`], ['科目', t.subject]]));
      sec.append(I.tOnly('學習內容與認知層次', h('p', null, h('strong', null, t.id === 'quiz-3' ? '干涉與繞射隨堂測驗雙向細目表示範' : t.name + '雙向細目表示範')), h('div', { class: 'table-scroll' }, h('table', { class: 'data' },
        h('tr', null, h('th', null, '學習目標與知識節點'), A.levels.map(l => h('th', null, l)), h('th', null, '題數'), h('th', null, '配分'), h('th', null, '占分比'), h('th', null, '節點')),
        t.rows.map(r => h('tr', null, h('td', null, r.target), A.levels.map(l => h('td', { class: 'c' }, r.cells[l] || '—')), h('td', { class: 'c' }, r.n), h('td', { class: 'c' }, r.score), h('td', { class: 'c' }, r.pct), h('td', { class: 'c' }, r.nodes.join('、') || '—'))),
        h('tr', null, h('th', null, '合計'), A.levels.map(l => h('th', { class: 'c' }, t.totals[l])), h('th', { class: 'c' }, t.items), h('th', { class: 'c' }, t.total), h('th', { class: 'c' }, '100%'), h('th', null, '')))),
        h('ul', { class: 'small' }, t.notes.map(x => h('li', null, x.text))),
        t.id === 'quiz-3' ? h('p', { class: 'small' }, '第6題「以反射光相位判斷波長強弱」比教案的定性範圍更進一步，施測前請確認（衝突 C16）。') : null));
      m.append(sec);
    }
    m.append(I.tOnly('層次說明與題目狀態', h('p', null, A.level_hint.text), h('p', null, A.level_basis.text),
      h('p', null, '原檔只有前測、第3節隨堂、後測三張細目表；第1、2節隨堂細目表與所有題目本身未附。依建議，本頁先只呈現細目表（衝突 C3）。'),
      h('p', null, '評量時機（02 教案）：'), h('table', { class: 'data' }, h('tr', null, ['時機', '學生任務／題目', '判斷標準', '記錄位置'].map(x => h('th', null, x))),
        D.unit.assessment_plan.map(r => h('tr', null, h('td', null, r.when), h('td', null, r.task), h('td', null, r.criterion), h('td', null, r.record))))));
  }

  /* ── 延伸資源 ── */
  function extension() {
    boot('dim', false);
    const E = D.extension, m = main();
    m.append(h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, E.header.text), h('h1', null, '延伸學習資源'), h('p', { class: 'lede' }, E.basic.core)),
      h('h2', null, '單元基本資料'), kvList([['單元', E.basic.unit], ['領域／科目', E.basic.subject], ['目前年段', E.basic.grade], ['授課節數', E.basic.periods]]),
      h('h2', null, '三階段學習進程'),
      h('div', { class: 'table-scroll' }, h('table', { class: 'data' }, h('tr', null, h('th', null, '規劃面向'), E.stages_cols.map(c => h('th', null, c))),
        E.stages.map(s => h('tr', null, h('th', null, s.aspect), s.values.map(v => h('td', null, v)))))),
      h('h2', null, '延伸資源'), h('p', { class: 'small muted' }, E.resources_note.text),
      E.resources.map(g => h('section', null, h('h3', null, g.stage), h('div', { class: 'table-scroll' }, h('table', { class: 'data' },
        h('tr', null, ['序', '資源名稱／主題', '內容摘要', '來源', '用途', '先備'].map(x => h('th', null, x))),
        g.items.map(r => h('tr', null, h('td', { class: 'c' }, r.no), h('td', null, r.name), h('td', null, r.summary),
          h('td', null, r.url2 ? [r.source + ' ', h('a', { href: r.url, target: '_blank', rel: 'noopener' }, '第3章'), '／', h('a', { href: r.url2, target: '_blank', rel: 'noopener' }, '第4章')] : r.url ? h('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.source) : r.source),
          h('td', null, r.use), h('td', null, r.prereq))))))),
      h('p', null, E.footer.text),
      h('p', { class: 'small muted' }, '外部網頁需要連網才能開啟；本教材其他內容可離線使用。'));
  }

  /* ── 教師總覽 ── */
  function teacher() {
    boot('dim', false);
    const m = main();
    if (!Mode.isT()) { m.append(h('h1', null, '教師總覽'), h('p', null, '這一頁只在教師模式顯示。請按右上角「學生模式」切換並輸入 PIN。')); return; }
    const u = D.unit, P = D.digital_plan, CQ = D.core_questions.unit, DF = D.difficulties;
    m.append(h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, '教師模式'), h('h1', null, '教師總覽'),
      h('p', { class: 'lede' }, '全單元的困難速查、提示階梯、AI 規則、驗收情境、素材授權與交付檢核。')));
    m.append(h('h2', null, '學習困難與引導速查'), kvList([['設計者／日期', DF.meta.designer.text], ['領域／年段', DF.meta.level.text], ['節次／活動', DF.meta.periods.text], ['學習重點', DF.meta.focus.text], ['說明', DF.meta.note.text + ' ' + DF.meta.ladder_rule.text]]),
      h('div', { class: 'table-scroll' }, h('table', { class: 'data' }, h('tr', null, ['節次', '學習困難', '學生表現', '引導方式', '改善判準'].map(x => h('th', null, x))),
        DF.quick.map(d => h('tr', null, h('td', null, '第' + d.lesson + '節'), h('td', null, d.name), h('td', null, d.student), h('td', null, d.guide), h('td', null, d.criterion))))),
      DF.ladders.map(l => h('section', null, h('h3', null, `單項引導：${l.name}（${l.question}）`), h('p', null, l.student + '　學習重點：' + l.focus),
        h('table', { class: 'data' }, h('tr', null, ['提示層次', '提問或行動', '對照材料'].map(x => h('th', null, x))), l.levels.map(v => h('tr', null, h('td', null, v.level + ' ' + v.name), h('td', null, v.prompt), h('td', null, v.materials)))))),
      h('p', { class: 'small' }, '設計參考：', DF.refs.map(r => h('a', { href: r.url, target: '_blank', rel: 'noopener', style: 'margin-right:.8rem' }, r.title)), DF.disclaimer.text));
    const AR = D.ai_rules;
    m.append(h('h2', null, 'AI 追問規則（離線）'), h('ul', null, AR.principles.map(p => h('li', null, p.text))),
      h('table', { class: 'data' }, h('tr', null, ['錯誤類型', '比對詞', 'L1', 'L2', 'L3', '出處'].map(x => h('th', null, x))),
        Object.entries(AR.errors).map(([k, e]) => { const lv = e.ladder_from ? IDX.ladder[k].levels : e.levels; return h('tr', null, h('td', null, e.name), h('td', { class: 'small' }, (e.match || [e.check || '必要環節缺漏']).join('、')), lv.map(v => h('td', { class: 'small' }, v.prompt || '（依題目）')), h('td', { class: 'small' }, e.ladder_from || e.origin)); })),
      h('p', { class: 'small' }, `索取答案時的回應：「${AR.answer_request.reply}」　轉教師：「${AR.handoff}」`));
    m.append(h('h2', null, '評量與學習記錄、驗收（02、08）'),
      h('dl', { class: 'kv' }, [['交付項目', P.delivery.items.text], ['學習紀錄', P.delivery.record_fields.text], ['查看與匯出', P.delivery.export.text], ['保管與期限', P.delivery.custody.text], ['工程回填：技術做法', P.delivery.engineer_fill.tech + '→ 本網站：離線規則提示（可在 config.js 接真實 AI）、雙擊即開的靜態網頁、localStorage 暫存、JSON／CSV 匯出。'], ['工程回填：待確認', P.delivery.engineer_fill.pending]].map(([k, v]) => [h('dt', null, k), h('dd', null, v)])),
      h('p', { class: 'small' }, P.delivery.acceptance_note.text),
      h('table', { class: 'data' }, h('tr', null, ['序', '測試情境', '預期結果', '實測結果'].map(x => h('th', null, x))), P.delivery.acceptance.map(a => h('tr', null, h('td', null, a.no), h('td', null, a.case), h('td', null, a.expect), h('td', null, '見 TEST.md')))),
      h('p', { class: 'small' }, '格式參考：', P.format_refs.map(r => h('a', { href: r.url, target: '_blank', rel: 'noopener', style: 'margin-right:.8rem' }, r.title))),
      h('p', null, T(u.digital_record)));
    m.append(h('h2', null, '附件與交付'), h('table', { class: 'data' }, h('tr', null, ['序', '附件／素材名稱', '用途／使用位置', '作者／來源授權', '檔名／位置'].map(x => h('th', null, x))),
      u.attachments.map(a => h('tr', null, h('td', null, a.id), h('td', null, a.name), h('td', null, a.use), h('td', null, a.license), h('td', { class: 'small' }, a.location + '（檔案未附）')))),
      h('p', null, h('strong', null, u.delivery_checklist.label + '：')), h('ul', null, u.delivery_checklist.items.map(x => h('li', null, h('label', null, h('input', { type: 'checkbox' }), ' ', x)))),
      h('p', null, h('strong', null, '知識節點精確性檢核（01）：')), h('ul', null, ['名詞與定義一致', '因果或關係正確', '適用條件完整', '前後概念連貫', '關鍵說法有依據'].map(x => h('li', null, h('label', null, h('input', { type: 'checkbox' }), ' ', x)))));
    m.append(h('h2', null, '核心題目配置（05）'), h('h3', null, '單元基本資料'), kvList([['領域與科目', CQ.subject.text], ['年級與節數', CQ.grade.text], ['主要學習目標', CQ.goal.text], ['內容範圍與邊界', CQ.scope.text], ['預計題數', CQ.count.text], ['主要功能', CQ.functions.text], ['使用階段', CQ.stages.text], ['學生證據', CQ.evidence_types.text], ['來源', CQ.source_note.text]]));
    const AS = D.assets;
    m.append(h('h2', null, '素材與授權總表（07A）'), h('p', { class: 'small' }, AS.basic.text), h('ul', { class: 'small' }, AS.notes.map(n => h('li', null, n.text))),
      h('div', { class: 'table-scroll' }, h('table', { class: 'data' }, h('tr', null, ['編號', '類型', '來源類型', '素材與檔案位置', '知識節點與用途', '使用需求與來源', '作者／授權', '網站呈現'].map(x => h('th', null, x))),
        AS.items.map(a => { const r = D.layout.asset_render[a.id] || {}; return h('tr', null, h('td', { class: 'mono' }, a.id), h('td', null, a.type), h('td', null, a.kind), h('td', { class: 'small' }, a.file), h('td', { class: 'small' }, a.use), h('td', { class: 'small' }, a.req || ''),
          h('td', { class: 'small' }, `${a.author}｜${a.license}`, a.url ? [' ', h('a', { href: a.url, target: '_blank', rel: 'noopener' }, '來源')] : null), h('td', { class: 'small' }, r.web === false ? '不上網站' : r.photo ? '照片' + (r.comp ? '＋重製' : '') : r.gallery ? '組圖' : r.comp ? '重製' : '原檔', r.note ? '：' + r.note : '')); }))),
      h('h3', null, '教材與素材對照（08）'), h('table', { class: 'data' }, h('tr', null, ['代碼', '教材位置', '名稱', '使用方式', '對應'].map(x => h('th', null, x))),
        AS.alias_from_08.map(a => h('tr', null, h('td', null, a.alias), h('td', null, a.where), h('td', null, a.name), h('td', null, a.use), h('td', null, a.maps_to)))));
  }

  /* ── 我的紀錄 ── */
  function csvEscape(s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function recToRows(rec) {
    const rows = [], Fm = F();
    for (const [qid, A] of Object.entries(rec.answers || {})) {
      const q = IDX.q[qid], act = IDX.act[qid]; if (!q) continue;
      const v0 = A.versions[0], vl = A.versions[A.versions.length - 1];
      const ai = (rec.ai || {})[qid] || { history: [] };
      rows.push({ student_code: rec.student_code, lesson: act.lesson, activity_id: act.id, flow_08: ['L2-Q1', 'L2-Q2', 'L2-Q3', 'L2-Q4'].includes(qid) ? 'ACT01' : '', question_id: qid, question_label: q.label,
        draft: Fm.textOf(q, v0.data), draft_time: v0.time, versions: A.versions.length,
        revision: A.versions.length > 1 ? Fm.textOf(q, vl.data) : '', revision_reason: A.versions.length > 1 ? A.versions.slice(1).map(v => v.reason).filter(Boolean).join('／') : '', revision_time: A.versions.length > 1 ? vl.time : '',
        operations: (rec.ops || []).filter(o => o.target === qid).map(o => `${o.time} ${o.type}`).join('；'),
        ai_dialogue: ai.history.map(m => `${m.role === 'ai' ? 'AI' : '學生'}：${m.text}`).join(' ｜ '),
        hint_history: ai.history.filter(m => m.role === 'ai').map(m => m.level !== '—' ? m.level : m.kind === 'redirect' ? '索取答案→引回觀察' : m.kind === 'done' ? '可收尾' : '轉教師').join(' → '),
        teacher_handoff: ai.handoff ? '是' : '', reveal_time: (rec.reveals || {})[qid] || '', material_version: rec.material_version });
    }
    return rows.sort((a, b) => a.lesson - b.lesson || a.question_id.localeCompare(b.question_id, 'zh-Hant', { numeric: true }));
  }
  function download(name, text, type) {
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove();
  }
  function record() {
    boot('dim', false);
    const m = main(); const rec = Store.rec;
    m.append(h('div', { class: 'page-head' }, h('div', { class: 'eyebrow' }, '學習紀錄'), h('h1', null, '我的紀錄'),
      h('p', { class: 'lede' }, '作答、修訂前後稿、AI 追問和揭圖時間都存在這台電腦的瀏覽器裡。下課前下載一份交給老師；用共用電腦的話，下載後可以清除。')));
    if (!rec) { m.append(h('p', null, '還沒有輸入學生代碼。'), h('button', { class: 'btn primary', onclick: () => I.askCode(true) }, '輸入學生代碼')); }
    else {
      const rows = recToRows(rec);
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '');
      m.append(h('div', { class: 'controls' },
        h('button', { class: 'btn primary', onclick: () => { Store.op('export', 'json'); download(`干涉與繞射_${rec.student_code}_${stamp}.json`, JSON.stringify(rec, null, 1), 'application/json'); } }, '下載 JSON（完整紀錄）'),
        h('button', { class: 'btn', onclick: () => { Store.op('export', 'csv'); const cols = Object.keys(rows[0] || { student_code: '' }); download(`干涉與繞射_${rec.student_code}_${stamp}.csv`, '﻿' + [cols.join(','), ...rows.map(r => cols.map(c => csvEscape(r[c])).join(','))].join('\n'), 'text/csv'); } }, '下載 CSV（每題一列）'),
        h('button', { class: 'btn quiet', onclick: () => I.askCode(true) }, '切換代碼'),
        h('button', { class: 'btn quiet', onclick: () => { if (confirm(`確定清除代碼 ${rec.student_code} 在這台電腦上的所有紀錄？清除後無法復原，請先下載。`)) { Store.clear(rec.student_code); location.reload(); } } }, '清除這台電腦上的紀錄')),
        h('p', { class: 'small muted' }, `代碼 ${rec.student_code}｜建立 ${fmtTime(rec.created)}｜最後更新 ${fmtTime(rec.updated)}｜${rec.material_version}`));
      if (!rows.length) m.append(h('p', null, '還沒有儲存任何作答。'));
      else m.append(h('div', { class: 'table-scroll' }, h('table', { class: 'data' }, h('tr', null, ['節次', '題號', '初稿', '最新修訂', 'AI 提示歷程', '揭圖時間'].map(x => h('th', null, x))),
        rows.map(r => h('tr', null, h('td', { class: 'c' }, r.lesson), h('td', null, r.question_label), h('td', { class: 'small', style: 'white-space:pre-wrap' }, r.draft), h('td', { class: 'small', style: 'white-space:pre-wrap' }, r.revision + (r.revision_reason ? '\n理由：' + r.revision_reason : '')),
          h('td', { class: 'small' }, r.hint_history + (r.teacher_handoff ? '（已轉教師）' : '')), h('td', { class: 'small' }, fmtTime(r.reveal_time)))))));
    }
    const others = Store.codes().filter(c => !rec || c !== rec.student_code);
    if (others.length) m.append(h('p', { class: 'small muted' }, '這台電腦上還有其他代碼的紀錄：' + others.join('、')));
    // 教師：匯入多份 JSON
    if (Mode.isT()) {
      const out = h('div');
      const inp = h('input', { type: 'file', accept: '.json', multiple: true, 'aria-label': '選擇學生 JSON 檔' });
      inp.addEventListener('change', async () => {
        const all = [];
        for (const f of inp.files) { try { all.push(...recToRows(JSON.parse(await f.text()))); } catch (e) { out.append(h('p', { class: 'status warn' }, f.name + ' 不是本教材的紀錄檔。')); } }
        out.innerHTML = ''; if (!all.length) return;
        const cols = Object.keys(all[0]);
        out.append(h('button', { class: 'btn', onclick: () => download('干涉與繞射_全班.csv', '﻿' + [cols.join(','), ...all.map(r => cols.map(c => csvEscape(r[c])).join(','))].join('\n'), 'text/csv') }, '下載合併 CSV'),
          h('div', { class: 'table-scroll' }, h('table', { class: 'data' }, h('tr', null, ['代碼', '節', '題號', '初稿', '修訂', '提示歷程', '轉教師'].map(x => h('th', null, x))),
            all.map(r => h('tr', null, h('td', null, r.student_code), h('td', null, r.lesson), h('td', null, r.question_label), h('td', { class: 'small' }, r.draft), h('td', { class: 'small' }, r.revision), h('td', { class: 'small' }, r.hint_history), h('td', null, r.teacher_handoff))))));
      });
      m.append(I.tOnly('匯入全班紀錄', h('p', { class: 'small' }, '選多個學生下載的 JSON，合併成一張表。'), inp, out));
    }
  }

  window.IDRPages = { index, lesson, assessment, extension, teacher, record };
})();
