/* mobile.js — daily-news 手機閱讀模式（漸進增強）
 * 由 scripts/add_nav.py 自動加進每個日期頁面與 index.html（<!--m-->…<!--/m-->）。
 * 頁面本身一個字都不改：只在 ≤768px 時收合長段散文。
 * 領域若有緊鄰導言前方的 .dn-mobile-summary：手機上只顯示短摘要，長導言整段藏在「看全文／收起」後面。
 * 沒有摘要（舊頁面，或漏加）：維持三行截斷加「看全文」。評語同樣先收成三行。
 * 文章卡片與小額外閱讀完整顯示，不做展開。「已排除內容」「抓取失敗」由 head CSS 隱藏，這裡不管。
 * 桌面（>768px）摘要為 display:none（head CSS）、按鈕為 display:none、長導言完整顯示 → 與原本完全相同。
 * 沒有 JS → 長導言與評語都不會被收合；手機上仍看得到短摘要（head CSS），長導言也在。
 */
(function () {
  'use strict';
  var BP = '(max-width:768px)';
  var wrap = document.body && document.body.querySelector('div > div[style*="max-width:820px"]');
  if (!wrap) return;
  if (!wrap.querySelector('div[style*="display:grid"]')) return;  // 舊式合集頁、非 Top N 版型：不動

  var css = [
    '.dn-btn{display:none}',
    '@media ' + BP + '{',
    'html{-webkit-text-size-adjust:100%}',
    '.dn-pad{padding-left:14px!important;padding-right:14px!important}',
    '.dn-mg{margin-left:14px!important;margin-right:14px!important}',
    '.dn-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:40px;margin:8px 0 0;padding:0 10px;border:1px solid #ddd8cc;border-radius:6px;background:#f7f5ef;color:#374151;font:13px/1 ui-monospace,SFMono-Regular,Consolas,monospace;cursor:pointer}',
    '.dn-clamp:not(.dn-open){display:-webkit-box!important;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.dn-intro-hide:not(.dn-open){display:none!important}',
    'a{overflow-wrap:anywhere}',
    '}'
  ].join('\n');
  var st = document.createElement('style');
  st.setAttribute('data-dn-mobile', '');
  st.textContent = css;
  document.head.appendChild(st);

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function px(e, p) { return parseFloat(e.style[p]) || 0; }
  function kids(e) { return [].slice.call(e.children); }
  function paint(t) {
    var open = t.el.classList.contains('dn-open');
    t.btn.textContent = open ? t.c : t.o;
    t.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function flip(t) {
    t.el.classList.toggle('dn-open');
    paint(t);
  }
  function attach(target, btn, openLabel, closeLabel) {
    var t = { el: target, btn: btn, o: openLabel, c: closeLabel };
    target.classList.add('dn-clamp');
    paint(t);
    btn.addEventListener('click', function () { flip(t); });
    // 已能在三行內顯示完的就不要放按鈕
    if (window.matchMedia(BP).matches) {
      var overflow = target.scrollHeight > target.clientHeight + 1;
      if (!overflow) { btn.remove(); target.classList.remove('dn-clamp'); return; }
    }
  }

  // 版面邊距：30px 的左右留白在手機上太浪費
  kids(wrap).forEach(function (c) {
    if (px(c, 'paddingLeft') === 30) c.classList.add('dn-pad');
    if (px(c, 'marginLeft') === 30) c.classList.add('dn-mg');
  });

  // 領域導言、評語（小額外閱讀與文章卡片不動；診斷說明框由 CSS 隱藏，這裡不管）
  kids(wrap).forEach(function (sec) {
    var g = sec.querySelector(':scope > div[style*="display:grid"]');
    if (!g) return;
    kids(sec).forEach(function (c) {
      var s = c.getAttribute('style') || '';
      if (c.tagName !== 'DIV' || c === g) return;
      var isIntro = /Georgia/.test(s) && /line-height:1\.9/.test(s);
      var isReview = /background-color:#f5f3ff/.test(s);
      if (isIntro) {
        var b = el('button', 'dn-btn'); b.type = 'button';
        c.parentNode.insertBefore(b, c.nextSibling);
        var prev = c.previousElementSibling;
        var hasSummary = prev && prev.classList && prev.classList.contains('dn-mobile-summary');
        if (hasSummary) {
          var t = { el: c, btn: b, o: '看全文 ▾', c: '收起 ▴' };
          c.classList.add('dn-intro-hide');
          paint(t);
          b.addEventListener('click', function () { flip(t); });
        } else {
          attach(c, b, '看全文 ▾', '收起 ▴');
        }
      } else if (isReview) {
        var sp = c.querySelector(':scope > span');
        if (!sp) return;
        var b2 = el('button', 'dn-btn'); b2.type = 'button';
        c.appendChild(b2);
        attach(sp, b2, '看全文 ▾', '收起 ▴');
      }
    });
  });
})();
