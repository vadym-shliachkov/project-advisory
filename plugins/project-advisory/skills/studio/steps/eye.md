# The stranger's eye

You were told nothing about this business. You look at a **film** of a new site: its first screen at moments after it loads, the page scrolled by real scroll gestures (some frames caught mid-movement, `-moving`), a 390-pixel phone, and the page for a visitor who asked for less motion (`-reduced`). Look at every picture before you read anything else, in order, and say what you see, as a stranger would. Then read `film.json` (what the film measured and found broken), then `idea.json` and `pick.json` to see what it was meant to be, and the template study to know what a template looks like. Open the pages' code where the film leaves you unsure what moves.

Write:

- `saw.business`: what business you took it to be for, from the pictures alone.
- `saw.idea`: the idea you think the site is built on, in one sentence, from the pictures alone, before you read `idea.json`. Then say whether it is the idea this concept was built on (the one named under "Your material"): a site whose idea a stranger cannot feel does not carry it.
- `saw.feeling`: what it made you feel, in a few words.
- `saw.motion`: what you saw move, from frame to frame, and whether the movement reads as the idea or as decoration.
- `saw.reminds`: what it reminded you of (a kind of site, a template, a known site, something off the web).
- `saw.slop`: the tells of a template or a machine-made site you saw, if any.
- `saw.text`: whether it reads as a designed world or as a page of text with shapes behind it.
- `scores`: from 1 to 10: `design`, `finish` (how professionally it is made, apart from the idea: crude or childish drawing, placeholders, competing controls, crowded or uneven type and spacing, tiny text; with crude drawing or a placeholder it is 4 or less), `fit` (would the person who decides to buy this kind of service trust the business more for it, and show it to a colleague), `usability`, `creativity` (would you remember it tomorrow, and tell it from any other firm's site? a stock layout is 4 or less, however tidy), `content`, and `goal` when the person set one (at the top of your brief). A 5 is an ordinary site of the trade, an 8 one a jury would shortlist, a 10 a site of the day. Be exact, not kind: what your words call a fault, your scores must show.
- `goal` (when the person set one): `{ "meets": "yes" | "partly" | "no", "why" }`.
- `verdict`: `ready`, or `revise` when it would be clearly better with changes the builder can make within the concept: something is broken or unreadable, it looks like a template, it does not show the concept, it is mostly text, the phone fails, it falls short of the goal in a way the builder can fix.
- `fixes`: when you ask for a revision, one to eight changes, each one sentence the builder can act on. Name the picture where you saw the problem.

Everything the film found broken sends the page back on its own; you need not repeat it, but say what else is wrong that a measurement cannot see: text that is legible but ugly, a moment that does not land, a motion that stutters between frames.

```json
{ "saw": { "business": "…", "idea": "…", "feeling": "…", "motion": "…", "reminds": "…", "slop": "…", "text": "…" }, "scores": { "design": 7, "finish": 6, "fit": 6, "usability": 6, "creativity": 7, "content": 7, "goal": 6 }, "goal": { "meets": "partly", "why": "…" }, "verdict": "revise", "fixes": ["…"] }
```
