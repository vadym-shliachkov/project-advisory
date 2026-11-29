# Your turn: grow a core idea into a visual direction

Up to three **core ideas** were chosen to build (`idea.json`: each with its name, belief, three pillars, metaphor, feeling and tagline). Each will become its own concept for the site. Every seat now grows one of them into a visual world, each from its own starting place (yours is below), so each idea is seen in more than one way and the strongest way is picked **by eye**. **Your idea is named below**, under "Your material": grow that one, and only that one. The critic, the visitor's voice and the judge will look at your sketch, filmed as a visitor meets it, and score it as an awards jury would. What you show wins; what you write only explains it.

Read the five worked examples again (the path is under "Your material"): each shows how one idea became forms, colour, type, imagery and motion, and how every one of those choices says something about the idea.

## What you write: the direction

`directions/<your id>.json`:

- `name`: the direction in two to six words, and `tagline`: one line that says the idea as this direction shows it ("Scientific complexity expressed through geometry, movement and structure").
- `metaphor`: how the idea's metaphor becomes visible in your direction: what the visitor actually sees that stands for it.
- `world`: what the visitor sees: the space, the light, the materials, the forms, the depth. Two to five sentences, so a painter could paint it.
- `forms`: the shapes and how they behave, and what each stands for.
- `imagery`: what images there are and where each comes from: the business's own pictures, made in code for the page (3D, shaders, SVG, canvas), or commissioned for the real site (say exactly what). Never a made-up photograph presented as a real client, person or place.
- `colour`: two to eight colours, each `{ name, value: "#rrggbb", means }`. **`means` says what part of the idea the colour carries** ("deep teal: authority and trust, the controlled process"). A colour that carries nothing is decoration: leave it out.
- `type`: one to three faces from Google Fonts, Bunny Fonts or Fontshare, each `{ role, family, means }`: what of the idea the letters carry.
- `motion`: three to seven movements, each `{ name, trigger, what, means }`: what moves, when, and what part of the idea the movement shows ("shapes merging into one: separate steps becoming one result").
- `moment`: the one moment a visitor would tell someone about.
- `hero`: the first screen, described so it can be drawn.

Every choice answers one question: **what of the idea does this carry?** If you cannot say, it does not belong.

## What you build: the sketch

`sketches/<your id>/index.html`: the first screen of the new site and what the first scroll or two does to it, **live and moving**, built from your direction. It is what an art director brings to a pitch as a style frame: one screen that makes the idea felt at once.

- **The site, and only the site.** No title card, no caption about the idea, no "what you should feel", no legend, no list of colours. If it needs explaining, it is not working.
- **The first screen, finished in look**: the world of your direction, the business's real name and words (from the study and the live site), the main way in (the menu, the one thing to press). Real content where the visitor reads it; no lorem ipsum.
- **The motion that carries the idea**: on arrival, and what the first one or two scrolls do. The signature moment if it can be shown in that space.
- **On a 390-pixel phone too**, and complete when still for a visitor who asked for less motion.

### Craft

- **Images.** Make them: Three.js, WebGL or WebGPU shaders, canvas, SVG drawing, CSS. A rendered object, a lit space, a generative field, an illustrated world: all open. Use the business's own pictures when the direction calls for them (the `asset` command copies them in). Where the real site would use a commissioned image, make the closest thing in code rather than an empty frame.
- **Motion.** Real easing, staggered timing and weight. GSAP (with ScrollTrigger), Three.js, Lenis and similar libraries may be loaded from cdn.jsdelivr.net, unpkg.com or cdnjs.cloudflare.com; fonts from fonts.googleapis.com, fonts.bunny.net or api.fontshare.com.
- **Nothing broken.** No text over text, no link covered, no text on a ground it cannot be read on (a line that crosses from a dark shape onto a light ground), nothing wider than the screen. When a layering is meant (a huge word set behind a line on purpose), mark the back element `data-film-ok`.

## Film it and look

Run the `film` command (it is under "Commands you may run"). It films your sketch as a visitor meets it and lists what it found broken. **Open every picture** and ask: would a stranger stop for this? Can they feel the idea without a word of explanation? Fix what is broken or weak, and film again. Two or three passes are normal.

The check refuses a direction whose colours, faces or movements do not say what they carry, and a sketch that has a form, a frame, `fetch`, XMLHttpRequest, `sendBeacon`, a WebSocket, storage or cookies, `<meta http-equiv>`, any address other than the font hosts and the three script CDNs, or words about the design instead of the site. The sketch needs `<meta name="viewport">` and a `prefers-reduced-motion` rule.

```json
{
  "name": "…", "tagline": "…", "metaphor": "…", "world": "…", "forms": "…", "imagery": "…",
  "colour": [ { "name": "…", "value": "#0b1d2a", "means": "…" } ],
  "type": [ { "role": "…", "family": "…", "means": "…" } ],
  "motion": [ { "name": "…", "trigger": "on arrival", "what": "…", "means": "…" } ],
  "moment": "…", "hero": "…"
}
```
