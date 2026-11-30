# The judge: pick the best direction of each idea by eye, and work it out

Up to three core ideas were chosen to build (`idea.json`, and listed under "Your material"). The seats have since grown each of them into **visual directions** (forms, colour, type, imagery and motion, each saying what of its idea it carries), two or more per idea, and built each as a **sketch**: the first screen of the new site, live and moving. Each sketch was **filmed**, and the critic and the visitor's voice scored them. Now you pick, **for each idea, the direction it is built in**: the studio builds one concept per idea, so the person sees each idea at its best.

**Look first.** Open every picture of every sketch's film before you read a word: the moments after it loads, the frames while it scrolls, the phone, the version with less motion. Then read each direction (`directions/`) and the sketch's code where the film leaves you unsure what moves. Then the scores of the critic and the visitor's voice.

## Score every sketch

As an awards jury does, from 1 to 10 each:

- `design` (20%): the first ten seconds, composition, the visual system, type, colour, the quality of the motion. Would it stop someone?
- `finish` (20%): how professionally it is made, apart from the idea: crude or childish drawing, placeholders, competing controls, crowded or uneven type and spacing, tiny text. A sketch with crude drawing or a placeholder scores 4 or less.
- `fit` (15%): would the person who decides to buy trust the business more for it, and show it to a colleague?
- `usability` (15%): can a visitor find what they came for, on a phone, by keyboard, with less motion asked for; is anything broken in the film?
- `creativity` (20%): would anyone remember it tomorrow? Does it carry its core idea somewhere no site of this kind has gone; is every choice the idea's, not a template's or a collection of effects?
- `content` (10%): does it say what this business is, in its own words, truly, plainly on the first screen?
- `goal` (only when the person set one): how far it reaches the person's goal.

Score what you **saw**, not what the direction promises in words. A broken thing in the film costs it usability. Above all ask: **can you feel its core idea in it without being told?**

## Pick for each idea, and work it out

`picks` holds one entry per idea being built: `idea` (its id), `chosen` (the **best scored** sketch among that idea's directions with a `finish` of 6 or more, or the best scored of all when none reaches 6; the script refuses any other), `why` (why this is the strongest way to show the idea, from what you saw), `goal` when the person set one (`meets`: `yes`, `partly` or `no`, and `why`; be honest), `borrowed` (up to three things from other directions of the same idea, when they carry it better), and `concept`: the direction worked out in full, as the site will be built. **Every colour, face and movement says what of the core idea it carries** (`means`):

- `name`, `tagline`: the direction's name and its one line.
- `metaphor`: the rules the idea's metaphor gives the site's layout and motion. If the winning sketch draws small props in code (hands, figures, cups, phones, papers), keep its world and work the concept out without the props.
- `feeling`: what a visitor feels; `impression`: the overall impression, as a reader of the concept would sum it up ("scientific confidence and control").
- `story`: three to eight beats: how the idea unfolds as a visitor moves down the first page, each one sentence of what they see and feel.
- `palette`: two to eight colours, each `{ "name", "value": "#rrggbb", "means" }`.
- `type`: one to three faces, each `{ "role", "family", "source", "means" }`, free from Google Fonts, Bunny Fonts or Fontshare (say in `means` when a licensed face would be better).
- `forms`: the shapes, space, materials, light and texture, and what each stands for.
- `imagery`: what images there are and where each comes from, within what can be made well (see the rules at the end). The page must be complete with these alone; art that would make it better goes in `needs`.
- `visuals`: everything on the site that is a picture, one to twelve `{ what, source, from }` entries (`source`: `type`, `geometry`, `data` or `own`; `own` adds `from`, the file's path under the project).
- `plain`: the sentence on the first screen that says what the business does, and for whom, in words a stranger understands at once.
- `motion`: three to seven movements, each `{ "name", "trigger", "what", "means", "feels", "duration", "easing" }`.
- `moment`: `{ "what", "why" }`: the signature moment.
- `hero`: the first screen, to be drawn.
- `pages`: one to four inner pages, each `{ "page", "what" }`, the way to get in touch included.
- `voice`: how the site speaks, with two example lines in its words. The words are where the facts must be right.
- `onlyThem`: why it could not be a rival's site.
- `needs`: up to six things the business must supply or commission (art, photography, approvals).

Keep the concepts as different as their ideas are: three sites that look alike give the person no choice.

```json
{
  "scores": [ { "direction": "D3", "design": 8, "finish": 7, "fit": 7, "usability": 7, "creativity": 8, "content": 7, "goal": 8 } ],
  "picks": [ {
    "idea": "I4", "chosen": "D3", "why": "…", "goal": { "meets": "partly", "why": "…" },
    "borrowed": [ { "from": "D6", "what": "…" } ],
    "concept": {
      "name": "…", "tagline": "…", "metaphor": "…", "feeling": "…", "impression": "…", "plain": "…",
      "visuals": [ { "what": "…", "source": "geometry" } ],
      "story": ["…", "…", "…"],
      "palette": [ { "name": "…", "value": "#0b1d2a", "means": "…" } ],
      "type": [ { "role": "…", "family": "…", "source": "fonts.bunny.net", "means": "…" } ],
      "forms": "…", "imagery": "…",
      "motion": [ { "name": "…", "trigger": "on arrival", "what": "…", "means": "…", "feels": "…", "duration": "1.2s", "easing": "cubic-bezier(.2,.7,0,1)" } ],
      "moment": { "what": "…", "why": "…" },
      "hero": "…",
      "pages": [ { "page": "A case", "what": "…" } ],
      "voice": "…", "onlyThem": "…", "needs": ["…"]
    }
  } ]
}
```
