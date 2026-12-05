/* mobile.js — daily-news 手機閱讀模式（漸進增強）
 * 由 scripts/add_nav.py 自動加進每個日期頁面與 index.html（<!--m-->…<!--/m-->）。
 * 頁面本身一個字都不改：版面由這支程式在 ≤768px 時用 CSS 收合、加按鈕。
 * 桌面（>768px）所有新增元素都是 display:none、所有收合規則都在 media query 內 → 與原本完全相同。
 * 沒有 JS → 什麼都不會被收合，全部內容照常顯示。
 * 偵測依據是 STYLE.md 規定的版面：Top N 方格卡片（display:grid 的子 div）、領域導言、評語、小額外閱讀。
 */
(function () {
  'use strict';
  var KEY = 'dn-mode';           // 'compact'（精簡，預設）| 'full'（完整）
  var BP = '(max-width:768px)';
  var wrap = document.body && document.body.querySelector('div > div[style*="max-width:820px"]');
  if (!wrap) return;
  var grids = [].slice.call(wrap.querySelectorAll('div[style*="display:grid"]'));
  if (!grids.length) return;     // 舊式合集頁、非 Top N 版型：不動

  /* ---------- CSS（只在手機寬度生效；元件在桌面是 display:none） ---------- */
  var css = [
    '.dn-bar,.dn-btn,.dn-chev{display:none}',
    '@media ' + BP + '{',
    'html{-webkit-text-size-adjust:100%}',
    '.dn-bar{display:flex;position:sticky;top:0;z-index:50;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;background:#f2f0ea;border-bottom:1px solid #ddd8cc;font:13px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;color:#1c1b19}',
    '.dn-seg{display:flex;border:1px solid #1c1b19;border-radius:6px;overflow:hidden}',
    '.dn-seg button{font:inherit;font-size:14px;min-width:72px;min-height:40px;padding:0 14px;border:0;background:#fffdf9;color:#1c1b19;cursor:pointer}',
    '.dn-seg button+button{border-left:1px solid #1c1b19}',
    '.dn-seg button[aria-pressed=true]{background:#1c1b19;color:#fffdf9}',
    '.dn-pad{padding-left:14px!important;padding-right:14px!important}',
    '.dn-mg{margin-left:14px!important;margin-right:14px!important}',
    '.dn-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex:none;min-width:64px;min-height:40px;padding:0 10px;border:1px solid #ddd8cc;border-radius:6px;background:#f7f5ef;color:#374151;font:13px/1 ui-monospace,SFMono-Regular,Consolas,monospace;cursor:pointer}',
    '.dn-btn.dn-block{display:flex;width:100%;margin:8px 0 0}',
    '.dn-sec{position:relative}',
    '.dn-sec>table{cursor:pointer;width:calc(100% - 78px)}',
    '.dn-chev{display:inline-flex;position:absolute;top:12px;right:10px;min-width:64px;min-height:40px;align-items:center;justify-content:center;border:1px solid #ddd8cc;border-radius:6px;background:#fffdf9;color:#374151;font:13px/1 ui-monospace,SFMono-Regular,Consolas,monospace;cursor:pointer}',
    '.dn-sec.dn-closed>:not(table):not(.dn-chev){display:none!important}',
    '.dn-sec.dn-closed>table{margin-bottom:0!important}',
    '.dn-card:not(.dn-open) .dn-more{display:none!important}',
    '.dn-card{cursor:pointer}',
    '.dn-card .dn-title{font-size:15.5px!important;line-height:1.55!important}',
    '.dn-card .dn-meta{display:flex!important;align-items:center;justify-content:space-between;gap:8px;font-size:12px!important;margin:4px 0 0!important}',
    '.dn-card .dn-fs{font-size:14px!important;line-height:1.85!important}',
    '.dn-clamp:not(.dn-open){display:-webkit-box!important;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.dn-box:not(.dn-open){max-height:68px;overflow:hidden;position:relative}',
    '.dn-btn.dn-boxbtn{width:calc(100% - 28px);margin:8px 14px 0}',
    '.dn-fold:not(.dn-open) .dn-more{display:none!important}',
    '.dn-fold .dn-fs{font-size:13.5px!important}',
    'a{overflow-wrap:anywhere}',
    '}'
  ].join('\n');
  var st = document.createElement('style');
  st.setAttribute('data-dn-mobile', '');
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- 工具 ---------- */
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function px(e, p) { return parseFloat(e.style[p]) || 0; }
  function kids(e) { return [].slice.call(e.children); }
  var toggles = [];   // {el, btn, openLabel, closeLabel}

  function reg(target, btn, openLabel, closeLabel) {
    var t = { el: target, btn: btn, o: openLabel, c: closeLabel };
    toggles.push(t); paint(t); return t;
  }
  function paint(t) {
    var open = t.el.classList.contains('dn-open');
    t.btn.textContent = open ? t.c : t.o;
    t.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function setOpen(target, open) {
    target.classList.toggle('dn-open', open);
    for (var i = 0; i < toggles.length; i++) if (toggles[i].el === target) paint(toggles[i]);
  }
  function flip(target) { setOpen(target, !target.classList.contains('dn-open')); }

  /* ---------- 套用到頁面元素 ---------- */
  // 版面邊距：30px 的左右留白在手機上太浪費
  kids(wrap).forEach(function (c) {
    if (px(c, 'paddingLeft') === 30) c.classList.add('dn-pad');
    if (px(c, 'marginLeft') === 30) c.classList.add('dn-mg');
  });

  // Top N 卡片
  grids.forEach(function (g) {
    kids(g).forEach(function (card) {
      var pad = null;
      kids(card).forEach(function (c) { if (c.tagName === 'DIV' && !pad) pad = c; });
      if (!pad) return;
      var pk = kids(pad);
      if (pk.length < 3) return;         // 只有標題＋來源：不需要收合
      card.classList.add('dn-card');
      // 圖片連結（卡片裡 padding 區塊之前的 <a><img>）
      kids(card).forEach(function (c) { if (c !== pad && c.tagName === 'A') c.classList.add('dn-more'); });
      pk[0].classList.add('dn-title');
      pk[1].classList.add('dn-meta');
      for (var i = 2; i < pk.length; i++) {
        pk[i].classList.add('dn-more');
        var fs = parseFloat(pk[i].style.fontSize);
        if (fs >= 12.4 && fs <= 13.6) pk[i].classList.add('dn-fs');
      }
      var b = el('button', 'dn-btn'); b.type = 'button';
      pk[1].appendChild(b);
      reg(card, b, '展開 ▾', '收合 ▴');
    });
  });

  // 頁首的「已排除內容」「抓取失敗」說明框：手機上先收成三行
  kids(wrap).forEach(function (c) {
    var s = c.getAttribute('style') || '';
    if (c.tagName !== 'DIV' || !/border:1px solid #ddd8cc/.test(s) || !/border-radius:6px/.test(s) || c.querySelector('a,table,div')) return;
    if (c.textContent.length < 60) return;
    c.classList.add('dn-box');
    var b = el('button', 'dn-btn dn-block'); b.type = 'button';
    c.parentNode.insertBefore(b, c.nextSibling);
    b.classList.add('dn-boxbtn');
    reg(c, b, '看完整說明 ▾', '收起說明 ▴');
    b.addEventListener('click', function () { flip(c); });
  });

  // 領域區塊：標題可收合；導言、評語、小額外閱讀各自精簡
  kids(wrap).forEach(function (sec) {
    var g = sec.querySelector(':scope > div[style*="display:grid"]');
    var head = sec.firstElementChild;
    if (!g || !head || head.tagName !== 'TABLE') return;
    sec.classList.add('dn-sec');
    var cv = el('button', 'dn-chev'); cv.type = 'button';
    sec.insertBefore(cv, head.nextSibling);
    var set = function () {
      var closed = sec.classList.contains('dn-closed');
      cv.textContent = closed ? '展開 ▾' : '收合 ▴';
      cv.setAttribute('aria-expanded', closed ? 'false' : 'true');
    };
    sec._sync = set; set();
    var go = function () { sec.classList.toggle('dn-closed'); set(); };
    cv.addEventListener('click', function (e) { e.stopPropagation(); go(); });
    head.addEventListener('click', go);

    kids(sec).forEach(function (c) {
      var s = c.getAttribute('style') || '';
      if (c.tagName !== 'DIV' || c === g) return;
      var isIntro = /Georgia/.test(s) && /line-height:1\.9/.test(s);
      var isReview = /background-color:#f5f3ff/.test(s);
      var isExtra = /background-color:#f7f5ef/.test(s) && /dashed/.test(s);
      if (isIntro) {
        c.classList.add('dn-clamp');
        var b = el('button', 'dn-btn dn-block'); b.type = 'button';
        c.parentNode.insertBefore(b, c.nextSibling);
        reg(c, b, '看完整導言 ▾', '收起導言 ▴');
        b.addEventListener('click', function () { flip(c); });
      } else if (isReview) {
        var sp = c.querySelector(':scope > span');
        if (!sp) return;
        sp.classList.add('dn-clamp');
        var b2 = el('button', 'dn-btn dn-block'); b2.type = 'button';
        c.appendChild(b2);
        reg(sp, b2, '看完整評語 ▾', '收起評語 ▴');
        b2.addEventListener('click', function () { flip(sp); });
      } else if (isExtra) {
        var ck = kids(c);
        if (ck.length < 2) return;
        c.classList.add('dn-fold');
        for (var i = 1; i < ck.length; i++) {
          ck[i].classList.add('dn-more');
          var f = parseFloat(ck[i].style.fontSize);
          if (f >= 12.4 && f <= 13.6) ck[i].classList.add('dn-fs');
        }
        var n = ck[1].querySelectorAll('a').length;
        var b3 = el('button', 'dn-btn dn-block'); b3.type = 'button';
        ck[0].parentNode.insertBefore(b3, ck[1]);
        reg(c, b3, '展開 ' + n + ' 篇 ▾', '收合 ▴');
        b3.addEventListener('click', function () { flip(c); });
      }
    });
  });

  // 卡片點擊：卡片上非連結、非按鈕的地方都能展開／收合；按鈕自己也走這裡
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    var card = t.closest('.dn-card');
    if (!card || t.closest('a')) return;
    if (!window.matchMedia(BP).matches) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && String(sel).length > 0) return;   // 正在選字就不要收合
    flip(card);
  });

  /* ---------- 頂部固定列：精簡／完整 ---------- */
  var mode = 'compact';
  try { mode = localStorage.getItem(KEY) === 'full' ? 'full' : 'compact'; } catch (_) {}
  var bar = el('div', 'dn-bar');
  bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '閱讀模式');
  bar.appendChild(el('span', null, '手機閱讀模式'));
  var seg = el('div', 'dn-seg');
  var bc = el('button', null, '精簡'), bf = el('button', null, '完整');
  bc.type = bf.type = 'button';
  seg.appendChild(bc); seg.appendChild(bf); bar.appendChild(seg);
  var nav = document.body.querySelector('nav');
  if (nav && nav.parentNode === document.body) document.body.insertBefore(bar, nav.nextSibling);
  else document.body.insertBefore(bar, document.body.firstChild);

  function apply(m, save) {
    mode = m;
    var open = m === 'full';
    toggles.forEach(function (t) { setOpen(t.el, open); });
    [].forEach.call(wrap.querySelectorAll('.dn-sec'), function (s) { s.classList.remove('dn-closed'); if (s._sync) s._sync(); });
    bc.setAttribute('aria-pressed', open ? 'false' : 'true');
    bf.setAttribute('aria-pressed', open ? 'true' : 'false');
    if (save) { try { localStorage.setItem(KEY, m); } catch (_) {} }
  }
  bc.addEventListener('click', function () { apply('compact', true); });
  bf.addEventListener('click', function () { apply('full', true); });
  apply(mode, false);
})();
