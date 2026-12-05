#!/usr/bin/env python3
"""add_nav.py — 幫根目錄的 YYYY-MM-DD.html 與 index.html 加上（或更新）「前一天／日期選單／後一天」導覽列。

用法：python3 scripts/add_nav.py        （在 repo 根目錄執行；冪等，可重複執行）

- 導覽列用 <!--nav-->…<!--/nav--> 標記，重跑只會替換標記內的內容，不會重複加。
- index.html 視為「最新一天」的副本：選單選到最新日期，後一天停用。
- 頁面若已自帶舊式導覽（id="sel"，舊的多日合集頁），不動它。
- 全部行內 CSS，翻頁用一般連結、日期選單用行內 onchange（不需要 <script> 或外部檔）。
- 每次產生新頁面後（以及同步進 main 後）都要跑一次，讓舊頁面的「後一天」連到新頁面。
- 同時會在 </body> 前加上 <!--m--><script src="mobile.js" defer></script><!--/m-->（手機閱讀模式，
  ≤768px 才生效：若該領域有 .dn-mobile-summary，長導言整段藏在「看全文／收起」後面；沒有摘要則
  仍是三行截斷加「看全文」。評語同樣先收成三行；文章卡片與小額外閱讀完整顯示；桌面與無 JS 時，
  長導言都還在，摘要只在手機看得到）。所以只要照常跑這支腳本，之後每一天的新頁面都會自動套用。
- 也會把「已排除內容」「來源抓取失敗」等診斷說明框標上 class="dn-notice」，並在 <head> 注入
  <!--n--><style>…</style><!--/n-->：診斷框在任何寬度都不顯示；.dn-mobile-summary 只在 ≤768px
  顯示（>768px 為 display:none，避免桌面閃一下）。不改框內文字；「今日 30 秒重點」、領域導言、
  評語、卡片、頁尾統計都不會被藏起來。
"""
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATED = re.compile(r"^(\d{4}-\d{2}-\d{2})\.html$")
WEEKDAYS = "一二三四五六日"
# 風格 token（與 STYLE.md 一致）
BG, CARD, INK, MUTE, LINE = "#f2f0ea", "#fffdf9", "#1c1b19", "#6b6459", "#ddd8cc"
MONO = "ui-monospace,SFMono-Regular,Consolas,monospace"
MAXW = "820px"
START, END = "<!--nav-->", "<!--/nav-->"
MOBILE = '<!--m--><script src="mobile.js" defer></script><!--/m-->'
MOBILE_RE = re.compile(r"<!--m-->.*?<!--/m-->", re.S)
NOTICE = (
    '<!--n--><style>'
    '.dn-notice{display:none!important}'
    '.dn-mobile-summary{display:none}'
    '@media (max-width:768px){'
    ".dn-mobile-summary{display:block;margin:0 0 10px;"
    "font-family:-apple-system,BlinkMacSystemFont,'PingFang TC','Microsoft JhengHei',"
    "'Noto Sans TC',Helvetica,Arial,sans-serif;font-size:14.5px;line-height:1.7;color:#1c1b19}"
    '.dn-mobile-summary ul{margin:0;padding:0 0 0 1.25em}'
    '.dn-mobile-summary li{margin:.25em 0}'
    '}'
    '</style><!--/n-->'
)
NOTICE_RE = re.compile(r"<!--n-->.*?<!--/n-->", re.S)
NOTICE_STYLE = ("border:1px solid #ddd8cc", "border-radius:6px", "padding:12px 16px")


def label(d: str) -> str:
    dt = datetime.strptime(d, "%Y-%m-%d")
    return f"{dt.month}/{dt.day}（{WEEKDAYS[dt.weekday()]}）"


def link(href, text, enabled):
    base = (f"font-family:{MONO};font-size:12px;border:1px solid {LINE};border-radius:4px;"
            f"padding:6px 10px;text-decoration:none;")
    if enabled:
        return f'<a href="{href}" style="{base}color:{INK};background-color:{CARD}">{text}</a>'
    return f'<span style="{base}color:{MUTE};background-color:{CARD};opacity:.45">{text}</span>'


def nav_html(dates, current):
    i = dates.index(current)
    older = dates[i + 1] if i + 1 < len(dates) else None   # dates 為新到舊
    newer = dates[i - 1] if i > 0 else None
    opts = "".join(
        f'<option value="{d}.html"{" selected" if d == current else ""}>{label(d)}</option>' for d in dates
    )
    sel = (f'<select aria-label="選擇日期" onchange="location.href=this.value" '
           f'style="font-family:{MONO};font-size:12px;color:{INK};background-color:{CARD};'
           f'border:1px solid {LINE};border-radius:4px;padding:6px 8px;min-width:9em">{opts}</select>')
    return (
        f'{START}<nav style="max-width:{MAXW};margin:0 auto;padding:10px 12px;display:flex;gap:8px;'
        f'align-items:center;justify-content:space-between;background-color:{BG}">'
        f'{link((older or "") + ".html" if older else "", "◀ 前一天", bool(older))}{sel}'
        f'{link((newer or "") + ".html" if newer else "", "後一天 ▶", bool(newer))}</nav>{END}'
    )


def is_notice_text(text: str) -> bool:
    t = re.sub(r"\s+", "", text)
    if "今日30秒重點" in t:
        return False
    if "已排除內容" in t:
        return True
    if "來源抓取失敗" in t:
        return True
    if "抓取失敗" in t and ("本次共有" in t or "⚠️" in t or "⚠" in t):
        return True
    return False


def mark_notices(html: str) -> str:
    """在「已排除內容」「抓取失敗」小框的開頭 div 加上 class="dn-notice"（冪等，不改框內文字）。"""
    parts = []
    pos = 0
    for m in re.finditer(r"<div(\s[^>]*)>", html, re.I):
        attrs = m.group(1) or ""
        sm = re.search(r'style="([^"]*)"', attrs, re.I)
        if not sm or not all(n in sm.group(1) for n in NOTICE_STYLE):
            continue
        close = html.find("</div>", m.end())
        if close < 0:
            continue
        inner = html[m.end():close]
        if "<div" in inner.lower():
            continue
        text = re.sub(r"<[^>]+>", "", inner)
        if not is_notice_text(text):
            continue
        if re.search(r"""\bclass\s*=\s*["'][^"']*\bdn-notice\b""", attrs, re.I):
            continue
        if re.search(r"\bclass\s*=", attrs, re.I):
            new_open = "<div" + re.sub(r'class="([^"]*)"', r'class="\1 dn-notice"', attrs, count=1, flags=re.I) + ">"
        else:
            new_open = '<div class="dn-notice"' + attrs + ">"
        parts.append(html[pos:m.start()])
        parts.append(new_open)
        pos = m.end()
    parts.append(html[pos:])
    return "".join(parts)


def inject_notice_css(html: str) -> str:
    if NOTICE_RE.search(html):
        return NOTICE_RE.sub(lambda m: NOTICE, html, count=1)
    m = re.search(r"</head>", html, re.I)
    if m:
        return html[: m.start()] + NOTICE + html[m.start():]
    return html


def apply(path: Path, dates, current) -> bool:
    s = original = path.read_text(encoding="utf-8")
    if 'id="sel"' in s:          # 舊式合集頁，自帶導覽
        return False
    block = nav_html(dates, current)
    # 清掉標記以外、手工加過的舊導覽（<nav>…</nav>），避免出現兩條
    parts = re.split("(" + re.escape(START) + r".*?" + re.escape(END) + ")", s, flags=re.S)
    s = "".join(p if p.startswith(START) else re.sub(r"<nav\b.*?</nav>", "", p, flags=re.S) for p in parts)
    if START in s:
        new = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda m: block, s, count=1, flags=re.S)
    else:
        m = re.search(r"<body[^>]*>", s, re.I)
        if not m:
            return False
        new = s[: m.end()] + block + s[m.end():]
    # 手機閱讀模式 script（冪等：有標記就原地更新，沒有就加在 </body> 前）
    if MOBILE_RE.search(new):
        new = MOBILE_RE.sub(lambda m: MOBILE, new, count=1)
    else:
        i = new.lower().rfind("</body>")
        if i >= 0:
            new = new[:i] + MOBILE + new[i:]
    # 隱藏「已排除內容」「抓取失敗」診斷框（<head> 的 CSS，無 JS 也不會閃一下）
    new = inject_notice_css(mark_notices(new))
    if new == original:
        return False
    path.write_text(new, encoding="utf-8")
    return True


def main() -> None:
    dates = sorted((m.group(1) for f in ROOT.iterdir() if (m := DATED.match(f.name))), reverse=True)
    if not dates:
        print("no dated pages"); return
    changed = []
    for d in dates:
        if apply(ROOT / f"{d}.html", dates, d):
            changed.append(f"{d}.html")
    idx = ROOT / "index.html"
    if idx.exists() and apply(idx, dates, dates[0]):
        changed.append("index.html")
    print("updated:", ", ".join(changed) or "(none)")


if __name__ == "__main__":
    sys.exit(main())
