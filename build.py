#!/usr/bin/env python3
"""Builds the SPLITi static site, in English and in French.

src/pages/*.html (page bodies) + src/partials/*.html  ->  ./*.html with the shared header and footer.
The same pages + src/fr.txt (the French texts)         ->  fr/*.html
Run:  python3 build.py
It lists every text that has no French yet, so the two versions cannot drift apart unnoticed.

Macros you can use inside pages and partials
  {{include:name}}            drops in src/partials/name.html
  {{ic:name}} {{ic:name:20}}  icon, optional size in px
  {{ar}}                      the round arrow used inside buttons
  {{parts:4:1:64}}            payment meter: 4 parts, 1 paid, 64 px
"""
import json
import math
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
PAGES = ROOT / "src" / "pages"
PARTIALS = ROOT / "src" / "partials"

# English is written in the pages. Any other language is one text file, src/<code>.txt, and gets its own folder.
LANGS = {
    "en": {"name": "English", "folder": ""},
    "fr": {"name": "Français", "folder": "fr/", "locale": "fr-FR", "currency": "DH"},   # "MAD" here shows MAD on the French pages
}
# The web address, once there is one ("https://www.example.ma"). It adds the tags that tell Google the versions belong together.
SITE = ""

ICONS = {
  "arrow": '<path d="M5 12h14M13 6l6 6-6 6"/>',
  "check": '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  "shield": '<path d="M12 3l8 3v6c0 4.500-3.400 8.300-8 9-4.600-.7-8-4.500-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  "bell": '<path d="M6 9a6 6 0 0112 0c0 6 2.500 7 2.500 7h-17S6 15 6 9"/><path d="M10 19.500a2.200 2.200 0 004 0"/>',
  "card": '<rect x="3" y="5.500" width="18" height="13" rx="3"/><path d="M3 10h18M7 14.800h4"/>',
  "zero": '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  "bag": '<path d="M5.500 8h13l1 12h-15l1-12z"/><path d="M8.800 10.500V7.200a3.200 3.200 0 016.400 0v3.300"/>',
  "lock": '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V7.500a4 4 0 018 0V11"/>',
  "plus": '<path d="M12 5v14M5 12h14"/>',
  "close": '<path d="M6 6l12 12M18 6L6 18"/>',
  "trend": '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  "bolt": '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  "users": '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.6-3.600 3.200-5.500 6.500-5.500s5.900 1.900 6.500 5.500"/><path d="M16 4.600a3.500 3.500 0 010 6.800M18.500 14.800c1.700.7 2.800 2.300 3 5.200"/>',
  "user": '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/>',
  "home": '<path d="M4 11l8-7 8 7v8.500a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 19.500V11z"/><path d="M9.500 21v-6h5v6"/>',
  "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  "code": '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  "store": '<path d="M4 9l1.500-5h13L20 9"/><path d="M5 12v8h14v-8"/><path d="M4 9a2.700 2.700 0 005.300 0 2.700 2.700 0 005.400 0A2.700 2.700 0 0020 9"/>',
  "phone": '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>',
  "refresh": '<path d="M21 12a9 9 0 1 1-9-9c2.520 0 4.930 1 6.740 2.740L21 8"/><path d="M21 3v5h-5"/>',
  "scan": '<path d="M4 8V5.500A1.500 1.500 0 015.500 4H8M16 4h2.500A1.500 1.500 0 0120 5.500V8M20 16v2.500a1.500 1.500 0 01-1.500 1.500H16M8 20H5.500A1.500 1.500 0 014 18.500V16"/><path d="M7.500 12h9"/>',
  "search": '<circle cx="11" cy="11" r="7"/><path d="M20.500 20.500L16 16"/>',
  "heart": '<path d="M12 20s-7.500-4.600-7.500-10.300A4.200 4.200 0 0112 7a4.200 4.200 0 017.500 2.700C19.500 15.400 12 20 12 20z"/>',
  "eye": '<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  "mail": '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.500 7.500L12 13l8.500-5.500"/>',
  "file": '<path d="M7 3h7l5 5v13H7V3z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  "flag": '<path d="M5 21V4M5 4h12l-2.500 4L17 12H5"/>',
  "layers": '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  "pause": '<path d="M9 6v12M15 6v12"/>',
  "play1": '<path d="M8 5.500v13l10.500-6.500L8 5.500z"/>',
  "apple": '<path fill="currentColor" stroke="none" d="M16.400 12.600c0-2.400 2-3.500 2-3.600-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.900-.9-3.100-.8c-1.600 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3.100.7c1.300 0 2.100-1.100 2.800-2.300.9-1.300 1.300-2.600 1.300-2.600s-2.500-1-2.500-3.700zM14.200 5.500c.6-.8 1.100-1.900 1-3-1 0-2.100.6-2.800 1.400-.6.700-1.100 1.800-1 2.900 1.100.1 2.100-.5 2.800-1.300z"/>',
  "play": '<path fill="currentColor" stroke="none" d="M4 2.500v19l10-9.500L4 2.500zm11.400 8.200L6.300 1.600l11.100 6.300-2 2.800zm0 2.600l2 2.800-11.100 6.300 9.100-9.100zm3.400-4.500l2.700 1.500c.8.500.8 1.300 0 1.800l-2.700 1.500-2.200-2.400 2.200-2.400z"/>',
}


def svg(path, w=22):
    return (f'<svg width="{w}" height="{w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg>')


def arrow():
    """Round arrow for buttons: the first arrow leaves to the right while the second one arrives from the left."""
    one = svg(ICONS["arrow"], 16)
    return f'<span class="ar" aria-hidden="true">{one}{one}</span>'


def parts(n, paid=0, size=64):
    """A payment card cut into one part per payment. Paid parts are filled. App.parts in main.js draws the same one."""
    gap, big, small = (5, 8.5, 2.5) if n == 6 else (6, 13, 3.5)
    w, out = (100 - gap * (n - 1)) / n, []
    for i in range(n):
        x, a, b = i * (w + gap), big if i == 0 else small, big if i == n - 1 else small
        out.append(f'<path class="w{" on" if i < paid else ""}" d="M{x + a:.2f} 6h{w - a - b:.2f}a{b} {b} 0 0 1 {b} {b}v{88 - 2 * b:g}a{b} {b} 0 0 1 -{b} {b}'
                   f'h-{w - a - b:.2f}a{a} {a} 0 0 1 -{a} -{a}v-{88 - 2 * a:g}a{a} {a} 0 0 1 {a} -{a}z"/>')
    return f'<svg class="prt" width="{size}" height="{size}" viewBox="0 0 100 100" aria-hidden="true">{"".join(out)}</svg>'


# ---- logo: the split S, redrawn with clean curves --------------------------------------------------
S_TOP = "M328.5 67L356.500 154.600C294.300 153.300 191.900 179.100 152.200 251.400C163.500 279.600 218.900 288.700 265.800 270.900L271.600 300.900C202.400 334.900 123.100 312.800 120.800 230C119.800 139.400 203.700 68.300 328.500 67Z"
S_BOT = "M185.5 447L157.500 359.400C219.700 360.700 322.100 334.900 361.800 262.600C350.500 234.400 295.100 225.300 248.200 243.100L242.400 213.100C311.600 179.100 390.900 201.200 393.200 284C394.200 374.600 310.300 445.700 185.500 447Z"
SQUIRCLE = "M514 257C514 490.600 490.600 514 257 514C23.400 514 0 490.600 0 257C0 23.400 23.400 0 257 0C490.600 0 514 23.400 514 257Z"


def mark(size=38, bg="var(--tang)", fg="#fff"):
    return (f'<svg class="mark" width="{size}" height="{size}" viewBox="0 0 514 514" aria-hidden="true"><path fill="{bg}" d="{SQUIRCLE}"/>'
            f'<path class="s-a" fill="{fg}" d="{S_TOP}"/><path class="s-b" fill="{fg}" d="{S_BOT}"/></svg>')


def logo():
    return f'<a class="logo" href="index.html" aria-label="SPLITi home">{mark()}<span class="logo-word">SPLIT<i>i</i></span></a>'


# ---- shared header and footer ----------------------------------------------------------------------
NAV = [("how-it-works.html", "How it works", "how"), ("shop.html", "Shop", "shop"), ("business.html", "For business", "business"),
       ("app.html", "App", "app"), ("help.html", "Help", "help")]


def roll(text):
    return f'<span class="roll"><span data-t="{text}">{text}</span></span>'


def others(name, lang):
    """The same page in the other languages: (code, language name, link)."""
    up = "../" if LANGS[lang]["folder"] else ""
    return [(k, v["name"], up + v["folder"] + name) for k, v in LANGS.items() if k != lang]


def header(active, name, lang):
    cur = ' aria-current="page"'
    small = "".join(f'<a class="hdr-l" href="{u}" hreflang="{k}" lang="{k}" aria-label="{n}" data-lang>{k.upper()}</a>' for k, n, u in others(name, lang))
    full = f'<b lang="{lang}">{LANGS[lang]["name"]}</b>' + "".join(f'<a href="{u}" hreflang="{k}" lang="{k}" data-lang>{n}</a>' for k, n, u in others(name, lang))
    links = "".join(f'<a href="{h}"{cur if k == active else ""}>{roll(t)}</a>' for h, t, k in NAV)
    big = NAV + [("about.html", "About", "about")]
    mlinks = "".join(f'<li><a href="{h}"{cur if k == active else ""}><span>{t}</span></a></li>' for h, t, k in big)
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="hdr" id="hdr"><div class="hdr-in">
{logo()}
<nav class="nav" aria-label="Main">{links}</nav>
<div class="hdr-r">{small}<a class="btn btn-soft btn-sm hdr-demo" href="checkout.html">{roll("Try the demo")}</a><a class="btn btn-tang btn-sm" href="app.html">{roll("Get the app")}</a>
<button class="burger" id="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mnav"><i></i><i></i></button></div>
</div></header>
<div class="mnav" id="mnav" aria-label="Menu"><div class="mnav-bg" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<ul>{mlinks}</ul>
<div class="mnav-f"><div class="mnav-l">{full}</div><a class="btn btn-ink btn-block" href="checkout.html">Try the checkout demo</a><p>Tangier, Morocco · <a href="mailto:hello@spliti.example">hello@spliti.example</a></p></div></div>'''


FOOT = [("Shoppers", [("how-it-works.html", "How it works"), ("shop.html", "Shop"), ("app.html", "The app"), ("checkout.html", "Checkout demo")]),
        ("Business", [("business.html", "Partner with us"), ("business.html#pricing", "Pricing"), ("business.html#developers", "Developers")]),
        ("Trust", [("security.html", "Security"), ("security.html#responsible", "Responsible use"), ("help.html", "Help center")]),
        ("Company", [("about.html", "About"), ("about.html#roadmap", "Roadmap"), ("legal.html", "Terms &amp; privacy")])]


def footer(name, lang):
    cols = "".join(f'<div><h2>{h}</h2>{"".join(f"<a href={chr(34)}{u}{chr(34)}>{roll(t)}</a>" for u, t in links)}</div>' for h, links in FOOT)
    word = 'SPLIT<i>i</i>'
    more = "".join(f' · <a href="{u}" hreflang="{k}" lang="{k}" data-lang>{n}</a>' for k, n, u in others(name, lang))
    return f'''<footer class="foot"><div class="wrap">
<div class="foot-top">
<div class="foot-join"><p class="foot-h">Ready when you are.</p>
<p>Join the early-access list for the Tangier launch.</p>
<form class="js-waitlist join" novalidate><label class="sr" for="em">Email address</label>
<input id="em" type="email" required placeholder="you@email.com" autocomplete="email"><button type="submit" class="btn btn-tang btn-sm">Join the waitlist</button></form></div>
<nav class="foot-cols" aria-label="Footer">{cols}</nav>
</div></div>
<div class="giant" aria-hidden="true"><span class="g-a">{word}</span><span class="g-b">{word}</span></div>
<div class="wrap foot-bar"><span>© 2026 SPLITi · Tangier, Morocco{more}</span><span>Concept prototype · Designed to operate under Bank Al-Maghrib regulation · <a href="legal.html">Terms &amp; privacy</a></span></div>
</footer>
<div class="toast" id="toast" role="status" aria-live="polite"><span class="tick">{svg(ICONS["check"], 16)}</span><span id="toast-t"></span></div>
<div class="wipe" id="wipe" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'''


# ---- macros ----------------------------------------------------------------------------------------
def include(html):
    for _ in range(3):   # partials may include partials
        html = re.sub(r"\{\{include:([\w-]+)\}\}", lambda m: (PARTIALS / (m.group(1) + ".html")).read_text(encoding="utf-8"), html)
    return html


def expand(html):
    html = re.sub(r"\{\{parts:(\d):(\d)(?::(\d+))?\}\}", lambda m: parts(int(m.group(1)), int(m.group(2)), int(m.group(3) or 64)), html)
    html = re.sub(r"\{\{mark(?::(\d+))?\}\}", lambda m: mark(int(m.group(1) or 38)), html)
    html = re.sub(r"\{\{roll:([^}]+)\}\}", lambda m: roll(m.group(1)), html)
    html = html.replace("{{ar}}", arrow())

    def icon(m):
        name, _, w = m.group(1).partition(":")
        return svg(ICONS[name], int(w) if w else 22)
    return re.sub(r"\{\{ic:([a-z0-9:]+)\}\}", icon, html)


# ---- languages -------------------------------------------------------------------------------------
NB = "\u00a0"   # no-break space
BITS = re.compile(r"<!--.*?-->|<(?:script|style)\b.*?</(?:script|style)>|<[^>]+>|[^<]+", re.S)
ATTRS = re.compile(r'(\s(?:alt|aria-label|placeholder|data-t|data-toast|data-tags|data-suffix)=")([^"]*)')
HELD = re.compile("\ue000(\\d+)\ue001")
JS_TEXT = re.compile(r"\btr\('((?:[^'\\]|\\.)+)'")


def tidy(s):
    return re.sub(r"\s+", " ", s.replace(NB, " ").replace("&amp;", "&")).strip()


class Words:
    """The texts of one language. src/fr.txt explains its own format in its first lines."""

    def __init__(self, lang):
        self.file, self.cfg = f"src/{lang}.txt", LANGS[lang]
        self.words, self.pieces, self.used, self.missing, self.held = {}, {}, set(), {}, []
        open_line = None
        for n, line in enumerate((ROOT / self.file).read_text(encoding="utf-8").splitlines(), 1):
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("="):
                self.words[tidy(line[1:])] = None
            elif line.startswith(">"):
                if open_line is None:
                    raise SystemExit(f"{self.file}, line {n}: there is no English text above this translation.")
                shelf = self.pieces if "<" in open_line or "{{" in open_line or '="' in open_line else self.words
                key = open_line if shelf is self.pieces else tidy(open_line)
                if key in shelf:
                    raise SystemExit(f"{self.file}, line {n - 1}: this English text is in the file twice.\n  {open_line}")
                shelf[key], open_line = line[1:].strip(), None
            elif open_line is not None:
                raise SystemExit(f"{self.file}, line {n}: the text above has no translation yet (a line starting with >).\n  {open_line}")
            else:
                open_line = line

    # French spacing and signs, so the text file can be typed with an ordinary keyboard
    def dress(self, s):
        s = re.sub(r" ([?!:;%»])", NB + r"\1", s.replace("'", "’")).replace("« ", "«" + NB)
        s = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", NB, s)                                                       # 2 400
        s = re.sub(r"(?<=[\d}]) (?=(?:MAD|fois|semaines?|mois|jours?|ans|chiffres)\b)", NB, s)               # 4 fois
        return re.sub(r"\bMAD\b", self.cfg["currency"], s)

    def amount(self, s):   # 2,400.00 MAD -> 2 400,00 DH and 3.5% -> 3,5 %
        s = re.sub(r"\d{1,3}(?:,\d{3})+", lambda m: m.group(0).replace(",", NB), s)
        s = re.sub(r"(?<=\d)%|^%$", NB + "%", re.sub(r"(\d)\.(\d)", r"\1,\2", s))
        return re.sub(r"\bMAD\b", self.cfg["currency"], s)

    def say(self, s, where):
        """One text in the other language. A text that is not in the file stays in English and is reported."""
        key = tidy(s)
        if key in self.words:
            self.used.add(key)
            if self.words[key] is None:
                return s
            new = self.dress(self.words[key])
        elif not re.search(r"[^\W\d_]", re.sub(r"\bMAD\b", "", key)):   # only figures: no translation needed
            new = self.amount(key)
        else:
            self.missing.setdefault(key, where)
            return s
        return s[:len(s) - len(s.lstrip())] + new + s[len(s.rstrip()):] if key else s

    def hold(self, html):
        """Pieces with markup go first. They are set aside, so nothing translates them twice."""
        for en in sorted(self.pieces, key=len, reverse=True):
            if en in html:
                self.used.add(en)
                self.held.append(self.sweep(expand(self.pieces[en]), None))
                html = html.replace(en, f"\ue000{len(self.held) - 1}\ue001")
        return html

    def sweep(self, html, where):
        """Every text and every spoken label of a page. Without `where` the text is already translated and only gets its spacing."""
        safe = lambda s: re.sub(r"&(?!#?\w+;)", "&amp;", s)
        say = (lambda s: safe(self.say(s, where))) if where else self.dress
        out, code = [], False
        for bit in BITS.findall(html):
            if bit[0] != "<":
                if code:   # program code: only what is in the file, the rest is not text
                    bit = say(bit) if tidy(bit) in self.words else bit
                else:
                    bit = "".join(t if HELD.fullmatch(t) else say(t) for t in re.split("(\ue000\\d+\ue001)", bit) if t)
            elif not bit.startswith(("<!--", "<script", "<style")):
                code = bit.startswith("<pre") or code and bit != "</pre>"
                bit = ATTRS.sub(lambda m: m.group(1) + say(m.group(2)), bit)
            out.append(bit)
        return "".join(out)

    def translate(self, html, where):
        return HELD.sub(lambda m: self.held[int(m.group(1))], self.sweep(html, where))

    def script(self):
        """The texts that main.js and motion.js write themselves: every tr('...') in them."""
        out = {"locale": self.cfg["locale"], "MAD": self.cfg["currency"]}
        for name in ("main.js", "motion.js"):
            for s in JS_TEXT.findall((ROOT / "assets" / name).read_text(encoding="utf-8")):
                s = s.replace("\\'", "'")
                out[s] = self.say(s, "assets/" + name)
        rows = ",\n".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}" for k, v in out.items())
        return f"/* Made by build.py from {self.file}. Edit that file, not this one. */\nwindow.SPLITI_WORDS = {{\n{rows}\n}};\n"

    def report(self):
        if self.missing:
            print(f"\n{len(self.missing)} text(s) without a translation. They stay in English until you add them to {self.file}:")
            for k, where in self.missing.items():
                print(f"  [{where}] {k}")
        old = [k for k in [*self.words, *self.pieces] if k not in self.used]
        if old:
            print(f"\n{len(old)} text(s) in {self.file} that no page uses any more:")
            for k in old:
                print("  " + k)


def relations(name, lang):
    """Search engines need full addresses, so these tags wait for SITE."""
    if not SITE:
        return ""
    at = lambda k: f'{SITE.rstrip("/")}/{LANGS[k]["folder"]}{"" if name == "index.html" else name}'
    return f'\n<link rel="canonical" href="{at(lang)}">' + "".join(f'<link rel="alternate" hreflang="{k}" href="{at(k)}">' for k in LANGS)


def page(src, lang="en", w=None):
    raw = src.read_text(encoding="utf-8")
    m = re.match(r"<!--\s*title:(.*?)\|desc:(.*?)\|active:(.*?)\|body:(.*?)-->", raw, re.S)
    title, desc, active, bodycls = [x.strip() for x in m.groups()]
    body = include(raw[m.end():])
    if w:
        body, desc = w.hold(body), w.say(desc, src.name)
    up, extra = ("../", f'<script defer src="assets/{lang}.js"></script>') if w else ("", "")
    html = f'''<!doctype html>
<html lang="{lang}"{f' data-root="{up}"' if up else ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><meta name="theme-color" content="#ffffff">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">{relations(src.name, lang)}
<link rel="stylesheet" href="assets/styles.css">
<script>(function(d){{var h=d.documentElement,l;if(location.protocol!=='file:'){{l=d.createElement('link');l.rel='preload';l.as='font';l.type='font/woff2';l.crossOrigin='';l.href='assets/fonts/bricolage.woff2';d.head.appendChild(l)}}h.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches){{h.classList.add('motion');try{{if(sessionStorage.spliti_wipe){{h.classList.add('arriving');sessionStorage.removeItem('spliti_wipe')}}}}catch(e){{}}setTimeout(function(){{if(!window.__spliti)h.classList.remove('motion','arriving')}},4000)}}}})(document)</script>
</head><body class="{bodycls}">
{header(active, src.name, lang)}
<main id="main">{expand(body)}</main>
{footer(src.name, lang)}
<script defer src="assets/vendor/gsap.min.js"></script><script defer src="assets/vendor/ScrollTrigger.min.js"></script><script defer src="assets/vendor/SplitText.min.js"></script><script defer src="assets/vendor/lenis.min.js"></script>
{extra}<script defer src="assets/main.js"></script><script defer src="assets/motion.js"></script>
</body></html>
'''
    if up:   # pages in a folder reach the shared files one level up
        html = re.sub(r"""((?:src|href)=["'])assets/""", r"\1" + up + "assets/", html)
    return w.translate(html, src.name) if w else html


def brand_files():
    """Keeps logo.svg and favicon.svg in step with the shapes above."""
    body = lambda bg: (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 514 514"><path fill="{bg}" d="{SQUIRCLE}"/>'
                       f'<path fill="#fff" d="{S_TOP}"/><path fill="#fff" d="{S_BOT}"/></svg>\n')
    for name in ("logo.svg", "favicon.svg"):
        (ROOT / "assets" / name).write_text(body("#FF7214"), encoding="utf-8")


if __name__ == "__main__":
    brand_files()
    pages = sorted(PAGES.glob("*.html"))
    for code, cfg in LANGS.items():
        book = Words(code) if cfg["folder"] else None
        out = ROOT / cfg["folder"]
        out.mkdir(exist_ok=True)
        for f in pages:
            (out / f.name).write_text(page(f, code, book), encoding="utf-8")
        print(f"{cfg['name']}: {len(pages)} pages in {cfg['folder'] or 'the main folder'}")
        if book:
            (ROOT / "assets" / f"{code}.js").write_text(book.script(), encoding="utf-8")
            book.report()
