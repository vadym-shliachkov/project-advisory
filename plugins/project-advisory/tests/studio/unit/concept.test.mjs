import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { COMMANDS, STUDY, MAX_REVISIONS, ideaErrors, directionErrors, pageErrors, findStudies, deal, total, ideaTotal, visualErrors, conceptErrors, systemErrors, finishGate, makeLineup, rememberUnusable } from '../../../skills/studio/scripts/studio.mjs';
import { detectTech } from '../../../skills/studio/scripts/lib/probe.mjs';
import { BLOCKING, blockingOf, unreadable, contrast, decodePng } from '../../../skills/studio/scripts/lib/film.mjs';
import zlib from 'node:zlib';

process.env.COUNCIL_NO_BROWSER = '1';
const SKILL = path.resolve(import.meta.dirname, '../../../skills/studio');
const SEATS = JSON.parse(fs.readFileSync(path.join(SKILL, 'references', 'seats.json'), 'utf8')).seats.map((s) => s.role);
const CARDS = JSON.parse(fs.readFileSync(path.join(SKILL, 'references', 'cards.json'), 'utf8')).cards;
const run = (cmd, o = {}) => COMMANDS[cmd]({ ...o });
const put = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data)); };
const state = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'studio.json'), 'utf8'));

// A project with every study left by an earlier session, one picture of its own, and nothing else.
function project({ kinds = Object.keys(STUDY) } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-concept-'));
  const old = path.join(root, '.project-health', 'studio', '2026-01-01');
  for (const k of kinds) put(path.join(old, 'study', `${k}.md`), `# ${k}\n${'A pottery that fires with wood for three days. '.repeat(40)}`);
  fs.mkdirSync(path.join(old, 'study', 'looks'), { recursive: true });
  put(path.join(old, 'studio.json'), { id: '2026-01-01', version: 5, phase: 'done', closedSession: true, url: 'https://example.com', study: { kinds: {}, looks: [] }, studyVersions: Object.fromEntries(kinds.map((k) => [k, STUDY[k].v])) });
  put(path.join(root, 'img', 'kiln.jpg'), 'jpg');
  return root;
}

// A core idea: a belief, three pillars, a metaphor, a feeling. No look yet.
const idea = (over = {}) => ({
  name: 'Fire decides',
  belief: 'Every pot here is finished by three days of fire that no person fully controls, and that is what makes each one unrepeatable.',
  pillars: ['Patience: three days and nights of stoking', 'Chance: the flame marks each pot its own way', 'Craft: people who read the fire'],
  metaphor: 'The kiln mouth at night: a low glow in the dark that breathes as it is stoked. It is the whole business in one image: heat, waiting, and something coming out changed.',
  feeling: 'Warm patience: something slow and real is happening, and a visitor is let in to watch it.',
  see: 'A dark field lit from below by a breathing glow, from which one pot surfaces at a time.',
  onlyThem: 'Only a wood-firing pottery has a three-day fire to show.',
  madeOf: ['M1', 'W2'],
  ...over,
});
const seatIdea = (dealt, over = {}) => idea({ answers: dealt.framings[0], cards: [dealt.cards[0]], priorArt: { exists: 'partly', searched: 'Searched for kiln and fire sites of potteries and studios.', nearest: 'A glassworks site with a furnace video.', difference: 'Theirs shows the furnace; here the fire decides the work.' }, ...over });

const VISUALS = [{ what: 'the glow, a soft field of light that breathes', source: 'geometry' }, { what: 'the pottery\'s photograph of the kiln', source: 'own', from: 'img/kiln.jpg' }];
const SYSTEM = { type: [{ role: 'display', size: 72, phoneSize: 40, lineHeight: 1.05 }, { role: 'body', size: 18, phoneSize: 16, lineHeight: 1.55 }, { role: 'label', size: 13, phoneSize: 13, lineHeight: 1.4 }], grid: '12 columns, 80 px margins; 1 column on a phone', spacing: [8, 16, 32, 96], colour: [{ role: 'ground', value: '#1a1714' }, { role: 'text', value: '#f2ede6' }] };
const finishOf = (pictures, by, remembered = {}) => ({ lineup: pictures.map((picture) => ({ picture, finish: by[picture] ?? 7, memorable: remembered[picture] ?? 7, why: 'Even spacing and a clear order.' })), faults: [], audience: { plain: true, says: 'A pottery that fires its pots with wood.', trust: 8, why: 'It looks made with care, and says what it sells.' } });

// A visual direction: the chosen idea grown into a world, every choice saying what of the idea it carries.
const direction = (over = {}) => ({
  name: 'The kiln at night', tagline: 'Three days of fire, felt in one breath of light.',
  metaphor: 'The kiln mouth is the first screen: the glow is the fire deciding, and each pot surfaces from it changed.',
  world: 'A dark field lit from below by firelight; the pots appear as silhouettes in the glow; colour comes from the flame and the ash on the glaze, nothing else.',
  forms: 'Round pots in silhouette and the arch of the kiln: the vessel and the fire that finishes it.',
  imagery: 'The pottery\'s own photographs of the firing; the glow made in a shader for the page.',
  colour: [{ name: 'Ash', value: '#1a1714', means: 'the long waiting in the dark' }, { name: 'Flame', value: '#ff7a1a', means: 'the fire that decides every pot' }],
  type: [{ role: 'All', family: 'Fraunces', means: 'like the stamps on the pots: a hand, not a machine' }],
  motion: [1, 2, 3].map((i) => ({ name: `M${i}`, trigger: 'scroll', what: 'the glow breathes', means: 'the fire being stoked: patience' })),
  moment: 'Scrolling to the end, the fire dies down and the first pot comes out, still glowing.',
  hero: 'A dark screen, the kiln mouth glowing low in the middle, one line of words above it.',
  visuals: VISUALS,
  ...over,
});

const FRAME = {
  ideal: 'A visitor feels the heat of the kiln and knows within a moment that every pot here went through a three-day fire.',
  contradictions: [{ want: 'a slow fire', butThen: 'the buyer waits', separate: 'in time' }, { want: 'darkness', butThen: 'the pots are hard to see', separate: 'on condition' }],
  morphology: [{ name: 'First screen', options: ['a scene', 'an object', 'a mechanism'], now: -1 }, { name: 'Character', options: ['light', 'material', 'motion'], now: 0 }, { name: 'What moves', options: ['nothing', 'the fire', 'the visitor'], now: 0 }],
  evolution: { now: 'a brochure', next: 'a place people come back to at each firing' },
  questions: ['make the site feel like standing at the kiln?', 'let the fire tell the time?', 'make waiting the pleasure?', 'show a pot before it exists?', 'make the visitor stoke the fire?', 'make a site with no pictures of pots?'].map((t, i) => ({ text: `How might we ${t}`, altitude: i < 2 ? 'reframe' : 'wide' })),
};

// The judge's choice of the core ideas to build: the best scored, each written out as it will be grown.
const iscore = (id, n = 6, over = {}) => ({ idea: id, visual: n, own: n, fresh: n, clear: n, fit: n, ...over });
const worked = (id, over = {}) => ({ id, name: id === 'I1' ? 'Fire decides' : `Idea ${id}`, belief: idea().belief, pillars: idea().pillars, metaphor: idea().metaphor, feeling: idea().feeling, tagline: 'Three days of fire in every pot.', ...over });
const choice = (ids, chosen, over = {}) => ({
  chosen,
  why: 'The sharpest beliefs, made of what the pottery has, and their metaphors can be seen and can move.',
  scores: ids.map((id) => iscore(id, chosen.includes(id) ? 8 - chosen.indexOf(id) : 4)),
  rulings: ids.map((id) => ({ idea: id, ruling: chosen.includes(id) ? 'survived' : 'killed', why: 'Ruled on what was said in the debate.' })),
  ideas: chosen.map((id) => worked(id)),
  ...over,
});

// The worked-out direction of one concept.
const concept = (name = 'The kiln at night') => ({
    name, tagline: 'Three days of fire, felt in one breath of light.', feeling: idea().feeling,
    metaphor: 'The kiln mouth is the first screen: the glow is the fire deciding, and each pot surfaces from it changed.',
    impression: 'Warm, patient and alive: a place where things are made by fire, not by machine.',
    story: ['Dark.', 'The glow.', 'The first pot.'],
    palette: [{ name: 'Ash', value: '#1a1714', means: 'the long waiting in the dark' }, { name: 'Flame', value: '#ff7a1a', means: 'the fire that decides every pot' }],
    type: [{ role: 'All', family: 'Fraunces', source: 'fonts.bunny.net', means: 'like the stamps on the pots: a hand, not a machine' }],
    forms: 'Round forms in silhouette, the kiln arch, smoke and the grain of ash on glaze.',
    imagery: 'The pottery\'s own photographs of the firing, from its photos folder.',
    motion: [1, 2, 3].map((i) => ({ name: `M${i}`, trigger: 'scroll', what: 'the glow breathes', means: 'the fire being stoked: patience', feels: 'patience', duration: '3s', easing: 'ease-in-out' })),
    moment: { what: 'The first pot comes out.', why: 'It is what the visitor waited for.' },
    hero: 'A dark screen with the kiln mouth glowing low and one line of words above it.',
    pages: [{ page: 'A pot', what: 'The pot turning in firelight.' }],
    voice: 'Few words, like a firing log: "Day two. Stoked at four."',
    onlyThem: idea().onlyThem,
    needs: ['Photographs of the firing'],
    plain: 'A pottery that fires every pot with wood for three days.', visuals: VISUALS,
});

// The judge's picks: for each idea being built, the best scored of its directions, worked out in full.
// `byIdea` maps an idea to its directions; the first of each is the one picked and scores best.
const pick = (byIdea, over = {}) => ({
  scores: Object.values(byIdea).flatMap((ds) => ds.map((d, i) => score(d, i === 0 ? 8 : 5))),
  picks: Object.entries(byIdea).map(([idea, ds]) => ({ idea, chosen: ds[0], why: 'The glow carries the idea at once and the pots surface from it exactly as the fire decides them.', borrowed: [], concept: concept(idea === 'I1' ? 'The kiln at night' : `The ${idea} direction`) })),
  ...over,
});
const GOOD_PAGE = '<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="https://fonts.bunny.net/css?family=fraunces"><script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script><svg xmlns="http://www.w3.org/2000/svg"></svg><style>@media (prefers-reduced-motion: reduce){*{animation:none}}</style><img src="assets/kiln.jpg"><h1>The kiln</h1>';
const note = (id, presses) => ({ idea: id, says: 'Close to nothing the trade says; one belief throughout; it would feel warm.', strongest: 'the glow of the kiln', flags: [], presses });
const SKETCH = GOOD_PAGE.replace('<img src="assets/kiln.jpg">', '<canvas></canvas>');
const score = (id, n = 6, over = {}) => ({ direction: id, design: n, finish: n, fit: n, usability: n, creativity: n, content: n, ...over });
const seen = (id, n) => ({ ...score(id, n), saw: 'A dark screen with a low orange glow that breathes as the page scrolls.', best: 'the glow of the kiln mouth', worst: 'the words are small on the phone' });

test('a core idea is a belief, three pillars, a metaphor and a feeling, said before any look; a rule about type or a detail of the look is refused', () => {
  assert.deepEqual(ideaErrors(idea(), 'i'), []);
  const typeRule = ideaErrors(idea({ belief: 'Type weight is the proof: settled facts get heavier type on every page of the site.' }), 'i');
  assert.ok(typeRule.some((e) => /size or weight of type/.test(e)), typeRule.join('\n'));
  assert.ok(ideaErrors(idea({ pillars: ['one', 'two'] }), 'i').some((e) => /exactly three/.test(e)));
  assert.ok(ideaErrors(idea({ metaphor: 'A deep orange #ff7a1a glow behind a warm serif headline, like the kiln mouth at night, breathing.' }), 'i').some((e) => /detail of the look/.test(e)), 'no colours or faces in an idea');
  assert.ok(ideaErrors(idea({ name: 'The pottery that fires its pots with wood' }), 'i').some((e) => /two to five words/.test(e)));
  const dealt = { framings: ['H1'], cards: ['K1', 'K2', 'K3'] };
  assert.ok(ideaErrors(idea(), 'i', { dealt }).some((e) => /answers/.test(e)), 'a seat says which framing it answers');
  assert.ok(ideaErrors(seatIdea(dealt, { cards: ['K40'] }), 'i', { dealt }).some((e) => /cards/.test(e)), 'only the cards dealt');
  assert.ok(ideaErrors(seatIdea(dealt, { priorArt: { exists: 'maybe' } }), 'i', { dealt }).some((e) => /priorArt/.test(e)), 'prior art is searched');
  assert.deepEqual(ideaErrors(seatIdea(dealt), 'i', { dealt }), []);
});

test('a direction grows the idea into a look where every colour, face and movement says what of the idea it carries', () => {
  assert.deepEqual(directionErrors(direction()), []);
  assert.ok(directionErrors(direction({ colour: [{ name: 'Ash', value: '#1a1714' }, { name: 'Flame', value: '#ff7a1a', means: 'the fire' }] })).some((e) => /colour.*means/.test(e)), 'a colour that carries nothing is refused');
  assert.ok(directionErrors(direction({ type: [{ role: 'All', family: 'Fraunces' }] })).some((e) => /type.*means/.test(e)));
  assert.ok(directionErrors(direction({ motion: [{ name: 'M1', trigger: 'scroll', what: 'fades up', means: '' }] })).some((e) => /motion/.test(e)));
});

test('the cards push towards worlds and motion: no card asks for type only or stillness, and every seat is dealt three families', () => {
  assert.ok(!CARDS.some((c) => /^(Type only|Nothing moves|The sentence as the picture)$/.test(c.name)));
  assert.ok(CARDS.filter((c) => c.family === 'visual').length >= 4);
  const dealt = deal({ id: 'x' }, { questions: [{ id: 'H1' }, { id: 'H2' }], contradictions: [{ id: 'T1' }] });
  for (const seat of SEATS) {
    const families = dealt[seat].cards.map((id) => CARDS.find((c) => c.id === id).family);
    assert.equal(new Set(families).size, 3, seat);
    assert.ok(dealt[seat].framings.length >= 1);
  }
  const picked = deal({ id: 'x', framingPick: ['T1'] }, { questions: [{ id: 'H1' }, { id: 'H2' }], contradictions: [{ id: 'T1' }] });
  assert.ok(picked[SEATS[0]].framings.includes('T1'), 'the person\'s pick is dealt first');
  assert.deepEqual(deal({ id: 'x' }, { questions: [{ id: 'H1' }], contradictions: [] }), deal({ id: 'x' }, { questions: [{ id: 'H1' }], contradictions: [] }), 'the deal is the same every time');
});

test('the page check lets in fonts, script CDNs and its own files, and nothing that sends or loads from elsewhere', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-page-'));
  put(path.join(dir, 'page', 'assets', 'kiln.jpg'), 'jpg');
  put(path.join(dir, 'page', 'index.html'), GOOD_PAGE);
  assert.deepEqual(pageErrors(dir), []);
  put(path.join(dir, 'page', 'index.html'), '<!doctype html><img src="https://tracker.example.com/x.png"><img src="assets/missing.png"><form></form><script>fetch("/x");localStorage.a=1</script>');
  const e = pageErrors(dir).join('\n');
  for (const want of [/tracker\.example\.com/, /missing\.png/, /a form/, /fetch/, /storage/, /viewport/, /prefers-reduced-motion/]) assert.match(e, want);
  // A page that presents the design instead of being the site is refused, whatever words it uses for it.
  for (const pitch of ['<h2>The idea</h2>', '<button>Play again</button>', '<p>Concept: The kiln · 2026</p>', '<a href="#x">Skip to the idea</a>', '<figcaption>390 pixels wide</figcaption>', '<p>The page you just saw is the new home page.</p>']) {
    put(path.join(dir, 'page', 'index.html'), GOOD_PAGE.replace('<h1>The kiln</h1>', `<h1>The kiln</h1>${pitch}`));
    assert.ok(pageErrors(dir).some((x) => /talks about the design/.test(x)), pitch);
  }
  put(path.join(dir, 'page', 'index.html'), GOOD_PAGE.replace('<h1>The kiln</h1>', '<h1>The kiln</h1><h2>The idea behind every pot</h2><p>Before and after the firing.</p><button>Play</button>'));
  assert.deepEqual(pageErrors(dir), [], 'the words of a real site pass');
});

test('what a page is built with is read from its markup, not from what it says', () => {
  const t = detectTech('<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script><canvas></canvas><p>Built with Three.js</p><style>@media (prefers-reduced-motion: reduce){}</style>');
  assert.deepEqual(t.libraries, ['GSAP']);
  assert.equal(t.canvases, 1);
  assert.equal(t.reducedMotion, true);
});

test('studies are reused one by one while fresh and written to the current brief; older ones and --fresh are studied again', () => {
  const root = project({ kinds: ['business', 'awards', 'trade'] });
  const found = findStudies(root, 'x');
  assert.equal(found.kinds.business.from, '2026-01-01');
  assert.equal(found.kinds.craft, null);
  // What the first version of the studio left (study-shown.md, slop.json) is never reused.
  const legacy = path.join(root, '.project-health', 'studio', '2026-01-02');
  put(path.join(legacy, 'study-shown.md'), 'x');
  put(path.join(legacy, 'slop.json'), '{}');
  assert.equal(findStudies(root, 'x').kinds.templates, null, 'a study of an older version of the studio is not reused');
  // A study written to an older brief is studied again.
  const older = path.join(root, '.project-health', 'studio', '2026-01-03');
  put(path.join(older, 'study', 'voice.md'), 'x'.repeat(2000));
  put(path.join(older, 'study', 'business.md'), 'x'.repeat(2000));
  put(path.join(older, 'studio.json'), { id: '2026-01-03', version: 3, phase: 'done', study: { kinds: {} } });
  assert.equal(findStudies(root, 'x').kinds.voice, null, 'a session that did not record the brief version is not trusted');
  put(path.join(older, 'studio.json'), { id: '2026-01-03', version: 4, phase: 'done', study: { kinds: {} }, studyVersions: { voice: STUDY.voice.v, business: STUDY.business.v - 1 } });
  assert.equal(findStudies(root, 'x').kinds.voice.from, '2026-01-03');
  assert.equal(findStudies(root, 'x').kinds.business.from, '2026-01-01', 'the business study written to the older brief is passed over');
  const stale = new Date(Date.now() - 40 * 86400e3);
  fs.utimesSync(path.join(root, '.project-health', 'studio', '2026-01-01', 'study', 'trade.md'), stale, stale);
  assert.equal(findStudies(root, 'x').kinds.trade, null, 'a study older than it stays fresh is not reused');
  const r = run('init', { root, fresh: 'awards' });
  assert.deepEqual(r.toStudy.sort(), ['awards', 'craft', 'templates', 'trade'], 'awards are studied again on request');
  assert.equal(r.reused.business, '2026-01-01');
});

test('a session runs from the studies through core ideas and their debate to the three best scored, each grown into directions, picked by eye and built as its own concept', () => {
  const root = project();
  let r = run('init', { root });
  assert.equal(r.ok, true);
  assert.deepEqual(r.toStudy, []);
  assert.equal(r.url, 'https://example.com');
  const { dir } = r;
  assert.equal(run('init', { root }).ok, false, 'an unfinished session is not silently replaced');
  assert.equal(run('correct', { root, text: 'We fire twice a year now.' }).ok, true);
  assert.equal(run('next', { root }).to, 'frame');

  // The frame and the provocations, numbered by the script.
  assert.equal(run('status', { root }).turns[0].role, 'framer');
  put(path.join(dir, 'frame.json'), { ...FRAME, questions: FRAME.questions.slice(0, 3) });
  assert.ok(run('done', { root, role: 'framer' }).errors.some((e) => /six to ten/.test(e)));
  put(path.join(dir, 'frame.json'), FRAME);
  assert.equal(run('next', { root }).to, 'provoke');
  const frame = JSON.parse(fs.readFileSync(path.join(dir, 'frame.json'), 'utf8'));
  assert.equal(frame.questions[0].id, 'H1');
  assert.equal(frame.contradictions[1].id, 'T2');
  put(path.join(dir, 'provocations.json'), { provocations: ['The site has no pots.', 'The fire never goes out.', 'The visitor fires the kiln.', 'Every page is ash.', 'It takes three days to load.'].map((text) => ({ text, kind: 'escape' })) });
  assert.equal(run('framings', { root, pick: 'H9' }).ok, false);
  assert.equal(run('framings', { root, pick: 'T1' }).ok, true);
  assert.equal(run('next', { root }).to, 'ideas');
  const { dealt } = state(dir);
  assert.ok(dealt[SEATS[0]].framings.includes('T1'));

  // The seats' brief: core ideas, the worked examples, their framings and cards, every study; no pictures of other sites.
  const brief = run('brief', { root, role: 'material' }).markdown;
  for (const want of ['two core ideas', 'No fonts, no colours', 'examples.md', 'Your framings', 'Your cards', 'provocations.json', 'frame.json', 'craft.md', 'awards.md', 'corrections.md', 'Your starting place: The material']) assert.ok(brief.includes(want), want);
  assert.doesNotMatch(brief, /Pictures of honoured/);
  assert.equal(run('brief', { root, role: 'critic' }).ok, false, 'a member has no brief outside its phase');

  for (const seat of SEATS.slice(0, 5)) put(path.join(dir, 'ideas', `${seat}.json`), { ideas: [seatIdea(dealt[seat]), seatIdea(dealt[seat], { name: 'Ash remembers' })] });
  put(path.join(dir, 'ideas', 'idea.json'), { ideas: [idea()] });
  assert.ok(run('done', { root, role: 'idea' }).errors.some((e) => /answers/.test(e)));
  put(path.join(dir, 'ideas', 'idea.json'), { ideas: [seatIdea(dealt.idea), seatIdea(dealt.idea, { name: 'Ash remembers' })] });
  assert.equal(run('next', { root }).ok, false, 'next waits for the seat that has not finished');
  r = run('next', { root, force: true });
  assert.equal(r.to, 'bolder');
  const ids = JSON.parse(fs.readFileSync(path.join(dir, 'ideas.json'), 'utf8')).ideas.map((c) => c.id);
  assert.equal(ids.length, 10);
  assert.equal(ids[0], 'I1');

  put(path.join(dir, 'bolder.json'), { takes: ids.map((id) => ({ idea: id, text: 'Sharpened the belief and made the metaphor a thing you can see: the kiln mouth at night.', bigger: { belief: 'b', metaphor: 'm', see: 's' } })) });
  assert.equal(run('next', { root }).to, 'attack');

  // Round one: the critic presses I1 and I2; the visitor presses nothing. Only I1's and I2's seat replies.
  assert.match(run('brief', { root, role: 'critic' }).markdown, /Pictures of honoured/, 'the critic sees the field');
  put(path.join(dir, 'rounds', 'r1-critic.json'), { notes: ids.map((id) => note(id, ['I1', 'I2'].includes(id))) });
  put(path.join(dir, 'rounds', 'r1-visitor.json'), { notes: ids.slice(1).map((id) => note(id, false)) });
  assert.ok(run('done', { root, role: 'visitor' }).errors.some((e) => /I1/.test(e)), 'round one covers every idea');
  put(path.join(dir, 'rounds', 'r1-visitor.json'), { notes: ids.map((id) => note(id, false)) });
  r = run('next', { root });
  assert.equal(r.to, 'reply');
  const owner = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(dir, 'ideas-by-seat.json'), 'utf8')).seats.map((x) => [x.id, x.seat]));
  assert.deepEqual(run('status', { root }).turns.map((t) => t.role), [owner.I1], 'only the seat whose ideas were pressed replies');
  assert.match(run('brief', { root, role: owner.I1 }).markdown, /Your ideas that were pressed:\*\* I1, I2/);
  put(path.join(dir, 'rounds', `r1-reply-${owner.I1}.json`), { replies: [{ idea: 'I1', stance: 'narrow', says: 'The belief claimed every pot; it now says what the fire does, which is true.', change: { belief: 'The fire, not the potter, finishes every pot, over three days and nights.' } }, { idea: 'I2', stance: 'concede', says: 'The critic is right: the glassworks already says it.' }] });
  r = run('next', { root });
  assert.equal(r.to, 'attack');
  assert.equal(r.round, 2);
  assert.deepEqual(state(dir).open, ['I1'], 'only what is still contested goes on');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'ideas.json'), 'utf8')).ideas[0].narrowed, true);

  // Round two: nobody presses; the debate ends, and the judge chooses among the ideas not conceded.
  put(path.join(dir, 'rounds', 'r2-critic.json'), { notes: [{ idea: 'I1', says: 'The narrowing answers it: this holds.', flags: [], presses: false }] });
  put(path.join(dir, 'rounds', 'r2-visitor.json'), { notes: [{ idea: 'I1', says: 'A returning buyer would believe it.', flags: [], presses: false }] });
  assert.equal(run('next', { root }).to, 'choose');
  const standing = ids.filter((id) => id !== 'I2');
  assert.deepEqual(state(dir).standing, standing, 'the conceded idea cannot be chosen');
  assert.equal(state(dir).chooser, 'judge', 'the judge chooses by default');
  assert.match(run('brief', { root, role: 'judge' }).markdown, /Choose the 3 best scored/);

  // The judge chooses the three best scored ideas still standing.
  put(path.join(dir, 'idea.json'), choice(ids, ['I1']));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /the 3 best scored/.test(e)), 'three ideas go on, not one');
  put(path.join(dir, 'idea.json'), choice(ids, ['I1', 'I2', 'I3']));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /the 3 best scored/.test(e)), 'a conceded idea is not built');
  put(path.join(dir, 'idea.json'), choice(ids, ['I1', 'I3', 'I4'], { scores: ids.map((id) => iscore(id, id === 'I5' ? 9 : ['I1', 'I3', 'I4'].includes(id) ? 7 : 4)) }));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /below I5/.test(e)), 'a better scored idea cannot be left out');
  put(path.join(dir, 'idea.json'), choice(ids, ['I1', 'I3', 'I4'], { why: 'They are the only ideas the critic could not break in the last round.' }));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /could not break/.test(e)), 'surviving the debate is not a reason to choose');
  put(path.join(dir, 'idea.json'), choice(ids, ['I1', 'I3', 'I4'], { ideas: [worked('I1')] }));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /I3 written out/.test(e)), 'every idea chosen is written out');
  put(path.join(dir, 'idea.json'), choice(ids, ['I1', 'I3', 'I4']));
  r = run('next', { root });
  assert.equal(r.to, 'grow');
  assert.deepEqual(state(dir).selected, ['I1', 'I3', 'I4'], 'the judge\'s choice is built');
  assert.match(r.next, /Building 3 core ideas: I1 "Fire decides"/);
  assert.match(run('show', { root, what: 'ideas' }).markdown, /Being built:\*\* I1, I3, I4/);
  const directions = state(dir).directions;
  assert.deepEqual(Object.values(directions).map((d) => d.seat), SEATS, 'every seat grows an idea');
  assert.deepEqual(Object.values(directions).map((d) => d.idea), ['I1', 'I3', 'I4', 'I1', 'I3', 'I4'], 'each idea is grown by two seats');

  // Every seat grows its idea into a direction and builds its sketch.
  const turns = run('status', { root }).turns;
  assert.equal(turns.length, SEATS.length);
  assert.ok(turns.every((t) => t.model === 'strongest'), 'a direction and its sketch are built by the strongest model');
  const growBrief = run('brief', { root, role: 'material' }).markdown;
  for (const want of ['grow a core idea', 'Your direction: D2. The idea you grow: I3', 'Grow it from your starting place: The material', '--sketch D2', 'examples.md']) assert.ok(growBrief.includes(want), want);
  assert.doesNotMatch(growBrief, /Pictures of honoured/, 'a seat stays blind to other sites while it grows');
  for (const id of Object.keys(directions)) { put(path.join(dir, 'directions', `${id}.json`), direction()); put(path.join(dir, 'sketches', id, 'index.html'), SKETCH); }
  put(path.join(dir, 'directions', 'D1.json'), direction({ colour: [{ name: 'Ash', value: '#1a1714' }, { name: 'Flame', value: '#ff7a1a' }] }));
  assert.ok(run('done', { root, role: 'idea' }).errors.some((e) => /means/.test(e)), 'every colour says what it carries');
  put(path.join(dir, 'directions', 'D1.json'), direction());
  put(path.join(dir, 'sketches', 'D1', 'index.html'), SKETCH.replace('<h1>The kiln</h1>', '<h1>The kiln</h1><p>What a visitor should feel: warmth.</p>'));
  assert.ok(run('done', { root, role: 'idea' }).errors.some((e) => /talks about the design/.test(e)), 'a sketch is the site, not a pitch about it');
  put(path.join(dir, 'sketches', 'D1', 'index.html'), SKETCH);
  assert.equal(run('asset', { root, from: 'img/kiln.jpg', sketch: 'D1' }).src, 'assets/kiln.jpg');
  assert.ok(fs.existsSync(path.join(dir, 'sketches', 'D1', 'assets', 'kiln.jpg')));
  r = run('next', { root });
  assert.equal(r.to, 'view');
  assert.ok(r.warnings.some((w) => /could not be filmed/.test(w)), 'without a browser the session says the sketches were not seen');
  const sketched = Object.keys(directions);
  assert.deepEqual(state(dir).sketched, sketched);

  // The critic and the visitor's voice score every sketch.
  assert.match(run('brief', { root, role: 'critic' }).markdown, /score the sketches/);
  put(path.join(dir, 'view-critic.json'), { scores: sketched.slice(1).map((id) => seen(id, 6)) });
  assert.ok(run('done', { root, role: 'critic' }).errors.some((e) => /D1/.test(e)), 'every sketch is scored');
  put(path.join(dir, 'view-critic.json'), { scores: sketched.map((id) => seen(id, id === 'D3' ? 8 : 6)) });
  put(path.join(dir, 'view-visitor.json'), { scores: sketched.map((id) => ({ ...seen(id, 6), design: 11 })) });
  assert.ok(run('done', { root, role: 'visitor' }).errors.some((e) => /1 to 10/.test(e)));
  put(path.join(dir, 'view-visitor.json'), { scores: sketched.map((id) => seen(id, 6)) });
  assert.equal(run('next', { root }).to, 'pick');

  // The judge picks the best scored direction of each idea, for a reason other than what the debate could not break.
  const byIdea = { I1: ['D1', 'D4'], I3: ['D2', 'D5'], I4: ['D3', 'D6'] };
  put(path.join(dir, 'pick.json'), pick({ I1: ['D1', 'D4'], I3: ['D2', 'D5'] }));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /nothing on I4/.test(e)), 'one pick for each idea being built');
  const wrong = pick(byIdea);
  wrong.picks[0].chosen = 'D4';
  put(path.join(dir, 'pick.json'), wrong);
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /below D1/.test(e)), 'the best scored sketch of the idea is picked');
  const crossed = pick(byIdea);
  crossed.picks[0].chosen = 'D2';
  put(path.join(dir, 'pick.json'), crossed);
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /one of the directions of I1/.test(e)), 'an idea is built in one of its own directions');
  const debated = pick(byIdea);
  debated.picks[1].why = 'It is the only direction that the critic could not break in the last round.';
  put(path.join(dir, 'pick.json'), debated);
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /could not break/.test(e)), 'surviving the debate is not a reason to build');
  const noMeaning = pick(byIdea);
  noMeaning.picks[2].concept.palette = [{ name: 'Ash', value: '#1a1714' }, { name: 'Flame', value: '#ff7a1a' }];
  put(path.join(dir, 'pick.json'), noMeaning);
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /I4\.concept\.palette/.test(e)), 'the worked-out palette says what it carries');
  put(path.join(dir, 'pick.json'), pick(byIdea));
  assert.equal(run('next', { root }).to, 'build');

  // One builder per concept, each in its own folder.
  assert.deepEqual(run('status', { root }).turns.map((t) => t.role), ['builder:I1', 'builder:I3', 'builder:I4']);
  const buildBrief = run('brief', { root, role: 'builder:I3' }).markdown;
  for (const want of ['Your concept: the one built on I3', 'The sketch that won', 'D2', 'what of the core idea does this carry', path.join('concepts', 'I3', 'page'), '--concept I3']) assert.ok(buildBrief.includes(want), want);
  assert.equal(run('asset', { root, from: 'img/kiln.jpg', concept: 'I1' }).src, 'assets/kiln.jpg');
  assert.ok(fs.existsSync(path.join(dir, 'concepts', 'I1', 'page', 'assets', 'kiln.jpg')));
  assert.equal(run('asset', { root, from: '../outside.txt', concept: 'I1' }).ok, false, 'nothing outside the project is copied in');
  assert.equal(run('asset', { root, from: 'img/kiln.jpg' }).ok, false, 'a copy says which page it is for');
  for (const k of ['I1', 'I3', 'I4']) put(path.join(dir, 'concepts', k, 'page', 'index.html'), GOOD_PAGE.replace('<h1>The kiln</h1>', '<nav><a href="pot.html">A pot</a></nav><h1>The kiln</h1>'));
  for (const k of ['I1', 'I3', 'I4']) put(path.join(dir, 'concepts', k, 'page', 'assets', 'kiln.jpg'), 'jpg');
  put(path.join(dir, 'concepts', 'I1', 'page', 'pot.html'), '<!doctype html><meta name="viewport" content="width=device-width"><style>@media (prefers-reduced-motion: reduce){*{animation:none}}</style><h1>A pot</h1><p>The palette: ash and flame.</p>');
  assert.ok(run('done', { root, role: 'builder:I1' }).errors.some((e) => /pot\.html talks about the design/.test(e)), 'every page is checked, inner pages too');
  for (const k of ['I1', 'I3', 'I4']) put(path.join(dir, 'concepts', k, 'page', 'pot.html'), '<!doctype html><meta name="viewport" content="width=device-width"><style>@media (prefers-reduced-motion: reduce){*{animation:none}}</style><h1>A pot</h1><p>Fired for three days.</p>');
  assert.ok(run('done', { root, role: 'builder:I3' }).errors.some((e) => /system\.json/.test(e)), 'the still page\'s design system is written down');
  for (const k of ['I1', 'I3', 'I4']) put(path.join(dir, 'concepts', k, 'system.json'), SYSTEM);
  assert.ok(run('done', { root, role: 'builder:I3' }).ok);
  r = run('next', { root });
  assert.equal(r.to, 'done', 'without a browser nobody looks, and the session says so');
  assert.ok(r.warnings.some((w) => /I3 could not be filmed, so nobody looked/.test(w)));

  // Each concept has its own note, written like a design concept: the core idea, its metaphor, the execution, the direction.
  const handoff = fs.readFileSync(path.join(dir, 'concepts', 'I1', 'concept.md'), 'utf8');
  for (const want of ['# Fire decides', '## Core concept', 'Chance: the flame marks each pot its own way', '## Visual metaphor', '## Visual execution', '**Colour: Flame** (`#ff7a1a`): the fire that decides every pot', '## Overall impression', '## Design direction', '**The kiln at night**', '| M1 | scroll | the glow breathes | the fire being stoked: patience |', 'Photographs of the firing', 'working prototype', '| The judge, on the sketch | 8 |']) assert.ok(handoff.includes(want), want);
  assert.match(fs.readFileSync(path.join(dir, 'concepts', 'I4', 'concept.md'), 'utf8'), /# Idea I4/);
  assert.ok(!fs.existsSync(path.join(dir, 'record.html')), 'the record is not written unasked');

  r = run('close', { root });
  assert.equal(r.concepts.length, 3, 'three concepts are built');
  assert.equal(r.concepts[0].idea.name, 'Fire decides');
  assert.equal(r.concepts[0].idea.pillars.length, 3);
  assert.equal(r.concepts[0].concept.name, 'The kiln at night');
  assert.equal(r.concepts[0].pickScore.total, 8);
  assert.ok(r.concepts.every((c) => c.page && c.handoff), 'each concept has its page and its note');
  assert.equal(r.chosenBy, 'the judge');
  assert.equal(r.rounds, 2);
  assert.equal(r.rulings.survived, 3);
  assert.equal(r.directions, SEATS.length);
  assert.equal(r.sketches, sketched.length);
  assert.match(r.whatItIs, /prototype/);
  assert.deepEqual(r.leftOut, ['provocateur']);
  assert.equal(r.studied.craft, 'reused from 2026-01-01');

  r = run('render', { root });
  const html = fs.readFileSync(r.html, 'utf8');
  for (const want of ['How might we make the site feel like standing at the kiln?', 'The site has no pots.', 'r1-critic', 'concede', 'The material', 'Ruled on what was said', 'The core idea I1: Fire decides', 'Built in the direction D1', 'The directions the ideas grew into', 'grows I3', 'seen by the critic', 'The judge\'s score']) assert.ok(html.includes(want), want);
});

test('the person may choose which ideas are built instead of the judge, from the judge\'s scores', () => {
  const root = project();
  assert.equal(run('init', { root, choose: 'nobody' }).ok, false);
  const { dir } = run('init', { root, choose: 'person' });
  assert.equal(state(dir).chooser, 'person');
  const ids = ['I1', 'I2', 'I3', 'I4', 'I5'];
  put(path.join(dir, 'ideas.json'), { ideas: ids.map((id) => ({ id })) });
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'choose', standing: ids });
  assert.match(run('brief', { root, role: 'judge' }).markdown, /The person chooses/);
  put(path.join(dir, 'idea.json'), choice(ids, ['I1', 'I2', 'I3']));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /I4 written out/.test(e)), 'every idea still standing is written out, since the person may pick any');
  put(path.join(dir, 'idea.json'), choice(ids, ['I1', 'I2', 'I3'], { ideas: ids.map((id) => worked(id)) }));
  assert.deepEqual(run('done', { root, role: 'judge' }).errors ?? [], []);
  assert.match(run('status', { root }).next, /The person chooses which ideas to build/);
  assert.equal(run('next', { root }).ok, false, 'nothing goes on until the person has chosen');
  assert.match(run('show', { root, what: 'ideas' }).markdown, /The judge's choice:\*\* I1, I2, I3 \(the person may pick other ideas/);
  assert.equal(run('select', { root, ideas: 'I1,I2,I3,I4' }).ok, false, 'one to three');
  assert.equal(run('select', { root, ideas: 'I9' }).ok, false, 'only ideas still standing');
  assert.deepEqual(run('select', { root, ideas: 'I5,I2' }).selected, ['I5', 'I2']);
  const r = run('next', { root });
  assert.equal(r.to, 'grow');
  assert.deepEqual(Object.values(state(dir).directions).map((d) => d.idea), ['I5', 'I2', 'I5', 'I2', 'I5', 'I2'], 'two ideas: each grown by three seats');
  const again = project();
  const second = run('init', { root: again, choose: 'person' }).dir;
  put(path.join(second, 'ideas.json'), { ideas: ids.map((id) => ({ id })) });
  put(path.join(second, 'studio.json'), { ...state(second), phase: 'choose', standing: ids });
  put(path.join(second, 'idea.json'), choice(ids, ['I1', 'I2', 'I3'], { ideas: ids.map((id) => worked(id)) }));
  assert.deepEqual(run('select', { root: again, judge: true }).selected, ['I1', 'I2', 'I3'], 'the person may go with the judge\'s choice');
});

test('with a goal, every member reads it first, and the judge and the stranger rule on it', () => {
  const root = project();
  const { dir } = run('init', { root, goal: 'A site that could win Site of the Day.' });
  put(path.join(dir, 'frame.json'), FRAME);
  run('next', { root });
  assert.match(run('brief', { root, role: 'framer' }).markdown, /## The person's goal\s+> A site that could win Site of the Day\./);
  const why = 'The fire lands; the art for the kiln must be commissioned.';

  // Choosing the ideas: each is scored on the goal, and the judge rules on it for each idea written out.
  put(path.join(dir, 'ideas.json'), { ideas: [{ id: 'I1' }, { id: 'I2' }] });
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'choose', standing: ['I1', 'I2'] });
  const chosen = (goal, scores = [iscore('I1', 8, { goal: 7 }), iscore('I2', 6, { goal: 6 })]) => choice(['I1', 'I2'], ['I1', 'I2'], { scores, ideas: ['I1', 'I2'].map((id) => worked(id, goal ? { goal } : {})) });
  put(path.join(dir, 'idea.json'), chosen(null));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /I1\.goal/.test(e)), 'the judge rules on the goal for each idea');
  put(path.join(dir, 'idea.json'), chosen({ meets: 'partly', why }, [iscore('I1', 8), iscore('I2', 6)]));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /goal: a score/.test(e)), 'each idea is scored on the goal');
  put(path.join(dir, 'idea.json'), chosen({ meets: 'partly', why }));
  assert.deepEqual(run('done', { root, role: 'judge' }).errors ?? [], []);

  // Picking the directions: the same, for each idea.
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'pick', selected: ['I1', 'I2'], directions: { D1: { seat: 'idea', idea: 'I1' }, D2: { seat: 'material', idea: 'I2' } }, sketched: ['D1', 'D2'] });
  const withGoal = (goal, scores = [score('D1', 8, { goal: 7 }), score('D2', 6, { goal: 6 })]) => { const p = pick({ I1: ['D1'], I2: ['D2'] }, { scores }); if (goal) for (const x of p.picks) x.goal = goal; return p; };
  put(path.join(dir, 'pick.json'), withGoal(null));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /picks\.I1\.goal/.test(e)), 'the judge rules on the goal');
  put(path.join(dir, 'pick.json'), withGoal({ meets: 'partly', why }, [score('D1', 8), score('D2', 6)]));
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /goal: a score/.test(e)), 'each sketch is scored on the goal');
  put(path.join(dir, 'pick.json'), withGoal({ meets: 'partly', why }));
  assert.deepEqual(run('done', { root, role: 'judge' }).errors ?? [], []);
  assert.equal(total(score('D1', 8, { goal: 4 }), true), 7);
  assert.equal(total(score('D1', 8), false), 8);
  assert.equal(ideaTotal(iscore('I1', 8), false), 8);
});


const LOOK = { saw: { business: 'A pottery, perhaps a glassworks', idea: 'That the fire, not the potter, finishes every pot.', feeling: 'warm and patient', motion: 'The glow breathes between the frames; the pots rise one by one as the page scrolls.' }, scores: { design: 7, finish: 7, fit: 7, usability: 6, creativity: 7, content: 7 } };
const FILM_BROKEN = { views: { phone: { issues: [{ kind: 'overflow', what: 'The page is 610 px wide in a 390 px window, so it scrolls sideways.' }, { kind: 'clipped', what: 'a line cut off' }], errors: [] }, desktop: { issues: [], errors: [{ kind: 'exception', what: 'TypeError: x is undefined' }, { kind: 'load', what: 'a font failed' }] } } };

test('each concept goes back to its builder when its stranger asks or its film finds it broken, up to three times, on its own', () => {
  const root = project();
  const { dir } = run('init', { root });
  put(path.join(dir, 'idea.json'), choice(['I1', 'I2'], ['I1', 'I2']));
  put(path.join(dir, 'pick.json'), pick({ I1: ['D1'], I2: ['D2'] }));
  const c1 = path.join(dir, 'concepts', 'I1');
  const c2 = path.join(dir, 'concepts', 'I2');
  for (const c of [c1, c2]) { put(path.join(c, 'page', 'index.html'), SKETCH); put(path.join(c, 'system.json'), SYSTEM); }
  put(path.join(c1, 'film', 'film.json'), FILM_BROKEN);
  put(path.join(c2, 'film', 'film.json'), { views: {} });
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'look', selected: ['I1', 'I2'], builds: { I1: { state: 'look', revisions: 0 }, I2: { state: 'look', revisions: 0 } } });
  assert.deepEqual(run('status', { root }).turns.map((t) => t.role), ['eye:I1', 'finish:I1', 'eye:I2', 'finish:I2'], 'a stranger and a finish reviewer per concept');

  // The eye's look must come after the latest film of its concept.
  put(path.join(c1, 'look.json'), { ...LOOK, verdict: 'ready' });
  const before = new Date(Date.now() - 120000);
  fs.utimesSync(path.join(c1, 'look.json'), before, before);
  assert.ok(run('done', { root, role: 'eye:I1' }).errors.some((e) => /older than the latest film/.test(e)));
  put(path.join(c1, 'look.json'), { ...LOOK, verdict: 'ready', scores: { design: 7 } });
  assert.ok(run('done', { root, role: 'eye:I1' }).errors.some((e) => /usability: a score/.test(e)), 'the stranger scores the page');
  put(path.join(c1, 'look.json'), { ...LOOK, saw: { ...LOOK.saw, idea: '' }, verdict: 'ready' });
  assert.ok(run('done', { root, role: 'eye:I1' }).errors.some((e) => /saw\.idea/.test(e)), 'the stranger says what idea the site seems built on');
  put(path.join(c1, 'look.json'), { ...LOOK, verdict: 'ready' });
  put(path.join(c2, 'look.json'), { ...LOOK, verdict: 'ready' });
  assert.match(run('brief', { root, role: 'eye:I2' }).markdown, /the one built on I2/);

  // I1 is ready by its stranger but broken by its film: it goes back; I2 is done.
  assert.deepEqual(blockingOf(FILM_BROKEN), ['phone: The page is 610 px wide in a 390 px window, so it scrolls sideways.', 'desktop: a script error: TypeError: x is undefined']);
  assert.equal(run('next', { root }).ok, false, 'next waits for the finish reviewers');
  assert.equal(run('next', { root, force: true }).to, 'revise');
  assert.deepEqual(Object.fromEntries(Object.entries(state(dir).builds).map(([k, v]) => [k, [v.state, v.revisions]])), { I1: ['revise', 1], I2: ['done', 0] });
  assert.equal(state(dir).builds.I2.ready, false, 'a finish that was not checked is not ready');
  assert.ok(fs.existsSync(path.join(c1, 'looks', 'look-0.json')), 'every look is kept');
  assert.deepEqual(run('status', { root }).turns.map((t) => t.role), ['builder:I1'], 'only the concept sent back is revised');
  const b = run('brief', { root, role: 'builder:I1' }).markdown;
  assert.match(b, /Revision 1 of at most 3/);
  assert.match(b, /610 px wide/);
  const earlier = new Date(Date.now() - 60000);
  fs.utimesSync(path.join(c1, 'page', 'index.html'), earlier, earlier);
  assert.ok(run('done', { root, role: 'builder:I1' }).errors.some((e) => /revised/.test(e)));

  // After the third revision the session ends, and the concept's note says what is still broken.
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'look', builds: { I1: { state: 'look', revisions: MAX_REVISIONS }, I2: { state: 'done', revisions: 0 } } });
  put(path.join(c1, 'look.json'), { ...LOOK, verdict: 'revise', fixes: ['Show a pot sooner.'] });
  const r = run('next', { root, force: true });
  assert.equal(r.to, 'done');
  assert.ok(r.warnings.some((w) => /I1: after 3 revisions the film still finds 2/.test(w)));
  assert.match(fs.readFileSync(path.join(c1, 'concept.md'), 'utf8'), /Still broken on the page[\s\S]*610 px wide/);
  assert.doesNotMatch(fs.readFileSync(path.join(c2, 'concept.md'), 'utf8'), /Still broken/);
  const c = run('close', { root });
  const one = c.concepts.find((x) => x.idea.id === 'I1');
  assert.equal(one.revisions, MAX_REVISIONS);
  assert.equal(one.stillBroken.length, 2);
  assert.equal(one.look.scores.total, 6.85);
  assert.equal(one.ready, false, 'with no finish check, nothing is called ready');
  assert.equal(one.finish.checked, false);
});


test('the film reads the ground behind each line of text: a line that crosses onto a ground like itself is found', () => {
  // A 20 by 10 picture: dark on the left half, pale on the right.
  const w = 20, h = 10;
  const rows = [];
  for (let y = 0; y < h; y++) { const row = [0]; for (let x = 0; x < w; x++) row.push(...(x < 10 ? [10, 14, 34] : [233, 237, 246])); rows.push(Buffer.from(row)); }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); return Buffer.concat([len, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
  const ground = decodePng(png);
  assert.deepEqual(ground.at(2, 2), [10, 14, 34]);
  assert.deepEqual(ground.at(15, 2), [233, 237, 246]);
  assert.ok(contrast([255, 255, 255], [0, 0, 0]) > 20);
  const white = (x, wd) => ({ words: 'Three days of fire', name: 'b', size: 28, color: [255, 255, 255], rects: [{ x, y: 0, w: wd, h: 10 }] });
  assert.deepEqual(unreadable([white(0, 10)], ground), [], 'white on the dark half reads');
  assert.equal(unreadable([white(0, 20)], ground)[0].kind, 'unreadable', 'white running onto the pale half does not');
});

test('the debate stops after the third round even when something is still pressed', () => {
  const root = project();
  const { dir } = run('init', { root });
  put(path.join(dir, 'ideas.json'), { ideas: [{ id: 'I1' }, { id: 'I2' }] });
  put(path.join(dir, 'ideas-by-seat.json'), { seats: [{ id: 'I1', seat: 'idea' }, { id: 'I2', seat: 'idea' }] });
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'reply', round: 3, open: ['I1', 'I2'], pressed: ['I1', 'I2'] });
  put(path.join(dir, 'rounds', 'r3-reply-idea.json'), { replies: [{ idea: 'I1', stance: 'defend', says: 'The fire is the business: no rival fires for three days.' }, { idea: 'I2', stance: 'concede', says: 'The critic is right: the trade already says it.' }] });
  const r = run('next', { root });
  assert.equal(r.to, 'choose', 'what still stands after the last round goes to the judge');
  assert.ok(state(dir).closed.some((c) => c.id === 'I1' && /last round/.test(c.why)));
  assert.deepEqual(state(dir).standing, ['I1']);
});

test('only what can be made well: every visual names its source, and a picture of the business must be a file that exists', () => {
  const root = project();
  assert.deepEqual(visualErrors(VISUALS, 'x', root), []);
  assert.ok(visualErrors(undefined, 'x').some((e) => /one to twelve/.test(e)));
  assert.ok(visualErrors([{ what: 'a drawn hand shaping a pot', source: 'illustration' }], 'x').some((e) => /does not draw people, hands/.test(e)));
  assert.ok(visualErrors([{ what: 'the pots on their shelf', source: 'own' }], 'x', root).some((e) => /from: the path/.test(e)));
  assert.ok(visualErrors([{ what: 'the pots on their shelf', source: 'own', from: 'img/none.jpg' }], 'x', root).some((e) => /not a file under the project/.test(e)));
  assert.ok(visualErrors([{ what: 'the pots on their shelf', source: 'own', from: '../kiln.jpg' }], 'x', root).some((e) => /not a file under the project/.test(e)));
  assert.ok(directionErrors(direction({ visuals: [] })).some((e) => /visuals/.test(e)));
  assert.ok(conceptErrors({ ...concept(), plain: '' }).some((e) => /plain/.test(e)), 'a concept says what its first screen says the business does');
});

test('a sketch that looks amateur is not picked over one of the same idea that does not, and fit counts', () => {
  assert.ok(total(score('D1', 8, { finish: 3, fit: 4 }), false) < total(score('D2', 7), false), 'creativity does not carry an unfinished, unfit page');
  assert.ok(ideaTotal(iscore('I1', 8, { fit: 3 }), false) < ideaTotal(iscore('I2', 7), false), 'an idea its buyers would not trust falls behind');
  const root = project();
  const { dir } = run('init', { root });
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'pick', selected: ['I1'], directions: { D1: { seat: 'idea', idea: 'I1' }, D2: { seat: 'material', idea: 'I1' } }, sketched: ['D1', 'D2'] });
  const p = pick({ I1: ['D1', 'D2'] }, { scores: [score('D1', 9, { finish: 4 }), score('D2', 6)] });
  put(path.join(dir, 'pick.json'), p);
  assert.ok(run('done', { root, role: 'judge' }).errors.some((e) => /looks amateur/.test(e)), 'the crude sketch is refused however well it scores otherwise');
  p.picks[0].chosen = 'D2';
  put(path.join(dir, 'pick.json'), p);
  assert.deepEqual(run('done', { root, role: 'judge' }).errors ?? [], []);
});

test('the builder settles a design system for the still page, with no type under 12 px', () => {
  assert.deepEqual(systemErrors(SYSTEM), []);
  assert.ok(systemErrors(null).some((e) => /has not been written/.test(e)));
  assert.ok(systemErrors({ ...SYSTEM, type: [...SYSTEM.type, { role: 'tag', size: 10, phoneSize: 10, lineHeight: 1.2 }] }).some((e) => /under 12 px/.test(e)));
  assert.ok(BLOCKING.includes('tiny'), 'text too small to read sends the page back');
});

test('the finish gate is worked out by the script: amateur faults, standing beside honoured sites, trust and a plain first screen', () => {
  const key = { '01': { ours: true, from: 'desktop-t4.jpg' }, '02': { ours: false }, '03': { ours: false }, '04': { ours: false }, '05': { ours: true, from: 'desktop-s2.jpg' } };
  const good = finishOf(['01', '02', '03', '04', '05'], { '01': 7, '02': 8, '03': 8, '04': 7, '05': 7 });
  assert.deepEqual(finishGate(good, key).reasons, []);
  assert.equal(finishGate(good, key).references, 8);
  // The honoured pictures are first screens: ours is held to them within a point, our deeper screens within two.
  assert.equal(finishGate(finishOf(Object.keys(key), { '01': 7, '02': 8, '03': 8, '04': 8, '05': 6 }), key).pass, true, 'a plainer screen further down is not held to an honoured opening');
  assert.ok(finishGate(finishOf(Object.keys(key), { '01': 8, '02': 8, '03': 8, '04': 8, '05': 5 }), key).reasons.some((r) => /further down scored 5/.test(r)));
  // A tidy page nobody would remember fails as surely as a crude one.
  const tidy = finishOf(Object.keys(key), { '01': 8, '02': 8, '03': 8, '04': 8, '05': 8 }, { '01': 4, '02': 8, '03': 9, '04': 7, '05': 4 });
  assert.ok(finishGate(tidy, key).reasons.some((r) => /first screen scored 4 for how memorable/.test(r)), 'a forgettable first screen fails');
  assert.ok(finishGate({ ...good, faults: [{ kind: 'template', where: 'desktop-t4.jpg', what: 'A headline and two buttons on a plain ground.' }] }, key).reasons.some((r) => /template/.test(r)), 'a stock template look fails like clutter');
  assert.equal(finishGate({ ...good, lineup: good.lineup.map(({ memorable, ...x }) => x) }, key).pass, true, 'a review written before memorable was scored is judged on finish alone');
  assert.ok(finishGate({ ...good, faults: [{ kind: 'crude-drawing', where: 'desktop-s2.jpg', what: 'The hand is a flat mitten shape.' }] }, key).reasons.some((r) => /crude-drawing/.test(r)), 'one crude drawing fails the page whatever its scores');
  assert.equal(finishGate({ ...good, faults: [{ kind: 'spacing', where: 'desktop-s2.jpg', what: 'Uneven gaps between the rows.' }] }, key).pass, true, 'a lesser fault does not fail it alone');
  assert.ok(finishGate(finishOf(Object.keys(key), { '01': 5, '02': 8, '03': 8, '04': 8, '05': 6 }), key).reasons.some((r) => /under the honoured sites/.test(r)));
  assert.ok(finishGate({ ...good, audience: { ...good.audience, trust: 5 } }, key).reasons.some((r) => /trust 5/.test(r)));
  assert.ok(finishGate({ ...good, audience: { ...good.audience, plain: false } }, key).reasons.some((r) => /plainly/.test(r)));
  assert.equal(finishGate({ ...good, lineup: good.lineup.map((x) => (['01', '05'].includes(x.picture) ? { picture: x.picture, unusable: true } : x)) }, key).pass, false, 'a page whose own screens were not scored does not pass');
});

test('the line-up hides our screens among honoured ones, and the finish reviewer is told nothing of the concept', () => {
  const root = project();
  const { dir } = run('init', { root, goal: 'A site that could win Site of the Day.' });
  const old = path.join(root, '.project-health', 'studio', '2026-01-01', 'study');
  const names = ['alpha-example-desktop.png', 'beta-example-desktop.png', 'gamma-example-desktop.png'];
  fs.appendFileSync(path.join(old, 'awards.md'), `\nPictures: \`${names.join('\`, \`')}\`\n`);
  const shot = 'x'.repeat(60_000);
  for (const n of [...names, 'rival-example-desktop.png']) put(path.join(old, 'looks', n), shot);
  // Named by the study too, but one is a flat loading screen and one a reviewer already found unusable.
  fs.appendFileSync(path.join(old, 'awards.md'), '\n`blank-example-desktop.png`, `error-example-desktop.png`\n');
  put(path.join(old, 'looks', 'blank-example-desktop.png'), 'png');
  put(path.join(old, 'looks', 'error-example-desktop.png'), shot);
  put(path.join(old, 'looks', 'unusable.json'), ['error-example-desktop.png']);
  const c1 = path.join(dir, 'concepts', 'I1');
  for (const f of ['desktop-t1.jpg', 'desktop-t4.jpg', 'desktop-s1.jpg', 'desktop-s2.jpg', 'desktop-s3.jpg', 'desktop-s10.jpg', 'phone-t1.jpg']) put(path.join(c1, 'film', f), 'jpg');
  assert.deepEqual(Object.values(makeLineup(dir, state(dir), 'I1', root)).filter((v) => v.ours).map((v) => v.from).sort(), ['desktop-s2.jpg', 'desktop-s3.jpg', 'desktop-t4.jpg'], 'the settled first screen and two further down');
  // A frame caught at the seam between two sections is not one of them.
  const fills = { 'desktop-s1.jpg': 1, 'desktop-s2.jpg': 0.6, 'desktop-s3.jpg': 1, 'desktop-s10.jpg': 0.9 };
  put(path.join(c1, 'film', 'film.json'), { views: { desktop: { frames: Object.entries(fills).map(([file, fill]) => ({ file, kind: 'settled', fill })) } } });
  const key = makeLineup(dir, state(dir), 'I1', root);
  assert.deepEqual(Object.values(key).filter((v) => v.ours).map((v) => v.from).sort(), ['desktop-s10.jpg', 'desktop-s3.jpg', 'desktop-t4.jpg'], 'only frames where one section fills the window');
  assert.deepEqual(Object.values(key).filter((v) => !v.ours).map((v) => v.from).sort(), names, 'only the sites the awards study names, without blank or unusable screens');
  const alpha = Object.keys(key).find((n) => key[n].from === names[0]);
  rememberUnusable({ lineup: [{ picture: alpha, unusable: true }] }, key);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(old, 'looks', 'unusable.json'), 'utf8')), [names[0], 'error-example-desktop.png'], 'a screen the reviewer found unusable is not shown again');
  assert.equal(fs.readdirSync(path.join(c1, 'lineup')).length, 6);
  assert.ok(fs.readdirSync(path.join(c1, 'lineup')).every((f) => /^\d\d\.(png|jpg)$/.test(f)), 'numbers only, no names');

  put(path.join(dir, 'idea.json'), choice(['I1'], ['I1']));
  put(path.join(dir, 'pick.json'), pick({ I1: ['D1'] }));
  put(path.join(c1, 'page', 'index.html'), SKETCH);
  put(path.join(c1, 'film', 'film.json'), { views: {} });
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'look', selected: ['I1'], builds: { I1: { state: 'look', revisions: 0 } }, lineups: { I1: key } });
  const turns = run('status', { root }).turns;
  assert.deepEqual(turns.map((t) => t.role), ['eye:I1', 'finish:I1']);
  assert.equal(turns[1].model, 'strongest');
  assert.doesNotMatch(turns[1].task, /I1(?!\b)|built on/, 'its task does not say which idea the page rests on');
  const brief = run('brief', { root, role: 'finish:I1' }).markdown;
  for (const want of ['finish reviewer', 'line-up', path.join('concepts', 'I1', 'film'), 'finish.json']) assert.ok(brief.includes(want), want);
  for (const hidden of ['Fire decides', 'idea.json', 'pick.json', 'awards.md', 'business.md', 'Site of the Day']) assert.ok(!brief.includes(hidden), hidden);

  // A crude drawing sends the page back to its builder with the reason; after the last revision it is not ready.
  put(path.join(c1, 'look.json'), { ...LOOK, scores: { ...LOOK.scores, goal: 7 }, goal: { meets: 'partly', why: 'The fire lands, the rest is thin.' }, verdict: 'ready' });
  put(path.join(c1, 'finish.json'), { ...finishOf(Object.keys(key), {}), faults: [{ kind: 'crude-drawing', where: 'desktop-s2.jpg', what: 'The pot is a flat toy shape.' }] });
  assert.ok(run('done', { root, role: 'finish:I1' }).ok);
  assert.equal(run('next', { root }).to, 'revise', 'the stranger said ready, the finish check did not');
  const again = run('brief', { root, role: 'builder:I1' }).markdown;
  assert.match(again, /did not pass the finish check/);
  assert.match(again, /flat toy shape/);
  assert.match(again, /picture \d\d is your desktop-t4\.jpg/);
  put(path.join(dir, 'studio.json'), { ...state(dir), phase: 'look', builds: { I1: { state: 'look', revisions: MAX_REVISIONS } } });
  const later = new Date(Date.now() + 1000);
  for (const f of ['look.json', 'finish.json']) fs.utimesSync(path.join(c1, f), later, later);
  const r = run('next', { root });
  assert.equal(r.to, 'done');
  assert.ok(r.warnings.some((w) => /I1 is not ready/.test(w)));
  assert.match(fs.readFileSync(path.join(c1, 'concept.md'), 'utf8'), /Is it ready to show\?[\s\S]*\*\*No\.\*\*[\s\S]*flat toy shape/);
  const closed = run('close', { root }).concepts[0];
  assert.equal(closed.ready, false);
  assert.equal(closed.finish.checked, true);
});

test('the skill, its seats and every step it names exist, and the skill names only commands the script has', () => {
  const skill = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  const used = new Set([...skill.matchAll(/`ST (\w+)/g)].map((m) => m[1]));
  for (const cmd of used) assert.ok(COMMANDS[cmd], `SKILL.md uses ${cmd}`);
  for (const step of ['_rules', ...Object.keys(STUDY), 'framer', 'provocations', 'seat', 'bolder', 'critic', 'visitor', 'reply', 'choose', 'grow', 'view', 'judge', 'builder', 'eye', 'finish']) assert.ok(fs.existsSync(path.join(SKILL, 'steps', `${step}.md`)), step);
  assert.ok(fs.existsSync(path.join(SKILL, 'references', 'examples.md')), 'the worked examples of a core idea');
  for (const seat of JSON.parse(fs.readFileSync(path.join(SKILL, 'references', 'seats.json'), 'utf8')).seats) assert.ok(seat.start && seat.grow, `${seat.role} has a place to start an idea and to grow one`);
  assert.ok(fs.existsSync(path.resolve(SKILL, '../../agents/designer.md')));
  assert.match(skill, /project-advisory:designer/);
});
