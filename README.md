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

## Prompt history

Every prompt sent to Claude Code while building this site, in order and word for word. Answers given to Claude's questions are noted where they shaped the work.

**1.** `/ui-ux-pro-max`

**2.**
```text
Use the ui-ux-pro-max skill.

Act as a senior UI/UX architect with 15 years of experience designing premium enterprise websites.

First, analyze the existing project, business requirements and target audience.

The website is for Amics, an international logistics company providing pickup, warehousing, transportation, shipping and delivery services.

Create a comprehensive design strategy covering:

- Business objectives and target audience.
- Customer journey and information architecture.
- Website sections and navigation.
- Brand identity and color palette.
- Typography and visual hierarchy.
- Spacing, grid and layout system.
- Reusable UI components.
- Desktop, tablet and mobile experience.
- Accessibility requirements.
- Conversion-focused calls to action.
- Common design mistakes to avoid.

Save the approved design direction in DESIGN.md.

Do not implement any code yet. Present the design strategy first.
```

**3.**
```text
brand name is Amicis only
i want different colour not the orange one
i want my character more humanly
if u want design more realistic u can go for it
scroll should be smooth and neat
```
Answers to Claude's questions: colour **Harbour Teal**; people and scenes **Realistic 3D**; scrolling **Free smooth scroll**.

**4.**
```text
Use the frontend-design skill and follow the design system defined in DESIGN.md.

Act as an award-winning frontend developer.

Build a premium, production-quality logistics website for Amics.

The website should communicate the complete journey of a parcel:

Customer requirement → Order placement → Parcel pickup → Truck transportation → Warehouse → International shipping → Destination → Final delivery.

Implement:

- Premium navigation bar.
- Impactful hero section.
- Visual logistics journey.
- Services section.
- Transportation modes.
- Why choose Amics section.
- Global logistics capabilities.
- Contact and quotation sections.
- Professional footer.

Use distinctive layouts, strong typography, meaningful imagery and consistent spacing.

Avoid generic AI-generated designs, unnecessary gradients, excessive cards, repetitive layouts and unnecessary rounded containers.

Preserve existing functionality and technology stack. Build reusable components and ensure complete responsiveness.

Focus on visual quality and functionality first. Leave complex animations for the next phase.

Run the application and resolve all build errors.
```

**5.** `run the application`

**6.** `right now there is no aimation right ?`

**7.**
```text
Use the emil-design-eng skill.

Act as a senior design engineer reviewing a premium enterprise website before presenting it to a client.

Analyze the entire existing website and improve its visual craftsmanship.

Focus on:

- Typography consistency.
- Alignment and spacing.
- Visual hierarchy.
- Button interaction states.
- Hover, focus and active states.
- Navigation interactions.
- Component proportions.
- Borders, shadows and depth.
- Micro-interactions.
- Mobile interactions.
- Small details that make the website feel premium.

Inspect every section and identify anything that looks generic, inconsistent, unfinished or unnecessarily complicated.

Preserve the established design system and business requirements.

Do not redesign the entire website unnecessarily. Improve the existing implementation through targeted refinements.

Explain the major improvements and verify that existing functionality remains intact.
```

**8.**
```text
Use the animate skill together with emil-design-eng.

Create a premium cinematic scrolling experience for the Amics logistics website.

The story revolves around a single parcel travelling from a supplier to an international customer.

Design a connected visual journey showing:

1. A customer placing a logistics request.
2. Amics collecting the parcel.
3. Loading the parcel into a truck.
4. Transportation to a warehouse.
5. Warehouse processing.
6. Loading onto a cargo ship or airplane.
7. International transportation.
8. Final delivery to the customer.

Make the transitions between stages feel connected and purposeful.

Implement appropriate:

- Scroll-driven storytelling.
- Section entrance animations.
- Parcel movement.
- Route line animations.
- Subtle parallax effects.
- Button micro-interactions.
- Natural easing and transitions.

Evaluate whether GSAP, Motion, Three.js or CSS animations are most appropriate before adding dependencies.

Use Three.js only when it provides meaningful visual value without compromising loading speed.

Avoid excessive animations, scroll hijacking and distracting effects.

Support mobile devices and prefers-reduced-motion. Provide lightweight fallbacks where necessary.

Test the experience for smoothness and performance.
```

**9.**
```text
https://www.instagram.com/reel/DgM0QnGTvBb/?cnvx=MWJxbHZhYTdmdGxoaw==
i want animations like this for my website but u havent used any animtaion in the application
```
Answers to Claude's questions: closest style **Pinned hero object**; browser **Edge**.

**10.**
```text
i added a video in the floder check that
i want animations like this for my website but u havent used any animtaion in the application
```

**11.** `i dont exactly that kind of animation take that as reference and implement much more clear implementation and representation of the website`

**12.**
```text
as senior developer with 15 year of experience recitfiy all the problems
i have seen some bugs in the application like
1) scroll is not smooth and clean work on that scroll should be smooth i just look like a engineer work
2)there is at the bottom showing the different stage it is bad use /ui-ux-pro-max what is the best option for that i might horziontal with more design will work
3)after delivered page scroll pages are overlapping
4) i think all the content in one page so what of information needs to shift through about us like separate page
5) use animate emil desgin to more beautiful animation which impress the client
```

**13.**
```text
there are some small changes are need to done
1) scroll to follow change to the vertical and redesign using the required skills for that
2) scroll should need to be improve compare to last time this one is good but still there is more for improvement
3) check once using the motion animations for that add one for more page try it in that if not works we will remove that page that effort the main pages and theme
4) truck ship crane should be more clean animation try to use different colour for them like in the movie car there is big red truck take that refernce
5)improve the warehouse design and in ypur request there is mobile in that also it used the company logo like minute detailing for website

feel free to use all skills that are available to complete it
```

**14.**
```text
1) ship and container needs to be imporvement
2) it scrolls are still same as before check on that
3)in guide.html there is no animation idk why it is like that
```

**15.** `in the edge browser it not showing any animations`

Answer to Claude's question: the site was opened from **a file path**.

**16.** `claude doctor`

**17.** `/doctor`

**18.**
```text
improve scroll effect little bit slower which makes the animation which the user they like feel the tracking of the package
make the perfect truck and container in both ship as well as crane the animation looks like it replica of the original ones
in export page there is a crane make the container and above it there comes little image it shows package is inside that like message logo in that packages will be displayed and on pacakge with amicis logo
```

**19.** `run the code`

**20.** `push this code into github`

Answer to Claude's question: **I'll paste a repo URL**.

**21.**
```text
https://github.com/nivas-namani/logistics

before that in the readme.md also add the all prompts that i have send you also be there in that readme.md file
```
