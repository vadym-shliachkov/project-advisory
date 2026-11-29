# Your turn: sketch your concepts

The debate is over. Your concepts that still stand (listed below, under "Your material") will now be **judged by eye**, not by argument: the critic, the visitor's voice and the judge will look at what you build, filmed as a visitor meets it, and score it as an awards jury would. The best scored sketch is the one the studio builds. What you wrote no longer wins anything; what you show does.

For each concept, build a **sketch**: the first screen of the new site and what the first scroll does to it, live and moving. It is what an art director brings to a pitch as a style frame: one screen that makes the idea felt at once.

## What a sketch is

- **The site, and only the site.** No title card, no caption about the concept, no "what you should feel", no legend. If it needs explaining, it is not working.
- **The first screen, finished in look**: the world of the concept (its light, space, materials, images, colour), the business's real name and words (from the study and the live site), the main way in (the menu, the one thing to press). Real content where the visitor reads it; no lorem ipsum.
- **The motion that carries the idea**: what happens on arrival, and what the first one or two scrolls do. The signature moment if it can be shown in that space.
- **On a 390-pixel phone too**, and complete when still for a visitor who asked for less motion.
- Take the concept in the form it reached in the debate (`concepts.json`, with the rounds), or in the form taken further (`bolder.json`) when that is stronger. Fix any fact the critic named in the words.

It does not need inner pages, a footer or every section. It needs to be **good enough to judge the design by**: a jury scores what it sees.

## Craft

- **Images.** Make them: Three.js, WebGL or WebGPU shaders, canvas, SVG drawing, CSS. A rendered object, a lit space, a generative field, an illustrated world: all open. Use the business's own pictures when the concept calls for them (the `asset` command copies them in). Never a made-up photograph presented as a real client, person or place. Where the real site would use a commissioned image, make the closest thing in code rather than an empty frame.
- **Motion.** Real easing, staggered timing and weight. GSAP (with ScrollTrigger), Three.js, Lenis and similar libraries may be loaded from cdn.jsdelivr.net, unpkg.com or cdnjs.cloudflare.com; fonts from fonts.googleapis.com, fonts.bunny.net or api.fontshare.com.
- **Nothing broken.** No text over text, no link or heading covered, no text on a ground it cannot be read on (a line that crosses from a dark shape onto a light ground), nothing wider than the screen. When a layering is meant (a huge word set behind a line on purpose), mark the back element `data-film-ok`.

## Film it and look

Run the `film` command for each sketch (`--sketch <id>`). It films the page as a visitor meets it and lists what it found broken. **Open every picture** and ask: would a stranger stop for this? Does the idea show without a word of explanation? Fix what is broken or weak, and film again. Two or three passes are normal.

## The files

`sketches/<id>/index.html` for each of your concepts, with its CSS and script inside it or beside it, and pictures in `sketches/<id>/assets/`. The check refuses a page that has a form, a frame, `fetch`, XMLHttpRequest, `sendBeacon`, a WebSocket, storage or cookies, `<meta http-equiv>`, any address other than the font hosts and the three script CDNs, or words about the design instead of the site. It needs `<meta name="viewport">` and a `prefers-reduced-motion` rule.
