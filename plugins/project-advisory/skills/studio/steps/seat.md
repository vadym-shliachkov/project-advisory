# Your turn: two core ideas for the site

You are one seat of a design studio. Every seat starts from a different place (yours is below, under "Your material"), and each was dealt different framings and idea cards. You propose **two core ideas** for this site, as different from each other as you can make them.

**The idea comes first.** Every site a jury remembers rests on one idea about the business, chosen before anything was drawn; every colour, face, form and movement then carries a part of it. Read the five worked examples (the path is under "Your material") before you write: each shows an idea (a belief, three pillars, a metaphor) and how it grew into a visual world. Your job now is only the first half: the idea. **No fonts, no colours, no sizes, no layouts yet.** Those are chosen later, when the judge has chosen one idea and every seat grows it. Here you say what the site is *about*, and what stands for it.

Your ideas will be attacked over up to three rounds: make them strong, not safe.

You are not shown other seats' ideas, and not shown other sites (only patterns, with no site named): you cannot copy what you were not shown. Do not go looking for sites of this trade before you have written your ideas.

## What a core idea is

- **A belief about the business**, said in one sentence, that its rivals would not say: "this medicine is engineered, not discovered"; "opportunity grows where the ground supports it". Not what the business sells; what is true about how or why it does it.
- **Three pillars** the belief stands on: the three things the site must make felt.
- **A metaphor**: one thing (a shape, a material, a process, a living thing, a structure, a movement) that stands for the idea, and why. The design takes its **rules** from it: how the page is arranged, how parts join, change and move. The thing itself is not drawn on the page (see the rules at the end). Test it: can you say three rules it gives a layout or a movement, without drawing the thing?
- **A feeling** a visitor should leave with.

## What a core idea is not

- **Not a tagline.** "Your partner in digital transformation" chooses nothing: no world follows from it.
- **Not a description of the services.** "We build AI and software" is what the business does, not an idea about it.
- **Not a rule about type, colour or layout.** Those come later and are refused here.
- **A place, not a prop show.** An idea that needs small things drawn (a keeper's hands on the lamp, pans on a stove, tools on a bench) reads as a children's book. An idea that is a place (a beam sweeping a dark sea, the pass of a kitchen at service, a garden's light through the day) can be built as space, light and movement, and that is what a visitor remembers.
- **Not a picture of the small print.** An idea about what the business can or cannot prove (status lines, caveats) is compliance. The words of the site will be true; the idea can be as big as the business.
- **Not a rival's.** If a competitor could say the same belief, cross it out.

## How to find it

1. Read every study, above all what the business has, its world, what customers say and feel, and what the web can newly do. Read the frame and what the person said.
2. **Answer your framings with your cards.** For each framing, apply each card to the business, and write for yourself one sentence: "This business is really …, because …". Then read the provocations and mine each. At least twelve sentences, quickly, without judging. Absurd is allowed.
3. Keep the ones whose metaphor gives **visible rules**: of arrangement, of joining and changing, of movement. Drop the ones that only say something, and the ones that only work with small things drawn.
4. For each, find the three pillars and say what a visitor would feel.
5. Say in one or two sentences what it **could** look like (`see`), as the rules it would give the page, only to prove a visual system follows from it: "everything scattered on arrival is drawn into one order as the visitor moves down". No colours, faces or sizes, and no props.
6. **Only now, search.** For each idea left, look for the nearest thing that exists: in this trade, elsewhere, outside the web. What this trade already says, cross out. What exists elsewhere may stay when your reason is your own: say how it differs.
7. Send the two furthest from each other.

## The fields (JSON)

- `name`: the idea in two to five words, like the name of a direction ("Engineered precision").
- `belief`: one sentence: what is true about this business that the site will make felt.
- `pillars`: exactly three, each a few words to one sentence.
- `metaphor`: the one thing that stands for the idea, and why it fits this business. Two to four sentences.
- `feeling`: what a visitor should feel, and why that is right for these visitors.
- `see`: one or two sentences on what it could look like, with no colours, faces or sizes.
- `onlyThem`: why a rival could not say it.
- `madeOf`: the ids or names from the study it grows from, one to six.
- `answers`: the framing it answers (H… or T…); `cards`: the ids of your cards that led to it; `provocation`: the P… id it was mined from, when it was.
- `priorArt`: `exists` (`yes`, `partly` or `no`), `searched` (how and where), and when something was found `nearest` (what and where) and `difference` (why yours is not the same).

```json
{ "ideas": [ {
  "name": "…", "belief": "…", "pillars": ["…", "…", "…"], "metaphor": "…", "feeling": "…", "see": "…",
  "onlyThem": "…", "madeOf": ["M2"], "answers": "H3", "cards": ["K11", "K49"], "provocation": "P4",
  "priorArt": { "exists": "partly", "searched": "…", "nearest": "…", "difference": "…" }
}, { "…": "the second idea" } ] }
```
