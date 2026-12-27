# SPLITi website

Buy now, pay later for Morocco, in English and French. Open `index.html` (English) or `fr/index.html` (French) in any browser. It works offline: fonts, images and scripts are all bundled.

Pages: index, how-it-works, shop, business, app, help, about, security, legal, and checkout (interactive demo).

## Editing

Edit pages in `src/pages/*.html` and shared pieces in `src/partials/*.html`, then rebuild:

```bash
python3 build.py
```

This writes the ten English pages next to `build.py`, the ten French pages in `fr/`, and `assets/fr.js`. Do not edit those by hand, they are overwritten. The header, footer and icons live in `build.py`.

| Where | What |
| --- | --- |
| `src/fr.txt` | Every French text, next to the English it translates |
| `assets/styles.css` | Colours, type and spacing are variables at the top. Components follow, then each page, then the smaller screens |
| `assets/main.js` | Everything the page does: calculator, demo phone, shop filter, help search, checkout, forms |
| `assets/motion.js` | Everything that moves (GSAP, ScrollTrigger, SplitText and Lenis, bundled in `assets/vendor`) |
| `CREDITS.md` | Where every photo, font and library comes from |

## Languages

Both languages share one layout. The English text is in the pages; the French is in `src/fr.txt`, in pairs:

```
Buy it whole.
> Achetez en une fois.
```

- To change the French, edit the line that starts with `>` and rebuild.
- If you change or add an English text, update it in `src/fr.txt` too. The build lists any text without a French version, and any French text no longer used. Until you add it, the French page shows the English.
- The build adds French spacing and number formats (`2 400,00`), and shows prices as DH. To show MAD, change `currency` at the top of `build.py`.
- The language link (EN / FR) keeps visitors on the same page and section. On phones it is in the menu.
- When you know the address of the site, fill in `SITE` at the top of `build.py`. The pages then tell search engines about the two versions.
- A third language needs a line in `LANGS`, its own text file, and a check of the layout. Arabic also needs the layout mirrored, because it reads from right to left.

## The idea

One price, equal parts. The whole site shows a purchase coming apart into payments: the product in the hero splits in four, the price card on the home page turns over and fans out into four payment cards, and a small card in parts (`{{parts:4:1:64}}`) fills up as you pay.

| Colour | Meaning |
| --- | --- |
| Orange `#FF7214` | Now: today's payment, main buttons. Always with dark text on top |
| Blue `#1D4FFF` and sky `#A6D5FF` | Later: upcoming payments, calm, trust |
| Mint `#BDF2D6` | Paid, approved, done |
| Saffron `#FFD061` | Warmth behind products |
| Ink `#0A1330` | Text and dark panels |

Headings use Bricolage Grotesque, text uses Figtree, Arabic uses Alexandria.

## Motion

Visitors who ask their device for reduced motion get still layouts with the same content. So does anyone without JavaScript, except that the calculators, the search and the checkout demo need it. Nothing important depends on an animation.

## Before a real launch

- Partner stores, prices, limits, fees and performance figures are illustrative.
- The legal page is a placeholder and needs a lawyer, in both languages.
- Have a native speaker read the French once, above all fees, credit checks and terms.
- `hello@spliti.example`, the app store buttons and all forms are not connected to anything yet. The forms tell visitors that nothing was sent. When you connect them, change those messages: search for "prototype" in `assets/main.js` and `src/pages/business.html`, then update the same texts in `src/fr.txt`.
- Photos are stock pictures for the prototype. See `CREDITS.md` before using them commercially.
