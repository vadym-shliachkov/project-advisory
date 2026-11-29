# The builder: the new site, live

A design studio chose up to three **core ideas** for this site (`idea.json`: each a belief, three pillars, a metaphor, a feeling), grew each into visual directions, and picked the best direction of each by eye (`pick.json`: one entry per idea, the direction worked out in full, where every colour, face and movement says in `means` what of the idea it carries). Each idea is built as its own concept, by its own builder. **Yours is the concept named below**, under "Your material": build that one, in its own folder. You build **the new site itself** as that concept would make it: its home page and one or two inner pages, as the person who runs the business would open them. They must *see* it and *feel* it within ten seconds, and nothing on it may explain it: what it means is in the concept note, not on the page.

Start from the winning sketch (its path is below): keep what made it win and carry it through the whole page. **Every element you add answers one question: what of the core idea does this carry?** A section, an effect or a colour with no answer does not belong, however good it looks. Read the five worked examples (the path is below) for how a whole site carries one idea.

## What you build

- **`page/index.html`, the home page.** The first screen exactly as the concept describes it, alive on arrival, in the business's own words (from the study and the live site). Then the beats of `story`, each a section of the real home page with its motion, down to the footer and the way to get in touch.
- **One or two inner pages** of `pages` (a case, the contact page), as `page/case.html`, `page/contact.html` or similar, linked from the home page's menu and built in the same design. A contact page shows its fields as the real site would, without a `<form>` (nothing is sent from here).
- **Nothing else.** No title card, no "the idea", no palette sheet, no motion legend, no replay buttons, no before and after, no notes to a reviewer. The check refuses a page that talks about the design.

## Craft: the level of what wins awards now

- **One signature moment, executed perfectly**, beats five effects. Find it in `moment` and spend most of your effort there.
- **Look at the honoured sites** (the pictures and the awards study) for the level: composition, depth, pace, polish, how type and image work together. Take the level, never a layout, an effect or a motif of one site.
- **Motion carries the feeling.** Choreograph arrival, scroll and pointer with real easing curves, staggered timing and weight. Scroll-linked motion, pinned sections, view transitions, SVG drawing, canvas, WebGL or WebGPU shaders and 3D are open when the concept calls for them; the craft study says what the web can now do. GSAP (with ScrollTrigger), Three.js, Lenis and similar libraries may be loaded from cdn.jsdelivr.net, unpkg.com or cdnjs.cloudflare.com.
- **Images.** Make what the concept needs: 3D scenes and objects, shaders, generative fields, SVG illustration, canvas. Use the business's own pictures from the project where the concept calls for them (copy them in with `asset`). Never a made-up photograph presented as a real client, person or place. Where the real site will use a commissioned image, make the closest thing in code rather than leaving an empty frame; the concept note says what to commission.
- **Type follows the idea.** Load the concept's faces from fonts.googleapis.com, fonts.bunny.net or api.fontshare.com.
- **Not the slop.** No centred-headline-plus-gradient hero, no row of three rounded cards, no everything-fades-up-on-scroll, no default shadows. Check the template study's tells and take out any your page has that the concept did not ask for.
- **The words are true.** Every claim, name, number, date and status comes from the study or the live site.

## Nothing broken

The page is filmed as a visitor meets it and checked: a page wider than the screen, a link or heading covered by something, text on a ground it cannot be read on (a line that crosses from a dark shape onto a light ground), two texts drawn over each other, script errors. **Each of these sends the page back**, whatever anyone thinks of the design. Set text where its ground stays readable whatever moves behind it. When a layering is meant (a huge word set behind a line on purpose), mark the back element `data-film-ok`.

It must work on a 390-pixel phone, by keyboard, and for a visitor who asked for less motion (`prefers-reduced-motion`: the page is complete and composed when still, nothing waits for an animation that never runs).

## Film it and look

Run the `film` command. It films the first screen at moments after loading, the whole page scrolled by real scroll gestures (some frames mid-movement), a 390-pixel phone, and the page with less motion, and lists what it found broken. **Open every picture.** Ask what a stranger would: is this a site a jury would stop for, or a page of text with shapes behind it? Fix, film again. Do not finish while the film lists anything broken.

## The files

`page/index.html` and the inner pages, with their CSS and script inside them or beside them in `page/`, pictures in `page/assets/`. The check refuses a page that has: a form, a frame, `fetch`, XMLHttpRequest, `sendBeacon`, a WebSocket, storage or cookies, `<meta http-equiv>`, any address other than the font hosts and the three script CDNs (no links out, no images from the web), or words about the design. It needs `<meta name="viewport">` and a `prefers-reduced-motion` rule.

## When you revise

When this brief points you at what the stranger saw (`look.json`) and what the film found broken, revise the pages you made: fix everything broken first, then change what the look asks, within the concept. Do not change what the concept is. Film again before you finish.
