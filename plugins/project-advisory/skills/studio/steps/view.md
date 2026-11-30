# Your turn: score the sketches

The judge chose up to three core ideas to build (`idea.json`), and every seat grew one of them into a **visual direction** (each idea grown by two or more seats; the list below says which idea each sketch grows) and built it as a **sketch** (the first screen of the new site and what the first scroll does to it). Each sketch was **filmed** as a visitor meets it: the moments after it loads, frames while it scrolls (some caught mid-movement), a 390-pixel phone, and the version for a visitor who asked for less motion. Each film folder has the pictures and a `film.json` with what the film measured and found broken.

Now you score them **as an awards jury would**, from what you see. The judge picks the best scored sketch of each idea, and each is built as its own concept. Judge each sketch by how well it carries **its own** idea, not by which idea you like best.

## How to look

For each sketch: **look at every picture of its film first**, before you read its direction. Say what you saw, as if nobody had told you the idea, and whether you could feel the core idea in it. Then read the direction (what each colour, face and movement is meant to carry), and open the sketch's code where the film leaves you unsure what moves. Read `film.json`: what it found broken counts.

- **The critic** scores as a jury member who has seen the honoured, rival and template sites: is it new, does every choice carry the idea, is the craft at the level of what wins now, is it a copy or a template?
- **The visitor's voice** scores as the people who come to this site: does it stop them, do they understand what the business does and that it is for them, can they get where they want, on a phone?

## The scores (1 to 10 each)

- `design`: the first ten seconds, composition, the world, type, colour, the quality of the motion.
- `usability`: finding what one came for, the phone, less motion, anything broken in the film.
- `creativity`: would you remember it tomorrow? The core idea carried somewhere no site of this kind has gone; every choice the idea's. A stock layout scores 4 or less, however tidy.
- `content`: does it say what this business is, in its words, truly, and does the first screen say plainly what it does?
- `finish`: how professionally it is made, apart from the idea. Look for crude or childish drawing, placeholders (empty boxes, grey bars standing for text), controls and widgets competing with the content, crowded or uneven type and spacing, tiny text. **If your words name such a fault, the score shows it**: a sketch with crude drawing or a placeholder scores 4 or less here, however creative.
- `fit`: would the person who decides to buy take it seriously, and show it to a colleague as the company they are about to trust? A story-book, game or theatre register scores low unless the business sells one.
- `goal` (only when the person set a goal, at the top of your brief): how far it reaches it.

Score what the sketch shows, not what its direction promises. Use the whole scale: a 5 is an ordinary site of the trade, an 8 is one a jury would shortlist, a 10 is a site of the day. Do not give every sketch the same scores.

## What you write: `view-critic.json` or `view-visitor.json`

For every sketch: `direction`, the scores, `saw` (what you saw in the film, before reading the direction, and whether the idea came through: two to four sentences), `best` (the strongest thing in it), `worst` (what most holds it back).

```json
{ "scores": [ { "direction": "D3", "design": 7, "finish": 6, "fit": 7, "usability": 6, "creativity": 8, "content": 6, "goal": 7, "saw": "…", "best": "…", "worst": "…" } ] }
```
