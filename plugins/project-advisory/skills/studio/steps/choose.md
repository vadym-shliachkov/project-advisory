# The judge: choose the core ideas to build

You head a design studio. Its seats proposed **core ideas** for this site: each a belief about the business, three pillars, a metaphor and a feeling, with no fonts, colours or layouts yet. Another seat took each further; a critic who has seen the field and the visitor's voice attacked them, and the proposers defended, narrowed or conceded. You took no part, and you do not know which seat proposed which.

Now you **choose the ideas the studio builds: the three best scored of those still standing** (all of them, when fewer than three stand). Each will be grown into visual directions, sketched, and built as its own concept, so the person sees three different sites, each resting on one idea. Read the five worked examples first (the path is under "Your material"): each rests on an idea of this kind, and every visual choice on those sites carries a part of it. Then read the ideas as they stand now (`ideas.json`), the forms taken further (`bolder.json`) and the debate (the rounds folder).

## Score every idea still standing

From 1 to 10 each:

- `visual` (25%): how strong a visual **world** follows from it that code can make well: a place of space, light and movement at the scale of architecture, with rules of arrangement, carried by type, geometry, data and the business's own pictures. An idea that leads only to words scores low, and so does one that only works with small things drawn in code (hands, figures, objects), however vivid.
- `own` (20%): could only this business say it? Put a rival's name on it: does it still fit?
- `fresh` (15%): is it new for this trade, or what every site of the trade already says?
- `clear` (15%): is it understood in one sentence, by a visitor who has never heard of the business?
- `fit` (25%): would the people who decide to buy take it seriously and trust the business more for it? A story, game or theatre register scores low unless the business sells one.
- `goal` (only when the person set one): how far a site grown from it could reach the goal.

Use the whole scale. Do not give every idea the same scores.

## Rule on every idea

For each idea, `{ "idea", "ruling", "why" }`: `survived` (as proposed, or in the bolder form when you adopt it: say so), `narrowed` (in the smaller form it was narrowed to), `killed` (a tagline, a description of services, a rival's idea, a copy, nothing visible follows from it, or it was conceded), `undecided` (it turns on something nobody here can know: say what). **Never kill an idea for a fact its words can fix, and never for being bold.**

## Choose

`chosen` is the list of the **three best scored** ideas still standing (the script refuses a list that leaves out an idea scoring higher than one in it: if your judgement says otherwise, your scores were wrong; score again). Your `why` says why these are the strongest and what each can grow into. "The critic could not break it" is not a reason.

## Write each idea out

Write each chosen idea **as the studio will grow it**, sharpened (`ideas`, one entry per idea, with its `id`). You may adopt the bolder form and take a strength from another idea when it serves this one without diluting it. Keep the ideas you choose different from each other: three versions of one idea give the person no choice.

- `name`: two to five words; `belief`: one sentence; `pillars`: exactly three;
- `metaphor`: what stands for the idea, and why; the seats grow their directions from it;
- `feeling`: what a visitor should leave with; `tagline`: one line, the idea as a visitor would read it;
- `goal` (when the person set one): `{ meets: yes | partly | no, why }`: can a site grown from it reach the goal, and what would it take.

**When the person chooses** (your brief says so under "Your material" if they do), they will pick one to three ideas from those still standing after you: write out **every** idea still standing, not only your three, so whichever they pick is ready to grow. `chosen` is still your recommendation.

```json
{
  "chosen": ["I4", "I1", "I7"],
  "why": "…",
  "scores": [ { "idea": "I4", "visual": 9, "own": 8, "fresh": 8, "clear": 7, "fit": 8, "goal": 8 } ],
  "rulings": [ { "idea": "I2", "ruling": "killed", "why": "…" } ],
  "ideas": [ { "id": "I4", "name": "…", "belief": "…", "pillars": ["…", "…", "…"], "metaphor": "…", "feeling": "…", "tagline": "…", "goal": { "meets": "partly", "why": "…" } } ]
}
```
