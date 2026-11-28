# Amicis Logistics: website (v11)

A static, multi-section marketing site for Amicis Logistics, built to the design system in [`DESIGN.md`](./DESIGN.md) (Harbour Teal palette, Big Shoulders Display + Archivo).

The page follows one parcel's route: **request → collection → truck loading → to the warehouse → warehouse processing → export loading → international → delivered**.

| Page | What it contains |
|---|---|
| `index.html` (Home) | The pinned story: an intro page and eight stage pages, one parcel flying between scenes, and a shipment tracker naming all eight stages. Then a short services overview and "Why Amicis", each linking to its page |
| `services.html` | The five services in detail, the sea / air / road comparison and coverage (origin → in transit → destination) |
| `about.html` | Who Amicis is, how it works (four principles) and who it works with |
| `contact.html` | The 3-step quote form, what happens next and the contact details. `?mode=Air%20freight` pre-selects a mode |
| `guide.html` | **Trial page for the Motion library**: a two-question sea/air/road chooser with a live route preview (the vehicle crosses at its mode's pace, the route bends with a spring, speed and cost meters), and an FAQ with spring-height answers. Linked from the footer and the services page only. Remove it by deleting `guide.html`, `src/guide.js`, `src/styles/guide.css` and those two links |

The header, footer and icon set are written once, in `partials/`, and inserted into every page at build time by a small plugin in `vite.config.js`, which also marks the current page in the menu.

## Motion

| Effect | How | Reduced motion |
|---|---|---|
| Smooth scrolling for wheel and trackpad (touch stays native) | Lenis (`src/ui/smooth.js`) | Off: native scrolling |
| Story pages slide up like a deck of cards; the covered page sinks back and dims; text lines rise in; the scene trails slightly | `src/journey/story.js`: one scroll read, transform/opacity writes per frame | Straight cuts |
| The parcel flies (arc, slight lean) to its spot in each scene, its shadow staying on the ground; the Amicis cover drops on at the warehouse | Same engine, spots from `src/assets/illustrations/spots.json` | Moves with the cut |
| Inside the story, one wheel gesture or arrow / Page Down glides exactly one stage (eased, about 1 s); trackpad momentum never skips a stage; at either end the wheel scrolls on freely | Same engine, through Lenis `virtualScroll` | Off: native scrolling |
| Touch: native momentum, then a gentle settle on the nearest stage | Same engine | Off |
| Journey rail (vertical, left edge): the line fills downward and a small parcel rides it; hover for names, click to go | Same engine | Jumps |
| Scenes come alive on their own page: the red truck's wheels turn while the road, hills and clouds run past; the van pulls up; the app ticks fill and a "quote ready" notification drops in; the scanner sweeps; the ship rocks and the plane crosses | CSS animations on inline SVG (`src/styles/scenes.css`), only on the page on screen | Still scenes |
| Moving between pages: the header stays, the page lifts away and the next rises in | CSS cross-document View Transitions | Short cross-fade |
| Inner page titles unmask, the route line under them draws | CSS animation, once | Shown at once |
| Lower sections: entrances, route lines that draw | CSS transitions via `src/ui/reveal.js` | Opacity only |

Measured in Chrome during real wheel scrolling: median frame 16.7 ms (60 fps), no long frames, at 1440 px and 390 px.

## Run & build

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # → dist/  (deploy this folder)
npm run build:single   # → dist-single/ (every page as one self-contained file: double-click to open, animations work)
npm run preview        # serve the dist/ build
```

### Opening the site without a server

Browsers block a page's separate script files when it is opened straight from a folder (a `file:` address), so `dist/index.html` opened that way shows the page but no animation. **To view the site by double-clicking, open `dist-single/index.html`**: each page there carries its scripts, styles and fonts inside. Pages opened from a folder without their scripts show a notice explaining this.

## Where things live

```
index.html, services.html,
about.html, contact.html      the four pages
partials/                     header, footer and icon set shared by every page
src/styles/index.css          entry → fonts, tokens, base, components, sections
src/styles/tokens.css         colours, type scale, spacing (the only place for raw values)
src/styles/components.css     button, link, brand, section head, ticks, form field, segmented choice, result
src/styles/sections.css       header, hero, journey, services, modes, why, coverage, quote, footer
src/styles/motion.css         all motion, each with its reduced-motion variant
src/main.js                   wires up the modules below
src/ui/nav.js                 mobile menu, scrolled header, current-section link
src/ui/reveal.js              entrances and route-line drawing (once per element)
src/journey/story.js          the pinned story: page slides, the parcel's flight, the tracker, settle
src/ui/smooth.js              Lenis smooth scrolling + scrollToTarget()
src/ui/quote.js               3-step form, validation, demo mode, backend hook (submitQuote)
src/ui/contact.js             fills email / phone / WhatsApp from config
src/config.js                 contact details and the quote endpoint (edit here)
partials/scene-0…8.html       the nine story scenes as inline SVG (generated: `node tools/scenes.mjs`)
src/assets/illustrations/     spots.json: where the parcel stands in each scene (generated)
tools/scenes.mjs              scene generator (vehicles in their own colours: red truck, yellow crane, red-hulled ship)
src/guide.js, styles/guide.css the Motion trial page only
```

Not loaded by the page, kept for reference: `src/engine/`, `src/journey/scene.js` + `parcel-hero.js`, `src/characters/` and `src/world/` (the earlier canvas version, recoloured to teal).

## Content notes

- **Quote form:** nothing is sent until `quoteEndpoint` is set in `src/config.js`. Until then the form says plainly that the request was **not** sent, and offers copy and email. If the endpoint returns `{ "reference": "…" }`, that reference is shown to the customer.
- **Phone / WhatsApp:** set `phone` and `whatsapp` in `src/config.js` and they appear in the contact card and footer.
- **Claims to confirm with Amicis:** the service descriptions (e.g. "one named contact", "signed proof of delivery", "import paperwork worked through with you") describe the intended service and should be checked before launch. No statistics, client logos or testimonials are shown until real ones are supplied (DESIGN.md §14).
- The hero label's route (Tiruppur → Dubai) and waybill number are illustrative.
- The logo is a placeholder mark until the real one is supplied.
- **About page:** it describes the service model only. Company facts (founding year, offices, team, certifications) should be added once Amicis supplies them; none are invented.
