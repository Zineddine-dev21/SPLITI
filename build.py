#!/usr/bin/env python3
"""Builds the SPLITi static site: src/pages/*.html (body fragments) -> ./*.html with shared header/footer."""
import re, pathlib, sys

ROOT = pathlib.Path(__file__).parent
PAGES = ROOT / "src" / "pages"

def svg(path, w=22, extra=""):
    return (f'<svg width="{w}" height="{w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" {extra}>{path}</svg>')

ICONS = {
  "arrow": '<path d="M5 12h14M13 6l6 6-6 6"/>',
  "check": '<path d="M5 12l5 5L20 7"/>',
  "shield": '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  "bell": '<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>',
  "card": '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h4"/>',
  "zero": '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  "bag": '<path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 016 0"/>',
  "lock": '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  "plus": '<path d="M12 5v14M5 12h14"/>',
  "close": '<path d="M6 6l12 12M18 6L6 18"/>',
  "menu": '<path d="M4 8h16M4 16h16"/>',
  "trend": '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  "bolt": '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  "users": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18.5 14.8c1.7.7 2.8 2.3 3 5.2"/>',
  "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  "code": '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  "store": '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9v11h16V9"/><path d="M4 9a3 3 0 006 0 3 3 0 006 0 3 3 0 004 0"/>',
  "phone": '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  "refresh": '<path d="M3 12a9 9 0 1015.5-6.2L21 8"/><path d="M21 3v5h-5"/>',
  "scan": '<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><path d="M8 12h8"/>',
  "search": '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  "heart": '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
  "eye": '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  "coin": '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 2 0 3 5 1.5 5 4.2 0 1.2-1.1 2-2.6 2-1.2 0-2.2-.5-2.7-1.4M12 6.5V8M12 16v1.5"/>',
  "tag": '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  "mail": '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7.5L12 13l8.5-5.5"/>',
  "pin": '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  "file": '<path d="M7 3h7l5 5v13H7V3z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  "flag": '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  "layers": '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  "apple": '<path fill="currentColor" stroke="none" d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.900-.9-3.100-.8c-1.600 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3.100.7c1.300 0 2.100-1.100 2.800-2.300.9-1.300 1.300-2.600 1.300-2.600s-2.500-1-2.500-3.700zM14.200 5.500c.6-.8 1.100-1.900 1-3-1 0-2.100.6-2.800 1.400-.6.700-1.100 1.800-1 2.900 1.100.1 2.100-.5 2.800-1.300z"/>',
  "play": '<path fill="currentColor" stroke="none" d="M4 2.500v19l10-9.500L4 2.500zm11.400 8.200L6.300 1.600l11.100 6.300-2 2.800zm0 2.600l2 2.800-11.100 6.300 9.100-9.100zm3.400-4.500l2.700 1.500c.8.500.8 1.300 0 1.800l-2.700 1.500-2.200-2.400 2.200-2.400z"/>',
}

def icons(html):
    def rep(m):
        name, _, w = m.group(1).partition(":")
        return svg(ICONS[name], int(w) if w else 22)
    return re.sub(r"\{\{ic:([a-z0-9:]+)\}\}", rep, html)

MARK = ('<svg width="34" height="34" viewBox="0 0 514 514" aria-hidden="true"><path fill="#EA5C12" d="M48.8 33.2 L39.8 43.2 L31.8 55.2 L26.5 66.8 L22.5 80.8 L21.5 97.0 L20.5 98.8 L20.5 107.0 L19.5 108.8 L19.5 116.0 L18.5 117.8 L18.5 128.0 L17.5 129.8 L17.5 143.0 L16.5 144.8 L16.5 155.0 L15.5 156.8 L15.5 176.0 L14.5 177.8 L14.5 196.0 L13.5 197.8 L13.5 235.8 L12.5 236.8 L12.5 241.0 L13.5 242.0 L12.5 244.8 L12.5 253.0 L13.5 254.0 L12.5 255.8 L12.5 279.0 L13.5 280.0 L13.5 323.0 L14.5 324.8 L15.5 364.0 L16.5 365.8 L17.5 392.0 L18.5 393.8 L18.5 402.0 L19.5 403.8 L19.5 415.0 L20.5 416.8 L21.5 433.0 L25.5 447.0 L32.8 461.5 L40.5 472.5 L52.8 484.5 L63.8 492.5 L81.2 500.8 L96.2 504.8 L112.5 505.8 L114.2 506.8 L123.5 506.8 L125.2 507.8 L134.5 507.8 L136.2 508.8 L161.5 509.8 L163.2 510.8 L178.5 510.8 L180.2 511.8 L195.5 511.8 L197.2 512.8 L225.2 512.8 L226.2 513.8 L291.5 513.8 L292.5 512.8 L318.5 512.8 L320.2 511.8 L335.5 511.8 L337.2 510.8 L352.5 510.8 L354.2 509.8 L364.5 509.8 L366.2 508.8 L378.5 508.8 L380.2 507.8 L387.5 507.8 L389.2 506.8 L399.5 506.8 L401.2 505.8 L416.5 504.8 L418.2 503.8 L426.5 502.8 L440.5 497.8 L451.0 492.5 L465.0 481.8 L474.0 472.5 L483.0 459.5 L489.2 446.0 L492.2 436.0 L492.2 432.8 L493.2 431.0 L493.2 420.8 L494.2 419.0 L494.2 412.8 L495.2 411.0 L496.2 388.8 L497.2 387.0 L497.2 372.8 L498.2 371.0 L498.2 357.8 L499.2 356.0 L499.2 335.8 L500.2 334.0 L500.2 317.0 L501.2 316.0 L501.2 202.8 L500.2 201.8 L499.2 162.8 L498.2 161.0 L498.2 149.8 L497.2 148.0 L497.2 131.8 L496.2 130.0 L495.2 111.8 L494.2 110.0 L494.2 103.8 L493.2 102.0 L493.2 91.8 L492.2 90.0 L491.2 77.8 L487.2 64.8 L478.0 47.2 L469.2 36.2 L459.0 27.2 L450.0 21.2 L437.5 15.0 L425.5 11.0 L416.2 10.0 L414.5 9.0 L407.2 9.0 L405.5 8.0 L398.2 8.0 L396.5 7.0 L379.2 6.0 L377.5 5.0 L366.2 5.0 L364.5 4.0 L341.2 3.0 L339.5 2.0 L325.2 2.0 L323.5 1.0 L300.5 1.0 L299.5 0.0 L217.2 0.0 L216.2 1.0 L193.2 1.0 L191.5 2.0 L161.2 3.0 L159.5 4.0 L150.2 4.0 L148.5 5.0 L138.2 5.0 L136.5 6.0 L128.2 6.0 L126.5 7.0 L117.2 7.0 L115.5 8.0 L99.2 9.0 L97.5 10.0 L89.2 11.0 L77.2 15.0 L64.8 21.2Z"/><path fill="#F1F0EB" d="M359.0 213.0 L365.0 217.8 L372.5 225.2 L382.2 238.2 L386.5 246.8 L390.5 258.8 L390.5 262.0 L392.5 268.8 L392.5 274.0 L393.5 275.8 L393.5 299.0 L392.5 300.8 L391.5 311.0 L390.5 312.8 L390.5 316.0 L389.5 317.8 L389.5 321.0 L387.5 325.8 L387.5 328.0 L379.2 348.5 L366.2 369.5 L356.5 381.5 L346.0 392.0 L333.0 402.8 L323.0 409.8 L311.0 416.8 L290.5 427.0 L255.5 439.0 L252.2 439.0 L247.5 441.0 L243.2 441.0 L237.5 443.0 L232.2 443.0 L230.5 444.0 L225.2 444.0 L223.5 445.0 L216.2 445.0 L214.5 446.0 L203.2 446.0 L201.5 447.0 L186.8 446.8 L183.2 441.0 L181.2 431.8 L171.2 403.0 L171.2 400.8 L169.2 397.0 L169.2 394.8 L167.2 390.0 L167.2 387.8 L165.2 381.8 L163.2 378.0 L163.2 375.8 L161.2 372.0 L161.2 369.8 L159.2 365.0 L158.5 360.5 L159.5 359.8 L164.5 359.8 L166.2 358.8 L186.5 358.8 L188.2 357.8 L194.5 357.8 L196.2 356.8 L203.5 356.8 L210.2 354.8 L215.5 354.8 L221.2 352.8 L224.5 352.8 L226.2 351.8 L232.5 350.8 L237.2 348.8 L240.5 348.8 L264.5 340.8 L278.5 334.8 L295.0 326.5 L307.0 319.5 L329.0 303.5 L339.0 294.8 L351.0 281.5 L361.0 267.5 L362.2 264.0 L362.2 260.8 L361.0 258.2 L354.5 251.0 L347.0 245.2 L333.5 239.0 L331.2 239.0 L327.5 237.0 L324.2 237.0 L317.5 235.0 L307.2 235.0 L305.5 234.0 L289.2 234.0 L287.5 235.0 L278.2 235.0 L276.5 236.0 L267.2 237.0 L263.5 239.0 L261.2 239.0 L251.5 243.0 L249.5 243.0 L248.2 241.8 L248.2 239.8 L247.2 238.0 L247.2 232.8 L246.2 231.0 L245.2 221.8 L244.2 220.0 L244.5 213.2 L248.2 210.8 L267.2 203.8 L269.5 203.8 L278.2 200.8 L286.5 199.8 L288.2 198.8 L296.5 198.8 L298.2 197.8 L314.5 197.8 L316.2 198.8 L324.5 198.8 L326.2 199.8 L332.5 200.8 L343.5 204.8ZM328.0 67.0 L329.2 68.2 L331.5 73.8 L331.5 76.0 L335.5 86.8 L335.5 89.0 L337.5 92.8 L337.5 95.0 L339.5 98.8 L339.5 101.0 L341.5 104.8 L341.5 107.0 L345.5 117.8 L345.5 120.0 L351.5 138.0 L353.5 141.8 L353.5 144.0 L356.5 152.8 L356.2 154.2 L355.2 155.0 L336.2 155.0 L334.5 156.0 L316.2 157.0 L314.5 158.0 L303.2 159.0 L297.5 161.0 L293.2 161.0 L287.5 163.0 L284.2 163.0 L279.5 165.0 L276.2 165.0 L252.2 173.0 L238.2 179.0 L214.8 191.2 L200.8 200.2 L180.8 216.0 L169.5 227.2 L157.8 241.2 L152.5 249.8 L152.5 253.0 L157.8 260.5 L167.8 268.5 L181.2 274.8 L191.2 277.8 L194.5 277.8 L196.2 278.8 L201.5 278.8 L203.2 279.8 L215.5 279.8 L217.2 280.8 L220.2 279.8 L231.5 279.8 L233.2 278.8 L238.5 278.8 L240.2 277.8 L248.5 276.8 L265.8 271.0 L267.5 275.8 L267.5 280.0 L268.5 281.8 L269.5 291.0 L271.5 297.8 L271.2 301.2 L266.5 304.0 L262.2 305.0 L258.5 307.0 L231.5 315.0 L224.2 315.0 L222.5 316.0 L213.2 316.0 L211.5 317.0 L206.2 317.0 L204.5 316.0 L195.2 316.0 L193.5 315.0 L188.2 315.0 L186.5 314.0 L180.2 313.0 L161.8 304.8 L152.8 298.8 L138.5 284.5 L132.5 275.5 L125.2 260.0 L125.2 256.8 L122.2 246.0 L122.2 238.8 L121.2 237.0 L121.2 217.8 L122.2 216.0 L122.2 209.8 L123.2 208.0 L123.2 203.8 L125.2 198.0 L125.2 194.8 L128.2 187.0 L128.2 184.8 L133.2 171.8 L138.5 161.2 L149.5 144.2 L161.2 130.2 L167.8 123.8 L188.8 107.0 L208.8 95.0 L226.2 86.8 L248.2 78.8 L250.5 78.8 L255.2 76.8 L257.5 76.8 L263.2 74.8 L266.5 74.8 L272.2 72.8 L280.5 71.8 L282.2 70.8 L293.5 69.8 L295.2 68.8 L303.5 68.8 L305.2 67.8 L315.5 67.8 L317.2 66.8Z"/></svg>')
def logo(): return f'<a class="logo" href="index.html" aria-label="SPLITi home">{MARK}<span class="logo-word">SPLIT<i>i</i></span></a>'

NAV = [("how-it-works.html","How it works","how"),("shop.html","Shop","shop"),("business.html","For business","business"),("app.html","App","app"),("help.html","Help","help")]

def header(active):
    cur = ' aria-current="page"'
    links = "".join('<a href="%s"%s>%s</a>' % (h, cur if k == active else "", t) for h, t, k in NAV)
    mlinks = "".join(f'<a href="{h}">{t}{svg(ICONS["arrow"],20)}</a>' for h,t,k in NAV) + f'<a href="about.html">About{svg(ICONS["arrow"],20)}</a>'
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="hdr" id="hdr"><nav class="wrap nav" aria-label="Main">
<div class="nav-l">{logo()}<div class="nav-links">{links}</div></div>
<div class="nav-r"><a class="btn btn-ghost btn-sm hide-md" href="checkout.html">Try the demo</a><a class="btn btn-blue btn-sm" href="app.html">Get the app</a>
<button class="burger" id="burger" aria-label="Open menu" aria-expanded="false" aria-controls="mnav">{svg(ICONS["menu"],22)}</button></div>
</nav></header>
<div class="mnav" id="mnav">{mlinks}<a class="btn btn-blue btn-block" style="font:600 16px InterV,sans-serif;border:0;padding:0" href="checkout.html">Try the checkout demo</a></div>'''

def footer():
    return f'''<footer class="foot dark"><div class="wrap">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:48px">
<div style="flex:1 1 340px;max-width:520px">
<h2 class="disp" style="font-size:clamp(34px,4vw,54px);line-height:1;font-weight:800">Ready when you are.</h2>
<p style="color:var(--muted-d);margin-top:14px">Join the early-access list for the Tangier launch.</p>
<form class="js-waitlist" style="display:flex;flex-wrap:wrap;gap:10px;margin-top:22px;max-width:460px" novalidate>
<label class="sr" for="em">Email address</label>
<input id="em" type="email" required placeholder="you@email.com" class="inp inp-d" style="flex:1 1 220px;border-radius:999px;padding:0 22px">
<button type="submit" class="btn btn-mint">Join the waitlist</button></form>
</div>
<div class="fcols">
<div><h4>Shoppers</h4><a href="how-it-works.html">How it works</a><a href="shop.html">Shop</a><a href="app.html">The app</a><a href="checkout.html">Checkout demo</a></div>
<div><h4>Business</h4><a href="business.html">Partner with us</a><a href="business.html#pricing">Pricing</a><a href="business.html#developers">Developers</a></div>
<div><h4>Trust</h4><a href="security.html">Security</a><a href="security.html#responsible">Responsible use</a><a href="help.html">Help center</a></div>
<div><h4>Company</h4><a href="about.html">About</a><a href="about.html#roadmap">Roadmap</a><a href="legal.html">Terms &amp; privacy</a></div>
</div></div>
<div class="giant" aria-hidden="true">SPLIT<i style="color:var(--mint);-webkit-text-fill-color:var(--mint)">i</i></div>
<div class="fbar"><span>© 2026 SPLITi · Tangier, Morocco</span><span>Concept prototype · Designed to operate under Bank Al-Maghrib regulation · <a href="legal.html">Terms &amp; privacy</a></span></div>
</div></footer>
<div class="toast" id="toast" role="status" aria-live="polite"><span style="color:var(--mint)">{svg(ICONS["check"],20)}</span><span id="toast-t"></span></div>'''

def includes(html):
    return re.sub(r"\{\{include:(\w+)\}\}", lambda m: (ROOT/"src"/"partials"/(m.group(1)+".html")).read_text(encoding="utf-8"), html)

def page(src):
    raw = includes(src.read_text(encoding="utf-8"))
    m = re.match(r"<!--\s*title:(.*?)\|desc:(.*?)\|active:(.*?)\|body:(.*?)-->", raw, re.S)
    title, desc, active, bodycls = [x.strip() for x in m.groups()]
    body = raw[m.end():]
    full = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><meta name="theme-color" content="#1C1511">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/styles.css">
<script>document.documentElement.classList.add('js')</script>
</head><body class="{bodycls}">
{header(active)}
<main id="main">{body}</main>
{footer()}
<script src="assets/main.js"></script>
</body></html>'''
    return icons(full)

if __name__ == "__main__":
    for f in sorted(PAGES.glob("*.html")):
        out = ROOT / f.name
        out.write_text(page(f), encoding="utf-8")
        print("built", out.name)
