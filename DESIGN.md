# DESIGN.md — Amicis Logistics website

**Status:** APPROVED DIRECTION, revision 2 (2026-11-26). **Phase 1 (static site) built: see §16.** The 3D story and scroll engine are phase 2.
**Brand name:** **Amicis** (confirmed; this is the only spelling).
**Scope:** The marketing website (this repo: Vite, vanilla JS).

**Decisions confirmed by the client (rev 2):**
1. **Colour:** *Harbour Teal*. Orange is removed from the brand completely.
2. **People and scenes:** **realistic 3D** (Three.js) replaces the flat 2D canvas figures.
3. **Scrolling:** **free smooth scroll** with a gentle settle, replacing "one gesture = one page".

Items marked **[CONTENT]** need real data from Amicis. Never invent them. Items marked **[ASSET]** need 3D or photo assets made or licensed.

---

## 0. Starting point: what exists today (v6)

| Area | Today | Rev 2 direction |
|---|---|---|
| Concept | One parcel travels through 4 full-screen scenes: Pickup → Packed → Sea → Delivered. Then the quote form and footer. | **Keep the story.** Make it real 3D, and add warehousing. |
| People | Flat 2D vector rig drawn on a canvas (`src/characters/`) | **Replace** with realistic 3D humans (§5). |
| Motion | Custom glide: each wheel notch or swipe moves exactly one page | **Replace** with free smooth scroll + scrubbed timeline + gentle settle (§6). |
| Colour | Navy + signal orange | **Navy + Harbour Teal**. No orange anywhere (§4). |
| Type | Big Shoulders Display, Archivo, IBM Plex Mono | **Keep** (§7). |
| Content | No warehousing, no proof, no company info, no phone | **Add** services, proof, coverage, FAQ and contact (§3). |
| Quote form | 9 fields on one screen | **3 short steps** (§12). |

---

## 1. Business objectives

1. **Generate qualified quote requests.** This is the primary KPI, and every section leads to the quote.
2. **Build credibility fast.** Buyers judge a forwarder in 10–30 seconds, so proof sits one step from the hero.
3. **Explain the full service in one pass:** pickup → warehousing → transport → shipping → delivery, door to door, one point of contact.
4. **Look like a premium partner**, not a budget broker. The realistic 3D story is the proof of quality.
5. **Make contact effortless.** Phone, WhatsApp and email are always visible.

**Metrics:** quote submissions per visitor, form start → finish rate, contact-channel clicks, story completion (reached the delivery scene), time to the first CTA click, and Core Web Vitals (LCP, INP, CLS).

---

## 2. Target audience

| Persona | Who | Needs to see | Fear |
|---|---|---|---|
| **Importer / exporter** (primary) | SME owner or ops lead sourcing from suppliers abroad (e.g. Tiruppur, India → Dubai, UAE) | "You collect from *my* supplier and deliver to *my* door, and handle everything between." | Hidden costs, lost cargo, nobody answering |
| **Procurement / logistics manager** | Compares 3–5 forwarders and must justify the choice | Coverage, modes, certifications, insurance, process, response time | A vendor that embarrasses them |
| **First-time shipper** | Small brand, first international shipment | A plain process, "we advise the mode", no jargon | Customs paperwork, looking foolish |
| **Existing client** | Wants a new quote or a contact | A fast route to quote and contact | Sitting through the story again |

Desktop is for evaluation; mobile is for discovery (links shared on WhatsApp or LinkedIn). Many readers use English as a second language, so copy is short, concrete and free of idioms.

---

## 3. Customer journey and information architecture

### 3.1 Questions the site must answer, in order

| Stage | User question | Answer |
|---|---|---|
| Aware | "Who are these people?" | Hero: a one-line promise and a proof strip |
| Understand | "What exactly do they do?" | The 3D story (5 services) and the Services grid |
| Trust | "Can I rely on them?" | Numbers, certifications, client logos, testimonials |
| Evaluate | "Do they cover my route and cargo?" | Coverage, modes, cargo types, FAQ |
| Act | "How do I start?" | Quote form in 3 steps, plus phone, WhatsApp and email |
| Reassure | "What happens next?" | Success state with a reference number, reply time and next step |

### 3.2 Site map

```
/ (home, single page)
├── Header (fixed)
├── 1  Story: 5 scrubbed 3D scenes, one parcel throughout
│     01 Pickup · 02 Warehousing · 03 Transportation · 04 Shipping (sea / air) · 05 Delivery
├── 2  Proof strip: numbers + certifications + client logos            [CONTENT]
├── 3  Services: 5 cards (Pickup, Warehousing, Transportation, Shipping, Delivery)
├── 4  How it works: 4 steps, from quote to delivery
├── 5  Coverage: key lanes and countries, modes per lane               [CONTENT]
├── 6  Why Amicis: 3 differentiators + 1–2 testimonials                 [CONTENT]
├── 7  FAQ: 6–8 questions
├── 8  Quote: 3-step form + direct contact card
└── Footer

v2: /services/<service>, /about, /contact, /privacy, /terms (and /track only once a real tracking system exists)
```

With free scrolling the story is no longer a gate, so it can have **5 scenes, one per service** (the old 4-page limit came from scroll-jacking). Each scene uses about 130vh of scroll on desktop and 110vh on mobile.

| # | Scene | Characters | Parcel moment |
|---|---|---|---|
| 01 | **Pickup**, at the supplier's premises | Supplier, courier | Supplier hands the kraft carton to the courier |
| 02 | **Warehousing**, at the Amicis hub | Warehouse operative, scan operative | Carton is checked, stored on racking, packed under the Amicis cover, scanned |
| 03 | **Transportation**, road to the port | Driver (in the cab) | Carton is loaded into a teal Amicis truck; road and landscape scroll past |
| 04 | **Shipping**, by sea (air as an alternative) | — (vessel, crane) | Container is lifted aboard; ship under way. A Sea / Air toggle switches to the aircraft scene |
| 05 | **Delivery**, at the recipient's door | Courier, recipient | Courier hands over the parcel; recipient smiles and nods; "Delivered" badge |

---

## 4. Brand identity and colour: Harbour Teal

### 4.1 Personality

**Dependable · Precise · Calm · Human.** A maritime, quietly premium feel: deep navy for authority, ocean teal for action and movement, warm sand to keep it human. Real people doing careful hand-overs carry the promise.

Taglines (keep both, and only these in headline position): **"From your supplier to your door."** · **"Your shipment. Our responsibility."**

**Logo:** the current mark stays (rounded square + "A" chevron), but its **accent dot changes from orange to teal** (`--teal-bright` on navy, `--teal` on light). This is a placeholder until the real logo arrives [ASSET].

### 4.2 Palette (tokens; every pair checked with the WCAG formula)

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `--ink` | `#0E1B26` | Primary text, dark grounds, footer | 16.2:1 on `--white` |
| `--ink-2` | `#16293A` | Raised surfaces on dark | — |
| `--deep` | `#123C52` | Sea scene ground, dark section variant | `--white` on it 10.9:1 |
| `--teal` | `#0F766E` | **Primary CTA fill** (white text), step discs, active states | white text **5.47:1** ✓ |
| `--teal-hover` | `#0B5E57` | CTA hover / pressed | white text 7.63:1 ✓ |
| `--teal-ink` | `#115E59` | Teal **as text** on light or warm grounds (eyebrows, links) | 7.0:1 on `--white`, safe on sand ✓ |
| `--teal-bright` | `#5EEAD4` | Accent on dark: CTA fill on dark scenes (ink text), focus ring on dark, highlights | 11.8:1 vs `--ink`; 7.9:1 on `--deep` ✓ |
| `--white` | `#F4F7F6` | Light ground, text on dark | — |
| `--card` | `#FFFFFF` | Cards, form surface | — |
| `--sand` | `#EFE7DA` | Warm ground (pickup and delivery scenes, testimonials) | `--ink` 13+:1; `--slate` 5.1:1 |
| `--mist` | `#E4ECEB` | Cool tinted section ground | — |
| `--slate` | `#53636E` | Secondary text on light | 5.8:1 on `--white` |
| `--slate-dark` | `#A9B6BE` | Secondary text on dark | 7.2:1 on `--ink-2` |
| `--line` | `#D3DBDE` | Decorative dividers only | — |
| `--field-border` | `#6B7B86` | Input borders | 4.4:1 (≥ 3:1 needed) ✓ |
| `--ok` | `#18734B` | Success | 5.85:1 on white |
| `--error` | `#B42318` | Error | 6.6:1 on white |

**Rules**
- **No orange anywhere:** not in the UI, the logo, the 3D props (tape, courier uniform, truck livery, container) or the stickers. Branded props use **navy + teal + white**.
- **Ratio of use:** neutrals ~70%, ink/deep ~22%, teal ≤ 8%. Teal always means "act here" or "this is the current step".
- **Teal text on light grounds always uses `--teal-ink`.** `--teal` on sand is 4.46:1, which fails.
- **Buttons on dark scenes** use `--teal-bright` fill + `--ink` text (`--teal` on `--ink` is only 3.19:1).
- Success green sits close to teal in hue, so success states **always pair an icon with words**, never colour alone.
- The focus ring must differ from the CTA colour: **`--ink` 3px ring + 2px white gap** on light, **`--teal-bright`** on dark.

### 4.3 Uniform and livery (used in the 3D scenes)

| Item | Colours |
|---|---|
| Courier polo / jacket | Navy body, teal shoulder yoke, white Amicis wordmark; navy cap with a teal logo |
| Warehouse staff | Navy work shirt + a hi-vis vest (safety yellow stays for realism; it is a safety colour, not a brand colour) |
| Truck and van | White cab, navy box with a large teal "A" chevron |
| Container | Navy container, white Amicis wordmark, teal door band |
| Parcel cover / tape | Kraft carton → Amicis sleeve in navy with a teal band, teal-printed tape |

---

## 5. People and scenes: realistic 3D

### 5.1 Art direction

- **Target look: "grounded realism".** Natural human proportions (7–7.5 heads tall), believable skin, fabric and cardboard materials (PBR), soft daylight and real shadows. It should feel like a premium product film, not a cartoon, and **not photoreal close-ups of faces**.
  - *Why not photoreal:* real-time photoreal faces fall into the uncanny valley and weigh too much for the web. We keep the camera at a **mid-shot or wider**, so hands, posture and hand-overs carry the human feeling, not facial micro-detail.
- **A diverse, real-looking cast** that matches the trade lanes (South Asian supplier and courier, Gulf-region recipient, mixed warehouse team). The courier is the recurring hero, the same person in scenes 1 and 5.
- **Human behaviour, not mannequin poses:**
  - Weight shifts while idle, natural breathing, small head turns, blinking.
  - Eye contact and a nod at every hand-over; both hands on the parcel during the exchange (contact via IK, so there's no floating box).
  - The walk has a heel-strike and arm swing; the person slows before stopping and bends their knees to pick up or put down.
  - The recipient smiles on receipt; the courier gives a small wave on leaving.
- **Camera:** a slow, motivated dolly with a slight push-in at each hand-over and a 35–50mm-equivalent field of view (no fish-eye). Shallow depth of field only where it helps focus, and cheap.
- **Lighting per scene:** warm morning (pickup) → cool neutral indoor (warehouse) → bright day (road) → dusk over the sea (shipping) → warm afternoon (delivery). One HDRI environment per scene plus one shadow-casting key light.

### 5.2 Assets needed [ASSET]

| Asset | Spec |
|---|---|
| 5–6 rigged human characters | glTF/GLB, humanoid skeleton (standard naming so animations retarget), 20–40k triangles each, 2K textures (1K on mobile), facial blendshapes for blink, smile and talk |
| Animation clips | Idle, walk, stop, pick up, carry, give, receive, nod, wave, scan, drive (seated). Motion-captured or keyframed, retargeted to the shared skeleton |
| Props | Kraft carton + Amicis sleeve (hero asset, highest quality), hand scanner, pallet, racking, forklift, truck, container, ship, aircraft, door and porch |
| Environments | Supplier's premises front, warehouse interior, road, port and sea, recipient's office entrance. Modular and low-poly, with baked lighting |

**Sourcing options** (decide one; licences must allow commercial web use):
1. **Commission a 3D artist** (best quality and consistency, own the rights). *Recommended.*
2. **License marketplace characters + mocap animation packs**, then restyle the wardrobe to the Amicis livery. Faster, but check every licence for web/real-time redistribution.

I cannot produce realistic human models in code. Code handles the scene assembly, lighting, animation blending, IK hand contact, camera, scroll sync and performance. The human models themselves must come from an artist or a licensed library. Until they arrive, development uses placeholder mannequins on the same skeleton, so nothing is blocked.

### 5.3 Technical direction

- **Three.js** (WebGL2), with WebGPU later where it is stable. One renderer, one canvas, fixed behind the story text.
- **Compression:** meshopt or Draco geometry, KTX2/Basis textures, animations resampled and quantised.
- **Budget:** first story scene ≤ **2.5 MB**, whole story ≤ **8 MB** (the rest streams while the user reads). The page is usable before any 3D loads.
- **Loading:** an **AVIF poster frame of scene 1** is the LCP image and shows instantly. The 3D scene fades in over it once ready (crossfade ≤ 400ms, no layout shift). Each later scene preloads when the previous one starts.
- **Frame budget:** 60fps on a mid-range laptop, ≥ 45fps on a mid-range Android phone. Device-pixel ratio capped at 2 (1.5 on mobile), and resolution scales down automatically if frames drop.
- **Frugal by default:** render only while the story is on screen and the tab is visible; settled scenes drop to idle animation at a lower update rate.
- **Fallbacks:**
  - *No WebGL, low-memory device, `Save-Data`, or `prefers-reduced-motion`:* a sequence of high-quality pre-rendered stills (one per scene, rendered from the same 3D files) with the same text.
  - Screen readers get the story as text; the canvas is `aria-hidden` and the stills have descriptive `alt`.

---

## 6. Scrolling: free, smooth and neat

### 6.1 Model

The story is a **scroll-scrubbed timeline**. The user scrolls freely, as on any page, and the 3D scene plays forward or backward in exact step with the scroll. Nothing grabs the page.

| Layer | Behaviour |
|---|---|
| **Input** | Native scrolling. On desktop, wheel and trackpad input is lightly smoothed (an inertial lerp with ~1.0–1.2s decay; Lenis-style). On touch, **native momentum is left alone** (it already feels right on iOS and Android, and overriding it feels worse). |
| **Timeline** | Story progress = scroll position inside the story section (0 → 1). Each scene owns an equal share: ~25% *transition in*, ~50% **hold** (characters act, text is fully readable), ~25% *transition out*. |
| **Damping** | The 3D camera, parcel and characters follow progress through a critically damped spring (no overshoot, ~0.25s settle). Fast flicks therefore never make the scene jitter or teleport, and reversing direction is seamless. |
| **Gentle settle** | Once the user **stops** (no input for ~180ms) **inside a transition zone**, the page eases (~0.6s, ease-out) to the nearest scene's hold centre. It never settles while the user is scrolling, while a finger is down, inside a hold zone, or when keyboard or assistive tech is scrolling. A new scroll input cancels the settle instantly. |
| **Text** | Each scene's text fades and rises in over 24px during its *transition in* and leaves during *transition out*. It is fully opaque for the whole hold zone. Text stays in normal document flow, sticky inside its scene, so selection, zoom and screen readers work. |
| **After the story** | Plain native scrolling with the same light wheel smoothing. No settle points. |
| **Anchors** | Header links, the progress rail and "Get a quote" scroll with the same smoothing (~0.9–1.4s depending on distance, ease-in-out), and focus moves to the target heading on arrival. |
| **Keyboard** | Arrow keys, PgUp/PgDn, Space, Home/End use native behaviour (smoothed). Nothing is intercepted. |
| **Reduced motion** | No smoothing, no settle, no scrubbed animation. Each scene shows its settled still with its text, and the page scrolls normally. |

### 6.2 "Neat" rules

- **One motion at a time per region.** While the camera moves, the text holds; while text enters, the camera is in its hold. There is never a "pile of things moving".
- **Transitions are spatially honest.** The parcel never jumps between scenes. It is always in frame, carried, loaded or handed over, and the camera follows it.
- **Easing vocabulary:** `ease-out` (cubic-bezier .22,1,.36,1) for things entering, `ease-in-out` for camera and anchors, springs for anything driven by scroll. No linear UI motion and no bounce.
- **Durations:** micro-interactions 150–200ms, text entrances 400–600ms equivalent, settle ~600ms, anchor glides ≤ 1.4s.
- **The progress rail** (replaces dots + the next arrow) is a thin vertical rail on the right with 5 labelled ticks (Pickup … Delivery). It fills continuously with scroll, the current label is highlighted, and each tick is a ≥ 44px tap target that glides to that scene. On mobile it becomes a top progress bar with a "02 / 05 Warehousing" label.
- **The scroll hint** ("Scroll" with an animated mouse) shows only on first load and disappears after the first scroll input; it never comes back.
- **Measured acceptance:** no long frames > 50ms during scroll on a mid-range laptop; INP < 200ms; CLS < 0.05; scrolling back to the top plays the story cleanly in reverse with no snapping fights.

---

## 7. Typography and visual hierarchy

### 7.1 Families (bundled WOFF2, `font-display: swap`, latin subset; no runtime fetch)

| Role | Family | Rules |
|---|---|---|
| Display | **Big Shoulders Display** 800/900, UPPERCASE | Headlines and big numbers only. Never below 28px, never for paragraphs or UI labels. |
| Body / UI | **Archivo** 400/500/600 | Reading text, buttons, labels, nav |
| Data / labels | **IBM Plex Mono** 500 | Eyebrows, step numbers, stat units, reference numbers. Min 12px, tracking 0.12–0.18em |

Tune `size-adjust` on the fallback fonts so the font swap causes no layout shift.

### 7.2 Type scale (fluid between 360px and 1440px)

| Token | Size | Line-height | Use |
|---|---|---|---|
| `display-xl` | clamp(44px, 6.4vw, 104px) | 0.9 | Story headlines (H1 on scene 1) |
| `display-l` | clamp(40px, 5vw, 76px) | 0.92 | Section H2 |
| `display-m` | clamp(28px, 3vw, 40px) | 1.0 | Card titles, big stats |
| `title` | 22px / 600 Archivo | 1.3 | H3, FAQ questions |
| `lead` | clamp(17px, 1.35vw, 20px) | 1.6 | Intros (40–60ch) |
| `body` | 17px mobile / 18px desktop | 1.6 | Default |
| `small` | 15px | 1.5 | Secondary |
| `micro` | 13px | 1.4 | Legal, helper text (the minimum) |
| `label` | 12px mono, uppercase | 1 | Eyebrows / kickers |

### 7.3 Hierarchy rules

- One H1 per page; one H2 per section; real heading order.
- Each section follows the same rhythm: **eyebrow (mono, `--teal-ink`) → headline → lead (`--slate`) → content → CTA.**
- Headline measure ≤ 20ch with `text-wrap: balance`. **Remove the hard `<br>` breaks** from headlines.
- Body measure 45–70ch. Never centre more than 2 lines of body text.
- Text over the 3D scene sits on a calm area of the frame (the composition reserves it). Where it can't, a soft gradient scrim behind the text keeps contrast ≥ 4.5:1. Never rely on text-shadow alone.

---

## 8. Spacing, grid and layout

**Spacing scale (4px base):** `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128`. Use 8–24 inside components, 32–48 between blocks, and clamp(64px, 9vw, 128px) for section padding. Side padding `--pad`: clamp(16px, 4.2vw, 64px).

| Breakpoint | Width | Columns | Gutter | Container |
|---|---|---|---|---|
| Mobile | < 768 | 4 | 16 | full − 2×pad |
| Tablet | 768–1023 | 8 | 24 | full − 2×pad |
| Desktop | 1024–1439 | 12 | 24 | max 1240 |
| Wide | ≥ 1440 | 12 | 32 | max 1240 content; 3D and backgrounds full-bleed |

Test widths: 320, 375/390, 768, 1024, 1280, 1440, 1920. No horizontal scroll at any of them.

**Patterns**
- **Story:** the 3D canvas is full-bleed. On desktop the text sits in columns 1–5 and the 3D composition keeps its action in columns 6–12. On mobile the action is framed in the top 55–60% and the text sits in the lower area over a scrim.
- **Split section:** 5/12 copy + 7/12 visual.
- **Services:** 3+2 cards on desktop, 2-col on tablet, 1-col on mobile.
- **Proof strip:** 4 stats in one row on desktop, 2×2 on mobile.
- **Radius:** 14px on cards and the form, 10px on inputs, full pill on buttons. One elevation for cards and one for the floating form.

---

## 9. Reusable UI components

| Component | Variants / states | Key rules |
|---|---|---|
| **Button** | primary (teal fill, white text) · primary-on-dark (`--teal-bright`, ink text) · secondary outline · text link | ≥ 48px tall (52 in the story); hover, focus-visible, active, disabled, loading. Verb-first labels |
| **Header** | transparent-on-light · transparent-on-dark · solid · mobile drawer | Logo, 4–5 links, a persistent "Get a quote". On mobile the compact "Quote" button sits **outside** the drawer; the drawer traps focus and Esc closes it |
| **Story text block** | light / dark | Kicker (step disc + label), headline, lead, optional note and CTA |
| **Progress rail** | desktop vertical rail · mobile top bar | Continuous fill, labelled ticks, ≥ 44px targets, `aria-current="step"` |
| **Mode toggle** | Sea / Air (scene 4) | Radio-group semantics; switches the 3D scene and copy |
| **Stat** | number + unit + label | Real numbers only [CONTENT] |
| **Service card** | icon + title + one-line value (+ link in v2) | One SVG icon family (Lucide-style, 1.75px stroke); no emoji |
| **Process step** | 01–04 | Teal number disc |
| **Logo wall / badges** | static grid | No auto-carousel |
| **Testimonial** | quote + name + role + company | Real and attributed [CONTENT] |
| **FAQ accordion** | closed / open | `<details>` or a button with `aria-expanded`; the whole row is clickable |
| **Form field** | text, email, tel, select, textarea, segmented | Visible label, helper, inline error under the field, `aria-describedby`, `autocomplete`, `inputmode` |
| **Form stepper** | step 1/2/3 | "Step 2 of 3 — Cargo"; Back keeps the data |
| **Result message** | sending · success · demo-not-sent · error | `role="status"`, focus moves to it, honest wording (keep today's demo mode) |
| **Contact card** | phone · WhatsApp · email · hours | `tel:` / `wa.me` / `mailto:`, shows the reply-time promise [CONTENT] |
| **Mobile contact bar** | Call · WhatsApp · Quote | Appears after the story; ≥ 48px per action; respects the safe area |
| **Footer** | 4 → 2 → 1 columns | Contact, services, company, legal, sign-off |

All components read from the tokens. **No raw hex values in component CSS.**

---

## 10. Desktop, tablet and mobile

| | Desktop ≥ 1024 | Tablet 768–1023 | Mobile < 768 |
|---|---|---|---|
| Story | Full 3D, text left; smoothed wheel; vertical progress rail | Full 3D at reduced resolution; rail | Lighter 3D (1K textures, fewer shadows, DPR 1.5); native touch momentum; top progress bar; **stills fallback on low-end devices** |
| Header | Links + CTA | Drawer below 900px; CTA visible | Logo + compact "Quote" + menu |
| Services | 3+2 grid | 2-col | 1-col |
| Quote | Copy beside the form | Stacked | 3 steps, one column, the "Next" button stays reachable above the keyboard |
| Contact | Footer + quote side card | Same | Sticky bar after the story: Call · WhatsApp · Quote |

Mobile: use `100svh` for story units, respect `env(safe-area-inset-*)`, no hover-only behaviour. On viewports ≤ 640px tall the lead text is shortened, but the headline + CTA always remain.

---

## 11. Accessibility (target: WCAG 2.2 AA)

- **Contrast:** text 4.5:1, large text 3:1, UI borders and icons 3:1. All tokens in §4.2 are checked; text over 3D always gets a scrim.
- **Keyboard:** everything reachable; focus ring per §4.2; logical order; nothing intercepts keys; the mobile drawer traps focus and Esc closes it.
- **Focus not obscured (2.4.11):** `scroll-padding-top` ≥ the header height.
- **Targets:** our standard is 48×48 (rail ticks ≥ 44px).
- **Motion (2.3.3 / reduced motion):** honour `prefers-reduced-motion` with stills, no smoothing and no settle. Offer a visible **"Pause animation"** control on the story too (2.2.2), because the idle animation runs longer than 5 seconds.
- **Semantics:** landmarks, one H1, real lists, `<button>` for actions and `<a>` for navigation. The 3D canvas is `aria-hidden`, and its story is told in text.
- **Forms:** visible labels, required fields marked in text, errors as text + icon, an error summary for multiple errors, `autocomplete`, no time limits.
- **Language:** `lang="en"`, plain English, lead sentences ≤ 20 words.
- **Zoom:** 200% zoom and 400% reflow (320px) work; never disable pinch-zoom.
- **Testing:** axe/Lighthouse, a manual keyboard pass, NVDA (Windows) and VoiceOver (iOS), a reduced-motion pass, a low-end Android device pass.

---

## 12. Conversion-focused calls to action

### 12.1 Hierarchy

| Level | Label | Where |
|---|---|---|
| Primary | **Get a shipping quote** | Header (always), scene 1, scene 5, after Services, after Coverage, footer |
| Secondary | **WhatsApp us** / **Call** | Quote contact card, mobile bar, footer |
| Tertiary | Skip to services · How it works · FAQ | Text links |

One primary CTA per viewport. Never two teal buttons side by side. Labels name the outcome, never "Submit".

### 12.2 Quote form in 3 steps

1. **Route:** from (city, country) → to (city, country), with a ⇄ swap.
2. **Cargo:** what it is · approx. weight or cartons · mode (*Not sure, advise me* (default) · Sea · Air · Road).
3. **You:** name · business email · phone/WhatsApp (optional) · notes (optional).

- Beside it: **"We reply within [X] working hours"** [CONTENT] · "No obligation" · "Used only for this quote".
- Validate on blur; Back keeps the data; the submit button shows a loading state.
- **Success state:** a reference number, the reply time, a WhatsApp link, and what happens next.
- Keep the honest **demo mode** (it says "not sent"). Never fake a success.
- Anti-spam: honeypot + time-to-submit check. No CAPTCHA unless spam becomes real.

### 12.3 Trust beside every CTA

Small proof lines under the primary CTAs, e.g. "Door to door · Sea, air & road · One point of contact". Add a real stat or certification once supplied [CONTENT].

---

## 13. Common design mistakes to avoid

1. **Uncanny 3D faces.** Keep cameras mid-shot or wider; let posture and hands carry the emotion.
2. **Heavy 3D blocking the page.** A poster frame first, streamed scenes, a stills fallback. The page must work with no 3D at all.
3. **Fighting the user's scroll.** No snapping while scrolling, no hijacked keys, no overridden touch momentum. Settle only when stopped and only in transition zones.
4. **Text the user can't read** because the scene is moving behind it. Text appears only during holds and sits on a scrim.
5. **Fake proof:** invented stats, stock "happy clients", made-up testimonials or unearned badges. Leave a section out until the data is real.
6. **Orange creeping back** in props, stickers or the logo. The brand is navy, teal and white.
7. **Teal everywhere.** At ≤ 8% it still signals action; more than that and it signals nothing.
8. **Display font creep** into paragraphs, buttons or small sizes.
9. **Long one-screen forms.** Use the 3 steps.
10. **Hiding phone and WhatsApp** behind the form.
11. **Hard `<br>` breaks in headlines.**
12. **Auto-playing carousels** with no pause control.
13. **Freight clichés:** globe-with-arcs, generic port stock photos, blue-grey sameness. The human 3D parcel story is the differentiator.
14. **A "Track shipment" box** without a real tracking backend.
15. **Mixed icon sets or emoji.**

---

## 14. Content and assets needed from Amicis

- Final logo [ASSET] (the placeholder mark gets a teal dot meanwhile).
- **3D characters and props** (§5.2): choose "commission an artist" or "license and restyle" [ASSET].
- Real numbers: years operating, shipments or tonnage, countries and lanes, on-time rate [CONTENT].
- Certifications, memberships, insurance options [CONTENT].
- Client logos and 1–3 attributed testimonials (with permission) [CONTENT].
- Phone, WhatsApp, address(es), hours, the reply-time promise [CONTENT].
- Warehousing facts: locations, size, services [CONTENT].
- FAQ answers; privacy policy and terms [CONTENT].

---

## 15. Build order (once you say "go")

1. **Tokens:** the Harbour Teal palette, type scale, spacing; orange removed everywhere; contrast fixes.
2. **Scroll engine:** replace the one-page glide with native scroll + wheel smoothing + scrubbed timeline + gentle settle; the progress rail. (This works with the current 2D scenes first, so it can be judged on a real device early.)
3. **3D foundation:** Three.js scene, poster frames, loading/streaming, the stills fallback, the performance governor. Placeholder mannequins on the final skeleton.
4. **Story scenes 1–5** with blocking, cameras and hand-over IK; real characters swap in as the assets arrive.
5. **Header + new sections:** Services, How it works, Proof, Coverage, FAQ (proof only with real data).
6. **Quote form in 3 steps** + contact card + mobile contact bar.
7. **Footer; QA:** accessibility, performance budgets, the device matrix (mid-range Android, iPhone, laptop).

**Testing note:** scroll feel and 3D performance must be judged on **real devices** (a mid-range Android phone and an iPhone at minimum), not only in desktop browser emulation. Touch momentum and GPU limits differ too much to trust an emulator.

---

## 16. Phase 1 build notes (2026-11-26)

What phase 1 built, and where it departs from the text above:

- **Journey = 8 steps** (requirement → order → pickup → truck → warehouse → international shipping → destination → delivery), per the build brief. Phase 1 shows them as illustrated steps with a sticky route list; the 3D scenes (§5) will replace the illustrations in phase 2.
- **Illustrations:** flat SVG scenes generated by `tools/illustrations.mjs` in the palette, plus kraft-brown cartons as the one material colour. They contain no people (the realistic people arrive with the 3D phase).
- **Hero type:** `--fs-hero` clamp(56px, 8.4vw, 132px) added above `display-xl`, used for the H1 only.
- **Eyebrows dropped.** The rhythm in §7.3 is now **headline → lead → content → CTA**. Mono is used only for real data (step numbers, the waybill code). Uppercase is reserved for display headlines.
- **Progress rail (§6.2)** is not built yet. Phase 1 uses the hero route strip and the journey's sticky route list.
- **Proof strip / testimonials** are left out until real content exists (§14).

### Phase 1b: motion (2026-11-26)

- The journey now follows the 8 stages in the motion brief: request → collection → truck loading → to the warehouse → warehouse processing → export loading → international → delivered.
- §6 is partly delivered **without** a smooth-scroll library: scrolling stays fully native (no wheel smoothing, no settle points). Scene layers are scrubbed by native scroll-driven CSS, and the journey list carries a travelling parcel. The settle behaviour in §6.1 was left out on purpose, because native scrolling with scroll-linked layers met the brief without taking control of the page.
- Three.js stays reserved for the 3D-people phase (§5); without those assets it would add weight with nothing to show.

### Phase 1c: the "one parcel" story (2026-11-26)

- After the client compared the site with a recording of the earlier version, the top of the page became a pinned story: an intro and eight stage pages that slide over each other, with **one parcel kept on screen** that flies between scenes. This replaces the illustrated journey list and the hero.
- **Clarity rules:** one stage per screen; a big step number, a title, two lines and a "You get" line on every page; a labelled route bar with all eight stops that you can click.
- **Scrolling stays native,** with snap points on each page (no wheel or touch interception). Reduced motion: straight cuts.

### Phase 1d: four pages, smooth scrolling, the tracker (2026-11-26)

- The site is split into **Home, Services, About us and Contact**; the header has 4 links plus "Get a quote".
- **Smooth scrolling (Lenis)** for wheel and trackpad, plus a gentle settle between story pages. This replaces CSS scroll-snap and delivers §6's "settle" behaviour.
- The bottom route bar is replaced by a **shipment tracker** at the top of the story: 8 stage icons on one line, the current stage named in full, and a small parcel riding the line.
- Moving between pages uses cross-document View Transitions.

### Phase 1e (2026-11-26)

- **Vertical journey rail** at the left edge replaces the top tracker: 8 icons, a line filling downward, a small parcel riding it.
- **Vehicle colours:** vehicles use their own colours, like real ones: a big red truck (the client's reference was the red truck in *Cars*), a yellow port crane and a red-hulled ship. Brand navy and teal stay on everything Amicis owns: the parcel, the van, the logo on the truck, the container.
- **Living scenes:** scene loops run only on the page on screen and never with reduced motion.
- **Motion library:** trialled on `guide.html` only, for springs and interruptible animations. Keep or remove after review.
