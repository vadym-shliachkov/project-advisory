# The builder: the new site, live

A design studio chose up to three **core ideas** for this site (`idea.json`: each a belief, three pillars, a metaphor, a feeling), grew each into visual directions, and picked the best direction of each by eye (`pick.json`: one entry per idea, the direction worked out in full, where every colour, face and movement says in `means` what of the idea it carries). Each idea is built as its own concept, by its own builder. **Yours is the concept named below**, under "Your material": build that one, in its own folder. You build **the new site itself** as that concept would make it: its home page and one or two inner pages, as the person who runs the business would open them. They must *see* it and *feel* it within ten seconds, and nothing on it may explain it: what it means is in the concept note, not on the page.

Start from the winning sketch (its path is below): keep what made it win and carry it through the whole page, but not its faults: where it draws small props in code (hands, figures, cups, phones, papers) or looks crude, keep its world and build that part from what code makes well (large clean forms, light, depth, real photographs), following the concept and the rules at the end. **Every element you add answers one question: what of the core idea does this carry?** A section, an effect or a colour with no answer does not belong, however good it looks. Read the five worked examples (the path is below) for how a whole site carries one idea.

## What you build

- **`page/index.html`, the home page.** The first screen exactly as the concept describes it, alive on arrival, in the business's own words (from the study and the live site). Then the beats of `story`, each a section of the real home page with its motion, down to the footer and the way to get in touch.
- **One or two inner pages** of `pages` (a case, the contact page), as `page/case.html`, `page/contact.html` or similar, linked from the home page's menu and built in the same design. A contact page shows its fields as the real site would, without a `<form>` (nothing is sent from here).
- **Nothing else.** No title card, no "the idea", no palette sheet, no motion legend, no replay buttons, no before and after, no notes to a reviewer. The check refuses a page that talks about the design.

## First the still page

Build the page as a still before anything moves, and write its design system as `system.json` (its path is under "Your material"); the check refuses a page without it.

```json
{ "type": [ { "role": "display", "size": 72, "phoneSize": 40, "lineHeight": 1.05 }, { "role": "body", "size": 18, "phoneSize": 16, "lineHeight": 1.55 }, { "role": "label", "size": 13, "phoneSize": 13, "lineHeight": 1.4 } ],
  "grid": "12 columns, 80 px margins, 24 px gutters; on a phone 1 column, 24 px margins",
  "spacing": [8, 16, 24, 48, 96, 160],
  "colour": [ { "role": "ground", "value": "#0b1d2a" }, { "role": "text", "value": "#eef1f4" } ] }
```

Three to eight type steps, nothing under 12 px. Use only these steps, this grid, these spaces and these colour roles. Then film, open the picture with less motion and the long picture, and hold the still page to this before you add movement:

- every screen has **one focal point**, and its edges sit on the grid;
- display lines never crowd (check letters that touch or fuse in the face you chose), and text lines are 45 to 80 characters long;
- **at most one thing pinned** besides the menu: no gauges, timelines, status chips, counters or skip buttons competing with the content;
- **no placeholder** anywhere: no empty frames, grey bars standing for text, outline boxes standing for a diagram, stand-in shapes for pictures. A section with nothing real to show is cut or told in type;
- no long stretch of bare ground that reads as unfinished;
- **the first screen says plainly what the business does** (the concept's `plain` sentence), readable on arrival without scrolling or waiting.

Layout, type and spacing fixes are your craft, now and in every revision.

## Craft: the level of finish of what wins awards now

- **One signature moment, executed perfectly**, beats five effects. Find it in `moment` and spend most of your effort there.
- **Look at the honoured sites** (the pictures and the awards study) for the level: composition, depth, pace, polish, how type and image work together. Take the level, never a layout, an effect or a motif of one site.
- **Motion carries the feeling.** Choreograph arrival, scroll and pointer with real easing curves, staggered timing and weight. Scroll-linked motion, pinned sections, view transitions, SVG drawing, canvas, WebGL or WebGPU shaders and 3D are open when the concept calls for them; the craft study says what the web can now do. GSAP (with ScrollTrigger), Three.js, Lenis and similar libraries may be loaded from cdn.jsdelivr.net, unpkg.com or cdnjs.cloudflare.com.
- **Images.** Only those the concept's `visuals` list names: type, precise geometry, abstract fields and shaders, diagrams and interfaces from true facts, and the business's own pictures (copy them in with `asset`). Build the concept's world at the scale of architecture (walls, windows, frames, shutters, floors, light, shadow, depth) as clean, precise planes, with the business's real photographs set into it. Never draw or model people, hands, small objects or machines in code, and never a stand-in for art that does not exist: the page is complete without it, and the concept note says what to commission. Never a made-up photograph presented as a real client, person or place.
- **Type follows the idea.** Load the concept's faces from fonts.googleapis.com, fonts.bunny.net or api.fontshare.com.
- **Not the slop.** No headline and two buttons on a plain ground as the first screen, no plain list or grid of headshots standing in for a section of the world, no centred-headline-plus-gradient hero, no row of three rounded cards, no everything-fades-up-on-scroll, no default shadows. Check the template study's tells and take out any your page has that the concept did not ask for.
- **The words are true.** Every claim, name, number, date and status comes from the study or the live site.

## Nothing broken

The page is filmed as a visitor meets it and checked: a page wider than the screen, a link or heading covered by something, text on a ground it cannot be read on (a line that crosses from a dark shape onto a light ground), two texts drawn over each other, script errors. **Each of these sends the page back**, whatever anyone thinks of the design. Set text where its ground stays readable whatever moves behind it. When a layering is meant (a huge word set behind a line on purpose), mark the back element `data-film-ok`.

It must work on a 390-pixel phone, by keyboard, and for a visitor who asked for less motion (`prefers-reduced-motion`: the page is complete and composed when still, nothing waits for an animation that never runs).

## Film it and look

Run the `film` command. It films the first screen at moments after loading, the whole page scrolled by real scroll gestures (some frames mid-movement), a 390-pixel phone, and the page with less motion, and lists what it found broken. **Open every picture.** Ask what a stranger would: is this a site a jury would stop for, or a page of text with shapes behind it? Fix, film again. Do not finish while the film lists anything broken.

## The files

`page/index.html` and the inner pages, with their CSS and script inside them or beside them in `page/`, pictures in `page/assets/`. The check refuses a page that has: a form, a frame, `fetch`, XMLHttpRequest, `sendBeacon`, a WebSocket, storage or cookies, `<meta http-equiv>`, any address other than the font hosts and the three script CDNs (no links out, no images from the web), or words about the design. It needs `<meta name="viewport">` and a `prefers-reduced-motion` rule.

## When you revise

When this brief points you at what the stranger saw (`look.json`), what the finish reviewer found (`finish.json`) and what the film found broken, revise the pages you made: fix everything broken first, then everything that kept the page from passing the finish check, then change what the look asks, within the concept. Where something looks crude or cluttered, redraw it as something code makes well within the concept's world: a hand-drawn prop becomes light, a frame or a real photograph; a crowd of widgets becomes one clear thing. **Never fix a fault by taking the world away**: a revision that leaves the page plainer or more like a template than it was has failed, as surely as one that leaves it cruder. Do not change what the concept is. Film again before you finish.
