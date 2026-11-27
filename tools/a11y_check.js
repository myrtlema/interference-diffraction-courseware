// 學生模式檢查：教師欄位不外露、替代文字、橫向溢出、可聚焦元素
(() => {
  const T = ['答案要素', '成功規準', '教師專用', '參考答案', '雙向細目表示範', '教案時間表', 'B：同相、建設性干涉', '常見迷思與錯誤', '07B 多模態需求腳本', '工程回填'];
  const txt = document.body.innerText;
  return {
    page: location.pathname.split('/').pop(), mode: localStorage.getItem('idr:v1:mode'),
    tOnly: document.querySelectorAll('.t-only').length,
    teacherStrings: T.filter(s => txt.includes(s)),
    imgNoAlt: [...document.images].filter(i => !(i.getAttribute('alt') || '').trim()).map(i => i.src.split('/').pop()),
    canvasNoLabel: [...document.querySelectorAll('canvas')].filter(c => c.getAttribute('aria-hidden') !== 'true' && !c.getAttribute('aria-label')).length,
    svgNoLabel: [...document.querySelectorAll('svg')].filter(s => !s.getAttribute('aria-label')).length,
    buttonsNoName: [...document.querySelectorAll('button')].filter(b => !b.textContent.trim() && !b.getAttribute('aria-label')).length,
    inputsNoName: [...document.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=file]), textarea')].filter(i => !i.getAttribute('aria-label') && !i.getAttribute('aria-labelledby') && !i.labels?.length && !i.placeholder).length,
    overflowX: document.documentElement.scrollWidth - innerWidth,
    focusable: document.querySelectorAll('a[href], button, input, textarea, [tabindex="0"]').length,
    zoomableImgs: [...document.querySelectorAll('.asset .media img')].filter(i => i.tabIndex === 0).length + '/' + document.querySelectorAll('.asset .media img').length
  };
})();
