// 在瀏覽器主控台貼上執行（教師模式下），會回傳本頁所有可見與隱藏文字、替代文字與連結，供 coverage.py 比對。
(() => {
  document.querySelectorAll('details').forEach(d => d.open = true);
  const attrs = [...document.querySelectorAll('[alt],[aria-label],[title],[placeholder]')].map(e => [e.getAttribute('alt'), e.getAttribute('aria-label'), e.getAttribute('title'), e.getAttribute('placeholder')].filter(Boolean).join(' '));
  const hrefs = [...document.querySelectorAll('a[href]')].map(a => a.href);
  return { page: location.pathname.split('/').pop(), mode: localStorage.getItem('idr:v1:mode'), text: document.body.innerText, attrs, hrefs };
})();
