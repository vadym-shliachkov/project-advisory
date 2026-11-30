#!/usr/bin/env node
// The design studio: from what the business is to one core idea for its site, grown into a visual world and shown as
// the new site's pages. The idea comes first and is chosen before anything is drawn; every colour, face, form and
// movement then says which part of the idea it carries.
//
//   study      six scouts: the business, what customers say, what wins awards now (measured), how the trade looks,
//              what a template looks like, and what the web can newly do. Each study is reused while it is fresh.
//   frame      a framer sets the problem: the ideal result, contradictions, a morphological box, "how might we"
//   provoke    a provocateur writes absurd statements to be mined
//   ideas      six seats, each dealt framings and idea cards, propose two core ideas each (a name, the belief, three
//              pillars, the metaphor, the feeling), no fonts or colours yet, and search for prior art
//   bolder     another seat takes every idea further, "yes, and"
//   attack     a critic who has seen the field and the visitor's voice attack the ideas; the proposers defend, narrow
//   reply      or concede; up to three rounds, only on what is still contested. A wrong fact narrows an idea's words;
//              it never kills the idea
//   choose     the judge scores every idea, rules on each and chooses the best scored: the core idea of the site
//   grow       every seat grows the chosen idea into a visual direction from its own starting place (forms, colour,
//              type, imagery, motion, each tied to the idea) and builds it as a sketch, live and moving; each is
//              filmed (moments after it loads, while scrolling, on a phone, with less motion)
//   view       the critic and the visitor's voice score every sketch from its film, as an awards jury would
//   pick       the judge scores every sketch and picks the best scored direction, worked out in full
//   build      a builder makes the new site's home page and an inner page or two, live; it is filmed and checked
//   look       a stranger looks at the film, and a finish reviewer who knows nothing of the concept compares its screens,
//              among unmarked screens of honoured sites, for how professionally they are made; the builder revises, up
//              to three times, with a film and both looks after each. A concept that still fails is reported not ready
//   done       the pages, their film and a one-page note for whoever builds the site
//
// Everything the debate says stays in the session folder as its log; `render` writes it as a document (and a PDF)
// only when the person asks. Members write their own files and run `done --role <role>` to have them checked. Every
// command prints JSON (Markdown for `brief` and `show`) and exits non-zero on error.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findBrowser, screenshot, lookSlug, printPdf } from '../../council/scripts/lib/browser.mjs';
import { addNote, NOTE_KINDS } from '../../council/scripts/lib/notes.mjs';
import { arm, disarm } from '../../../hooks/guard.mjs';
import { dumpUrl, detectTech } from './lib/probe.mjs';
import { blockingOf } from './lib/film.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');
const SCRIPT = fileURLToPath(import.meta.url);
const FILM = path.join(HERE, 'lib', 'film.mjs');
const STEPS = path.join(SKILL, 'steps');
const EXAMPLES = path.join(SKILL, 'references', 'examples.md');
const SEATS = JSON.parse(fs.readFileSync(path.join(SKILL, 'references', 'seats.json'), 'utf8')).seats;
const CARDS = JSON.parse(fs.readFileSync(path.join(SKILL, 'references', 'cards.json'), 'utf8')).cards;
const MAX_ROUNDS = 3;
export const MAX_REVISIONS = 3;
const VERSION = 6;

// The studies, each with how long it stays fresh and the version of its brief. A study written to an older brief is
// studied again: what the studio asks of it changed.
export const STUDY = {
  business: { title: 'the business scout', days: 14, v: 2 },
  voice: { title: 'the voice scout', days: 14, v: 1 },
  awards: { title: 'the awards scout', days: 30, looks: true, v: 2 },
  trade: { title: 'the trade scout', days: 30, looks: true, v: 1 },
  templates: { title: 'the template scout', days: 30, looks: true, v: 2 },
  craft: { title: 'the craft scan', days: 14, v: 1 },
};

// How a site is weighed: what an awards jury looks at (design, usability, creativity, content), how professionally it is
// made (finish) and whether the people who decide to buy would trust it (fit), and how much the person's goal adds when
// one was given. Every sketch and the built page are scored on these, from 1 to 10.
export const JURY = { design: 0.2, finish: 0.2, fit: 0.15, usability: 0.15, creativity: 0.2, content: 0.1 };
// A sketch that looks amateur is not picked while another of the same idea does not.
export const FINISH_FLOOR = 6;
const GOAL_WEIGHT = 0.25;
export function total(score, withGoal) {
  const jury = Object.entries(JURY).reduce((n, [k, w]) => n + w * Number(score[k] ?? 0), 0);
  return Math.round((withGoal ? (1 - GOAL_WEIGHT) * jury + GOAL_WEIGHT * Number(score.goal ?? 0) : jury) * 100) / 100;
}
const scoreErrors = (sc, at, withGoal, e, jury = JURY) => {
  for (const k of [...Object.keys(jury), ...(withGoal ? ['goal'] : [])]) if (!Number.isFinite(sc?.[k]) || sc[k] < 1 || sc[k] > 10) e.push(`${at}.${k}: a score from 1 to 10`);
};

// How a core idea is weighed before anything is drawn: how strong a visual system follows from it that code can make
// well (visual), whether it could only be this business's, whether it is fresh for the trade, whether it is said at
// once, and whether it suits the people who decide to buy (fit).
export const IDEA_JURY = { visual: 0.25, own: 0.2, fresh: 0.15, clear: 0.15, fit: 0.25 };

// What a picture on a page may be made of. The studio has no illustrator, photographer or 3D artist: code makes type,
// precise geometry and abstract fields, and diagrams and interfaces from true facts; anything that depicts a thing is a
// picture the business has or the person supplied, as a file of the project.
export const VISUAL_SOURCES = ['type', 'geometry', 'data', 'own'];
export function visualErrors(list, at, root = null) {
  if (!Array.isArray(list) || !list.length || list.length > 12) return [`${at}.visuals: one to twelve, each { what, source }: everything on the page that is a picture, with source type, geometry, data or own`];
  const e = [];
  list.forEach((v, i) => {
    if (one(v?.what).length < 8) e.push(`${at}.visuals[${i}].what: what the visitor sees`);
    if (!VISUAL_SOURCES.includes(v?.source)) e.push(`${at}.visuals[${i}].source: type (type and layout), geometry (precise shapes, abstract fields and shaders), data (diagrams, records and interfaces drawn from true facts) or own (a picture the business has or the person supplied). Code does not draw people, hands, objects, rooms or machines: leave them out, or use a supplied picture.`);
    else if (v.source === 'own') {
      const from = typeof v.from === 'string' && v.from ? v.from : null;
      const file = from && root ? path.resolve(root, from) : null;
      if (!from) e.push(`${at}.visuals[${i}].from: the path of the picture under the project`);
      else if (file && (!file.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())) e.push(`${at}.visuals[${i}].from: ${from} is not a file under the project. A picture nobody has supplied cannot be shown: design without it.`);
    }
  });
  return e;
}

// What a finish reviewer finds. The first four fail a page whatever its score: three make it look amateur, and a
// template makes it forgettable, which fails it as surely.
export const FAULTS = ['placeholder', 'crude-drawing', 'clutter', 'template', 'type', 'spacing', 'empty', 'imagery', 'contrast', 'motion'];
export const HARD_FAULTS = FAULTS.slice(0, 4);
const TRUST_FLOOR = 7;
// Whether a page passes the finish check, worked out here rather than declared by the reviewer. `key` says which of the
// unmarked pictures of the line-up are ours. The honoured pictures are first screens, so our first screen is held to
// them within a point; our screens further down, which a site rarely polishes as much as its opening, within two. The
// same holds for how memorable the screens are as for how well they are made: a dull page fails like a crude one.
const mean = (xs) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
const median = (xs) => {
  const v = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return v.length ? (v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2) : null;
};
function standing(lineup, key, measure) {
  const scored = lineup.filter((x) => !x.unusable && Number.isFinite(x[measure]));
  const isFirst = (x) => /^desktop-t\d/.test(key?.[x.picture]?.from ?? '');
  const mine = scored.filter((x) => key?.[x.picture]?.ours);
  const theirs = scored.filter((x) => key?.[x.picture] && !key[x.picture].ours).map((x) => x[measure]);
  return {
    ours: mean(mine.map((x) => x[measure])),
    first: mean(mine.filter(isFirst).map((x) => x[measure])),
    further: mean(mine.filter((x) => !isFirst(x)).map((x) => x[measure])),
    references: median(theirs),
    comparedWith: theirs.length,
  };
}
export function finishGate(finish, key) {
  const lineup = finish?.lineup ?? [];
  const made = standing(lineup, key, 'finish');
  const memorable = standing(lineup, key, 'memorable');
  const reasons = [];
  for (const f of finish?.faults ?? []) if (HARD_FAULTS.includes(f.kind)) reasons.push(`${f.kind} (${one(f.where)}): ${one(f.what)}`);
  if (made.ours === null) reasons.push('None of the page\'s own screens was scored in the line-up.');
  for (const [m, word] of [[made, 'for how well it is made'], [memorable, 'for how memorable it is']]) {
    if (m.ours === null) continue;
    if (m.comparedWith >= 3) {
      if (m.first !== null && m.first < m.references - 1) reasons.push(`The first screen scored ${m.first} ${word}, more than a point under the honoured sites' first screens beside it (${m.references}).`);
      if (m.further !== null && m.further < m.references - 2) reasons.push(`The screens further down scored ${m.further} ${word}, more than two points under the honoured sites' first screens (${m.references}).`);
    // With too few honoured screens to compare with, the page is held to a score of its own.
    } else if (m.ours < 7) reasons.push(`The page's screens scored ${m.ours} ${word}, under 7 (too few honoured screens could be compared).`);
  }
  if (!(finish?.audience?.trust >= TRUST_FLOOR)) reasons.push(`A buyer's trust ${finish?.audience?.trust ?? 'not scored'}, under ${TRUST_FLOOR}: ${one(finish?.audience?.why)}`);
  if (finish?.audience?.plain !== true) reasons.push('The first screen does not say plainly what the business does.');
  return { pass: !reasons.length, checked: true, ...made, memorable, reasons };
}

// The still page the builder settles before anything moves: the type sizes, the grid, the spacing steps and what each
// colour is for.
export function systemErrors(sys, at = 'system.json') {
  if (!sys || typeof sys !== 'object') return [`${at}: the page's design system, { type, grid, spacing, colour }, has not been written`];
  const e = [];
  const t = Array.isArray(sys.type) ? sys.type : [];
  if (t.length < 3 || t.length > 8 || t.some((x) => !x.role || !Number.isFinite(x.size) || !Number.isFinite(x.phoneSize) || !Number.isFinite(x.lineHeight))) e.push(`${at}.type: three to eight steps, each { role, size, phoneSize, lineHeight } in pixels and a line-height ratio`);
  else if (t.some((x) => x.size < 12 || x.phoneSize < 12)) e.push(`${at}.type: no step under 12 px`);
  if (one(sys.grid).length < 12) e.push(`${at}.grid: the columns, margins and gutters, on a desktop and on a phone`);
  if (!Array.isArray(sys.spacing) || sys.spacing.length < 3 || sys.spacing.length > 10 || sys.spacing.some((x) => !Number.isFinite(x))) e.push(`${at}.spacing: three to ten steps in pixels`);
  if (!Array.isArray(sys.colour) || sys.colour.length < 2 || sys.colour.some((c) => !c.role || !/^#[0-9a-f]{3,8}$/i.test(c.value ?? ''))) e.push(`${at}.colour: each { role, value: "#rrggbb" }`);
  return e;
}
export function ideaTotal(score, withGoal) {
  const jury = Object.entries(IDEA_JURY).reduce((n, [k, w]) => n + w * Number(score[k] ?? 0), 0);
  return Math.round((withGoal ? (1 - GOAL_WEIGHT) * jury + GOAL_WEIGHT * Number(score.goal ?? 0) : jury) * 100) / 100;
}

// The hosts a concept page may load from: fonts and the usual script CDNs. The SVG namespace is a name, not a request.
export const HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'fonts.bunny.net', 'api.fontshare.com', 'cdn.fontshare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com', 'www.w3.org'];

// ---- Small helpers ----

const readJson = (file, fallback = null) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
const writeJson = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`); };
const today = () => new Date().toISOString().slice(0, 10);
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const q = (s) => `"${s}"`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val === undefined || val.startsWith('--')) o[key] = true; else { o[key] = val; i++; }
  }
  return o;
}

const studioDir = (root) => path.join(root, '.project-health', 'studio');
const sessionFile = (dir) => path.join(dir, 'studio.json');

function sessions(root) {
  const base = studioDir(root);
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort().reverse();
}

function load(root, id) {
  const pick = id ?? sessions(root).find((s) => fs.existsSync(sessionFile(path.join(studioDir(root), s))));
  if (!pick) throw new Error('No studio session here. Run "init" first.');
  const dir = path.join(studioDir(root), pick);
  const s = readJson(sessionFile(dir));
  if (!s) throw new Error(`Session ${pick} has no studio.json: it was made by the earlier version of the studio and cannot be continued. Run "init"; its research is reused.`);
  if (!s.study?.kinds || (s.version ?? 0) < VERSION) throw new Error(`Session ${pick} was made by an earlier version of this studio and cannot be continued. Run "init --new".`);
  return { s, dir };
}
const save = (dir, s) => writeJson(sessionFile(dir), s);

// A small random generator seeded by the session, so the cards dealt are the same every time they are worked out.
function seeded(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

// ---- Reusing research ----

const ageDays = (file) => (Date.now() - fs.statSync(file).mtimeMs) / 86400e3;

// For each study, the newest earlier session that wrote it fresh to the current brief (study/<kind>.md, with the
// version of the brief it was written to in that session's studyVersions). What the earlier versions of the studio
// left is never reused: they asked other questions. `wanted` is "latest", a session id, or "none".
export function findStudies(root, exclude, wanted = 'latest') {
  const kinds = Object.fromEntries(Object.keys(STUDY).map((k) => [k, null]));
  const looks = new Set();
  if (wanted === 'none') return { kinds, looks: [] };
  for (const id of sessions(root)) {
    if (id === exclude || (wanted !== 'latest' && id !== wanted)) continue;
    const dir = path.join(studioDir(root), id);
    const made = readJson(sessionFile(dir))?.studyVersions ?? {};
    const fresh = (f, days) => fs.existsSync(path.join(dir, f)) && ageDays(path.join(dir, f)) <= days;
    const rel = (f) => path.relative(root, path.join(dir, f));
    let used = false;
    for (const [kind, { days, v }] of Object.entries(STUDY)) {
      if (kinds[kind] || (made[kind] ?? 0) < v) continue;
      if (fresh(`study/${kind}.md`, days)) { kinds[kind] = { from: id, files: [rel(`study/${kind}.md`)] }; used = true; }
    }
    if (used && fs.existsSync(path.join(dir, 'study', 'looks'))) looks.add(rel('study/looks'));
  }
  return { kinds, looks: [...looks] };
}

// ---- What the person said that every member respects ----

function personSays(root) {
  const facts = readJson(path.join(root, '.project-health', 'kb', 'facts.json'), { facts: [] }).facts ?? [];
  const notes = readJson(path.join(root, '.project-health', 'kb', 'knowledge.json'), { notes: [] }).notes ?? [];
  const lines = [];
  for (const f of facts) if (/^(brand|owner|studio)\./.test(f.key)) lines.push(`- ${f.key}: ${one(f.value)}`);
  for (const n of notes) {
    if (!['forbidden', 'constraint', 'decision', 'preference'].includes(n.kind)) continue;
    if (n.scope && !/design|site|studio/i.test(n.scope)) continue;
    lines.push(`- ${n.kind === 'forbidden' ? 'NEVER' : n.kind === 'preference' ? 'More of this' : n.kind}: ${one(n.title)}: ${one(n.detail)}`);
  }
  return lines;
}

// ---- Who has a turn, and where they write ----

const isSeat = (role) => SEATS.some((x) => x.role === role);
// The builder and the stranger's eye work on one concept each: their role carries the idea it is built on (builder:I3).
const baseOf = (role) => String(role).split(':')[0];
const keyOf = (role) => String(role).split(':')[1] ?? null;
const conceptDir = (key) => `concepts/${key}`;
const TITLES = { ...Object.fromEntries(Object.entries(STUDY).map(([k, v]) => [k, v.title])), framer: 'the framer', provocations: 'the provocateur, writing provocations', bolder: 'the seat that takes every idea further', critic: 'the critic', visitor: 'the visitor\'s voice', judge: 'the judge', builder: 'the builder', eye: 'the stranger\'s eye', finish: 'the finish reviewer' };
const MODELS = { framer: 'strongest', provocations: 'strongest', bolder: 'standard', critic: 'strongest', visitor: 'standard', judge: 'strongest', builder: 'strongest', eye: 'standard', finish: 'strongest' };

function outOf(s, role) {
  if (STUDY[role]) return `study/${role}.md`;
  switch (baseOf(role)) {
    case 'framer': return 'frame.json';
    case 'provocations': return 'provocations.json';
    case 'bolder': return 'bolder.json';
    case 'critic': case 'visitor': return s.phase === 'view' ? `view-${role}.json` : `rounds/r${s.round}-${role}.json`;
    case 'judge': return s.phase === 'choose' ? 'idea.json' : 'pick.json';
    case 'builder': return `${conceptDir(keyOf(role))}/page/index.html`;
    case 'eye': return `${conceptDir(keyOf(role))}/look.json`;
    case 'finish': return `${conceptDir(keyOf(role))}/finish.json`;
    default:
      if (s.phase === 'grow') return `directions/${directionOf(s, role)}.json`;
      return s.phase === 'reply' ? `rounds/r${s.round}-reply-${role}.json` : `ideas/${role}.json`;
  }
}

const bySeat = (dir) => Object.fromEntries((readJson(path.join(dir, 'ideas-by-seat.json'), { seats: [] }).seats).map((x) => [x.id, x.seat]));
const ideas = (dir) => readJson(path.join(dir, 'ideas.json'), { ideas: [] }).ideas ?? [];
// Each seat grows one of the chosen ideas into one direction: D1, D2, … in the order of the seats, the ideas dealt in
// turn, so with three ideas each is grown twice.
const directionOf = (s, role) => Object.entries(s.directions ?? {}).find(([, d]) => d.seat === role)?.[0] ?? null;
const directionsOf = (s, idea) => Object.entries(s.directions ?? {}).filter(([, d]) => d.idea === idea).map(([id]) => id);
// The worked-out form of a chosen idea, as the judge wrote it.
const workedIdea = (dir, id) => (readJson(path.join(dir, 'idea.json'))?.ideas ?? []).find((x) => x.id === id) ?? null;
// The concepts being built, each with where it stands: build, look, revise or done.
const building = (s, state) => Object.entries(s.builds ?? {}).filter(([, b]) => !state || b.state === state).map(([k]) => k);
export const MAX_CONCEPTS = 3;

function rolesOf(dir, s) {
  switch (s.phase) {
    case 'study': return Object.keys(STUDY).filter((k) => !s.study.kinds[k]);
    case 'frame': return ['framer'];
    case 'provoke': return ['provocations'];
    case 'ideas': return SEATS.map((x) => x.role);
    case 'bolder': return ['bolder'];
    case 'attack': return ['critic', 'visitor'];
    case 'reply': { const owner = bySeat(dir); return SEATS.map((x) => x.role).filter((r) => s.pressed.some((id) => owner[id] === r)); }
    case 'choose': return ['judge'];
    case 'grow': return Object.values(s.directions ?? {}).map((d) => d.seat);
    case 'view': return (s.sketched ?? []).length ? ['critic', 'visitor'] : [];
    case 'pick': return ['judge'];
    case 'build': return building(s, 'build').map((k) => `builder:${k}`);
    case 'revise': return building(s, 'revise').map((k) => `builder:${k}`);
    case 'look': return building(s, 'look').flatMap((k) => [`eye:${k}`, `finish:${k}`]);
    default: return [];
  }
}

function turnsOf(root, dir, s) {
  return rolesOf(dir, s).map((role) => {
    const seat = SEATS.find((x) => x.role === role);
    // The finish reviewer is told nothing of the concept, not even which idea its page rests on.
    const title = seat ? seat.name : `${TITLES[baseOf(role)]}${keyOf(role) && baseOf(role) !== 'finish' ? ` of the concept built on ${keyOf(role)}` : ''}`;
    return {
      role,
      name: seat ? `the seat "${seat.title}"` : title,
      model: seat?.model ?? MODELS[baseOf(role)] ?? 'standard',
      done: check(root, dir, s, role).length === 0,
      // Growing a direction and building its sketch takes the strongest model, whoever does it.
      ...(seat && s.phase === 'grow' ? { model: 'strongest' } : {}),
      task: `You are ${title} in a design studio session. Run: node ${q(SCRIPT)} brief --root ${q(root)} --session ${s.id} --role ${role}  and follow what it prints exactly.`,
    };
  });
}

// ---- Checking what a member wrote ----

const len = (v, lo, hi, at, errors) => {
  const t = one(v);
  if (t.length < lo || t.length > hi) errors.push(`${at}: ${lo} to ${hi} characters (now ${t.length})`);
};

// A concept is an idea with a world, a feeling and movement. A rule about the size or weight of the letters is not a
// concept: type follows from the idea.
const TYPE_RULE = /\b(font|type|typeface|text|letters?|headings?|headlines?|words?)\b[^.]{0,40}\b(size|sizes|larger|bigger|smaller|heav\w*|weights?|bold|scale)\b|\b(larger|bigger|smaller|heavier|bolder|lighter)\b[^.]{0,30}\b(font|type|text|letters|headings?)\b/i;
const STILL = /^\s*(nothing|no (motion|animation|movement)|it does not move|stillness)\b/i;

// The details of a look (a colour value, a typeface, a size) have no place in a core idea: they are chosen when the idea
// is grown, and each must then say which part of the idea it carries.
const LOOK_DETAIL = /#[0-9a-f]{3,8}\b|\b(serif|sans[- ]serif|monospace|typeface|font|grotesk|helvetica|inter|pixels?|px)\b/i;

// A core idea: what the site is about, said before anything is drawn.
export function ideaErrors(c, at, { dealt = null } = {}) {
  const e = [];
  if (!c || typeof c !== 'object') return [`${at}: an idea object`];
  len(c.name, 3, 50, `${at}.name`, e);
  if (one(c.name).split(' ').length > 5) e.push(`${at}.name: two to five words, like the name of a direction ("Engineered precision")`);
  len(c.belief, 30, 300, `${at}.belief`, e);
  if (!Array.isArray(c.pillars) || c.pillars.length !== 3 || c.pillars.some((p) => one(p).length < 3 || one(p).length > 140)) e.push(`${at}.pillars: exactly three, each a few words to one sentence: what the idea stands on`);
  len(c.metaphor, 60, 600, `${at}.metaphor`, e);
  len(c.feeling, 30, 400, `${at}.feeling`, e);
  len(c.see, 40, 500, `${at}.see`, e);
  len(c.onlyThem, 30, 320, `${at}.onlyThem`, e);
  if (!Array.isArray(c.madeOf) || !c.madeOf.length || c.madeOf.length > 6) e.push(`${at}.madeOf: one to six things of the business it is made of, as the study names them`);
  if (TYPE_RULE.test(`${c.name ?? ''} ${c.belief ?? ''}`)) e.push(`${at}: the name or the belief is a rule about the size or weight of type. That is not an idea: say what the business is and what stands for it.`);
  const detail = `${c.name ?? ''} ${c.belief ?? ''} ${(c.pillars ?? []).join(' ')} ${c.metaphor ?? ''}`.match(LOOK_DETAIL);
  if (detail) e.push(`${at}: "${detail[0]}" is a detail of the look. A core idea comes before any colour, face or size: those are chosen when the idea is grown.`);
  if (dealt) {
    if (typeof c.answers !== 'string' || !/^[HT]\d+$/.test(c.answers)) e.push(`${at}.answers: the framing it answers (an H… or T… id)`);
    if (!Array.isArray(c.cards) || !c.cards.length || c.cards.some((k) => !dealt.cards.includes(k))) e.push(`${at}.cards: the ids of the cards dealt to you that led to it (${dealt.cards.join(', ')})`);
    if (c.provocation !== undefined && c.provocation !== null && !/^P\d+$/.test(c.provocation)) e.push(`${at}.provocation: a P… id, or leave it out`);
    const p = c.priorArt ?? {};
    if (!['yes', 'partly', 'no'].includes(p.exists)) e.push(`${at}.priorArt.exists: yes, partly or no`);
    len(p.searched, 20, 500, `${at}.priorArt.searched`, e);
    if (p.exists && p.exists !== 'no') { len(p.nearest, 10, 400, `${at}.priorArt.nearest`, e); len(p.difference, 20, 500, `${at}.priorArt.difference`, e); }
  }
  return e;
}

// A visual direction: the chosen idea grown into a world. Every colour, face and movement says what of the idea it
// carries ("means"), so nothing on the page is decoration.
export function directionErrors(d, at = 'direction', root = null) {
  const e = [];
  if (!d || typeof d !== 'object') return [`${at}: a direction object`];
  len(d.name, 3, 60, `${at}.name`, e);
  len(d.tagline, 10, 160, `${at}.tagline`, e);
  len(d.metaphor, 60, 600, `${at}.metaphor`, e);
  len(d.world, 80, 800, `${at}.world`, e);
  len(d.forms, 40, 600, `${at}.forms`, e);
  len(d.imagery, 40, 600, `${at}.imagery`, e);
  len(d.moment, 30, 400, `${at}.moment`, e);
  len(d.hero, 60, 600, `${at}.hero`, e);
  const means = (x) => one(x?.means).length >= 12;
  if (!Array.isArray(d.colour) || d.colour.length < 2 || d.colour.length > 8 || d.colour.some((c) => !/^#[0-9a-f]{3,8}$/i.test(c.value ?? '') || !c.name || !means(c))) e.push(`${at}.colour: two to eight colours, each { name, value: "#rrggbb", means }: what part of the idea the colour carries`);
  if (!Array.isArray(d.type) || !d.type.length || d.type.length > 3 || d.type.some((t) => !t.family || !t.role || !means(t))) e.push(`${at}.type: one to three faces, each { role, family, means }: what part of the idea the letters carry`);
  if (!Array.isArray(d.motion) || d.motion.length < 3 || d.motion.length > 7 || d.motion.some((m) => !m.name || !m.trigger || !m.what || !means(m))) e.push(`${at}.motion: three to seven movements, each { name, trigger, what, means }: what part of the idea the movement carries`);
  if (STILL.test(d.motion?.[0]?.what ?? '')) e.push(`${at}.motion: say what moves. Stillness may be part of a direction, never all of its motion.`);
  e.push(...visualErrors(d.visuals, at, root));
  return e;
}

// A direction worked out in full by the judge, as the site will be built: every colour, face and movement says what of
// the idea it carries.
export function conceptErrors(c, at = 'concept', root = null) {
  const e = [];
  if (!c || typeof c !== 'object') return [`${at}: the direction worked out in full`];
  const means = (x) => one(x?.means).length >= 12;
  len(c.name, 3, 60, `${at}.name`, e);
  len(c.tagline, 10, 160, `${at}.tagline`, e);
  len(c.feeling, 30, 400, `${at}.feeling`, e);
  len(c.metaphor, 60, 600, `${at}.metaphor`, e);
  if (!Array.isArray(c.story) || c.story.length < 3 || c.story.length > 8) e.push(`${at}.story: three to eight beats, how the idea unfolds as a visitor moves down the first page`);
  if (!Array.isArray(c.palette) || c.palette.length < 2 || c.palette.length > 8 || c.palette.some((p) => !/^#[0-9a-f]{3,8}$/i.test(p.value ?? '') || !means(p))) e.push(`${at}.palette: two to eight colours, each { name, value: "#rrggbb", means }: what part of the idea it carries`);
  if (!Array.isArray(c.type) || !c.type.length || c.type.length > 3 || c.type.some((t) => !t.family || !means(t))) e.push(`${at}.type: one to three faces, each { role, family, source, means }: what part of the idea the letters carry`);
  len(c.forms, 60, 800, `${at}.forms`, e);
  len(c.imagery, 40, 700, `${at}.imagery`, e);
  if (!Array.isArray(c.motion) || c.motion.length < 3 || c.motion.length > 7 || c.motion.some((m) => !m.what || !m.trigger || !m.feels || !means(m))) e.push(`${at}.motion: three to seven movements, each { name, trigger, what, means, feels, duration, easing }: what part of the idea it carries and the feeling`);
  if (!c.moment?.what) e.push(`${at}.moment: { what, why }`);
  len(c.hero, 60, 700, `${at}.hero`, e);
  if (!Array.isArray(c.pages) || !c.pages.length) e.push(`${at}.pages: one to four inner pages, each { page, what }`);
  len(c.voice, 30, 500, `${at}.voice`, e);
  len(c.impression, 30, 500, `${at}.impression`, e);
  len(c.onlyThem, 30, 320, `${at}.onlyThem`, e);
  len(c.plain, 20, 220, `${at}.plain (the sentence on the first screen that says what the business does, and for whom)`, e);
  e.push(...visualErrors(c.visuals, at, root));
  if (TYPE_RULE.test(`${c.name ?? ''} ${c.tagline ?? ''}`)) e.push(`${at}: the name or tagline is a rule about type size or weight; the concept is the idea behind the site`);
  return e;
}

const FLAGS = ['staged', 'slogan', 'cannot-see', 'copy', 'template', 'collection', 'type-only', 'no-feeling', 'not-this-business', 'gets-in-the-way', 'cannot-build', 'cannot-feed', 'not-new', 'fact'];
const STANCES = ['defend', 'narrow', 'concede'];
const RULINGS = ['survived', 'narrowed', 'killed', 'undecided'];
const MEETS = ['yes', 'partly', 'no'];

// The words that show what is shown on a page is a presentation about a design rather than the design: notes to a
// reviewer, a legend of the motion, a before and after. The page is the new site, nothing else.
const PITCH = /\b(the (new )?(home ?page|site|page) you (just )?(saw|see)|what a visitor should feel|the (palette|motion|idea|world|story)\s*(:|—|–)\s|replay (the|this) (movement|motion|animation)|press to play it again|design notes?|this concept\b|the concept\b|skip to the idea|the site is made of|shown as it would run|a new first screen|\d{3,4} (pixels|px) wide)/i;
// A line of the page that is only a label of a presentation: "The idea", "The world", "Feel", "Play again", "Concept: …".
const PITCH_LINE = /^(the (idea|world|motion|story|palette|concept|feeling)|feel|play again|concept\s*:.*)$/i;
const pitchOf = (html) => {
  const lines = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').split(/<[^>]+>/).map((t) => t.replace(/&nbsp;|&middot;/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const l of lines) { if (PITCH_LINE.test(l)) return l; const m = l.match(PITCH); if (m) return m[0].trim(); }
  return null;
};

// Every HTML page of a folder (the page and its inner pages, or a sketch), checked for what it may load and send.
export function pageErrors(dir, folder = 'page') {
  const base = path.join(dir, folder);
  const file = path.join(base, 'index.html');
  if (!fs.existsSync(file)) return [`${folder}/index.html has not been written`];
  const e = [];
  for (const name of fs.readdirSync(base).filter((f) => f.endsWith('.html'))) {
    const at = `${folder}/${name}`;
    const html = fs.readFileSync(path.join(base, name), 'utf8');
    if (html.length > 1_500_000) e.push(`${at} is over 1.5 MB: move pictures into ${folder}/assets/`);
    if (!/<meta[^>]+name=["']viewport["']/i.test(html)) e.push(`${at}: a <meta name="viewport"> is missing`);
    if (!/prefers-reduced-motion/i.test(html)) e.push(`${at}: a prefers-reduced-motion rule is missing: a visitor who asked for less motion must still get the page`);
    const banned = [[/<form\b/i, 'a form'], [/<iframe\b/i, 'a frame'], [/\bfetch\s*\(/, 'fetch()'], [/XMLHttpRequest/, 'XMLHttpRequest'], [/sendBeacon/, 'sendBeacon'], [/\bWebSocket\b/, 'a WebSocket'], [/localStorage|sessionStorage|indexedDB/, 'storage'], [/document\.cookie/, 'cookies'], [/http-equiv/i, '<meta http-equiv>']];
    for (const [re, what] of banned) if (re.test(html)) e.push(`${at} may not use ${what}`);
    for (const m of html.matchAll(/(?:https?:)?\/\/([a-z0-9.-]+\.[a-z]{2,})(?=[/"'\s)?#:]|$)/gi)) {
      if (!HOSTS.includes(m[1].toLowerCase())) e.push(`${at} may not load from or link to ${m[1]}: only fonts and the script CDNs (${HOSTS.slice(0, -1).join(', ')}). Copy the business's own pictures in with the asset command.`);
    }
    for (const m of html.matchAll(/(?:src|href)\s*=\s*["'](?!https?:|data:|#|mailto:|tel:|javascript:)([^"']+)["']/gi)) {
      const ref = decodeURIComponent(m[1].split(/[?#]/)[0]);
      if (ref && !fs.existsSync(path.join(base, ref))) e.push(`${at}: ${m[1]} is not in ${folder}/`);
    }
    const pitch = pitchOf(html);
    if (pitch) e.push(`${at} talks about the design ("${pitch.slice(0, 80)}"): the page is the new site and only the site. What it means goes in the concept, not on the page.`);
  }
  return [...new Set(e)];
}

function frameErrors(f) {
  const e = [];
  if (!f || typeof f !== 'object') return ['frame.json: an object'];
  len(f.ideal, 30, 600, 'ideal', e);
  if (!Array.isArray(f.contradictions) || f.contradictions.length < 2 || f.contradictions.length > 5 || f.contradictions.some((c) => !c.want || !c.butThen || !c.separate)) e.push('contradictions: two to five, each { want, butThen, separate }');
  if (!Array.isArray(f.morphology) || f.morphology.length < 3 || f.morphology.length > 6 || f.morphology.some((d) => !d.name || !Array.isArray(d.options) || d.options.length < 3 || d.options.length > 6)) e.push('morphology: three to six dimensions, each { name, options: three to six, now }');
  if (!f.evolution?.now || !f.evolution?.next) e.push('evolution: { now, next }');
  if (!Array.isArray(f.questions) || f.questions.length < 6 || f.questions.length > 10 || f.questions.some((x) => !/^How might we\b/i.test(x.text ?? '') || !['narrow', 'wide', 'reframe'].includes(x.altitude))) e.push('questions: six to ten, each { text: "How might we …", altitude: narrow | wide | reframe }');
  else if (f.questions.filter((x) => x.altitude === 'reframe').length < 2) e.push('questions: at least two that reframe the goal');
  return e;
}

export function check(root, dir, s, role) {
  const rel = outOf(s, role);
  const file = path.join(dir, rel);
  if (isSeat(role) && s.phase === 'grow') {
    const id = directionOf(s, role);
    if (!fs.existsSync(file)) return [`${rel} has not been written`, ...pageErrors(dir, `sketches/${id}`)];
    const d = readJson(file);
    return d ? [...directionErrors(d, rel, root), ...pageErrors(dir, `sketches/${id}`)] : [`${rel} is not valid JSON`];
  }
  if (!fs.existsSync(file)) return [`${rel} has not been written`];
  if (STUDY[role]) {
    const n = fs.readFileSync(file, 'utf8').length;
    return n < 1200 ? [`${rel} is too short to design from (${n} characters)`] : n > 30000 ? [`${rel} is over 30,000 characters: others must read it; keep what a designer needs`] : [];
  }
  if (baseOf(role) === 'builder') {
    const base = conceptDir(keyOf(role));
    const e = pageErrors(dir, `${base}/page`);
    if (!e.length) e.push(...systemErrors(readJson(path.join(dir, base, 'system.json')), `${base}/system.json`));
    const look = path.join(dir, base, 'look.json');
    if (!e.length && s.phase === 'revise' && fs.existsSync(look) && fs.statSync(file).mtimeMs <= fs.statSync(look).mtimeMs) e.push('the page has not been revised since the look');
    return e;
  }
  const data = readJson(file);
  if (!data) return [`${rel} is not valid JSON`];
  const e = [];
  const all = ideas(dir);
  const ids = all.map((c) => c.id);
  if (role === 'framer') return frameErrors(data);
  if (role === 'provocations') {
    if (!Array.isArray(data.provocations) || data.provocations.length < 5 || data.provocations.length > 12) return ['provocations: five to twelve'];
    data.provocations.forEach((p, i) => { len(p.text, 10, 240, `provocations[${i}].text`, e); if (!['reversal', 'escape', 'exaggeration', 'distortion', 'wishful'].includes(p.kind)) e.push(`provocations[${i}].kind: reversal, escape, exaggeration, distortion or wishful`); });
    return e;
  }
  if (isSeat(role) && s.phase === 'ideas') {
    if (!Array.isArray(data.ideas) || data.ideas.length < 1 || data.ideas.length > 3) return ['ideas: one to three core ideas (two are asked for)'];
    data.ideas.forEach((c, i) => e.push(...ideaErrors(c, `ideas[${i}]`, { dealt: s.dealt?.[role] ?? { cards: [] } })));
    return e;
  }
  if (isSeat(role) && s.phase === 'reply') {
    const owner = bySeat(dir);
    const mine = s.pressed.filter((id) => owner[id] === role);
    if (!Array.isArray(data.replies)) return ['replies: one per idea of yours that was pressed'];
    for (const id of mine) if (!data.replies.some((r) => r.idea === id)) e.push(`replies: nothing on ${id}`);
    data.replies.forEach((r, i) => {
      if (!mine.includes(r.idea)) e.push(`replies[${i}].idea: ${r.idea} is not one of yours to answer (${mine.join(', ')})`);
      if (!STANCES.includes(r.stance)) e.push(`replies[${i}].stance: ${STANCES.join(', ')}`);
      len(r.says, 30, 900, `replies[${i}].says`, e);
      if (r.stance === 'narrow' && (!r.change || typeof r.change !== 'object' || !Object.keys(r.change).length)) e.push(`replies[${i}].change: the fields of the idea as narrowed (any of name, belief, pillars, metaphor, feeling, see)`);
      if (r.change && TYPE_RULE.test(`${r.change.name ?? ''} ${r.change.belief ?? ''}`)) e.push(`replies[${i}].change: narrowing an idea into a rule about type kills it; concede instead`);
    });
    return e;
  }
  if (role === 'bolder') {
    if (!Array.isArray(data.takes)) return ['takes: one per idea'];
    for (const id of ids) if (!data.takes.some((t) => t.idea === id)) e.push(`takes: nothing on ${id}`);
    data.takes.forEach((t, i) => { len(t.text, 40, 700, `takes[${i}].text`, e); if (!t.bigger?.belief || !t.bigger?.metaphor || !t.bigger?.see) e.push(`takes[${i}].bigger: { belief, metaphor, see } at least`); });
    return e;
  }
  if ((role === 'critic' || role === 'visitor') && s.phase === 'view') {
    if (!Array.isArray(data.scores)) return ['scores: one per sketch'];
    for (const id of s.sketched ?? []) if (!data.scores.some((x) => x.direction === id)) e.push(`scores: nothing on ${id}; every sketch is scored`);
    data.scores.forEach((x, i) => {
      if (!(s.sketched ?? []).includes(x.direction)) e.push(`scores[${i}].direction: ${x.direction} has no sketch (${(s.sketched ?? []).join(', ')})`);
      scoreErrors(x, `scores[${i}]`, !!s.goal, e);
      len(x.saw, 30, 700, `scores[${i}].saw`, e);
      len(x.best, 10, 300, `scores[${i}].best`, e);
      len(x.worst, 10, 300, `scores[${i}].worst`, e);
    });
    return e;
  }
  if (role === 'critic' || role === 'visitor') {
    if (!Array.isArray(data.notes)) return ['notes: one entry per idea still open'];
    for (const id of s.open) if (!data.notes.some((n) => n.idea === id)) e.push(`notes: nothing on ${id}; every open idea gets a note`);
    data.notes.forEach((n, i) => {
      if (!s.open.includes(n.idea)) e.push(`notes[${i}].idea: ${n.idea} is not open in this round (${s.open.join(', ')})`);
      len(n.says, 20, 900, `notes[${i}].says`, e);
      if (s.round === 1) len(n.strongest, 10, 300, `notes[${i}].strongest`, e);
      if (typeof n.presses !== 'boolean') e.push(`notes[${i}].presses: true when you want the proposer to answer, false when it holds`);
      for (const f of n.flags ?? []) if (!FLAGS.includes(f)) e.push(`notes[${i}].flags: ${f} is not one of ${FLAGS.join(', ')}`);
    });
    return e;
  }
  // What the debate could not break is not a reason to choose or build anything.
  const restsOnDebate = (why) => /\b(attack|critic|debate)\b[^.]{0,60}\b(rested|could not (break|kill)|couldn't (break|kill)|let it stand|found (it )?holding|tried to break)|\bonly (concept|idea|direction) (whose|that|the critic)/i.test(why ?? '');
  if (role === 'judge' && s.phase === 'choose') {
    const standing = s.standing ?? ids;
    // The best scored ideas still standing go on, up to three: the judge's choice must be exactly those.
    const want = Math.min(MAX_CONCEPTS, standing.length);
    const chosen = Array.isArray(data.chosen) ? data.chosen : [];
    if (chosen.length !== want || new Set(chosen).size !== chosen.length || chosen.some((id) => !standing.includes(id))) e.push(`chosen: the ${want} best scored ideas still standing, as a list of ids (from ${standing.join(', ')})`);
    if (!Array.isArray(data.rulings)) e.push('rulings: one per idea');
    else {
      for (const id of ids) if (!data.rulings.some((r) => r.idea === id)) e.push(`rulings: nothing on ${id}`);
      data.rulings.forEach((r, i) => { if (!RULINGS.includes(r.ruling)) e.push(`rulings[${i}].ruling: ${RULINGS.join(', ')}`); len(r.why, 20, 600, `rulings[${i}].why`, e); });
      for (const id of chosen) { const r = data.rulings.find((x) => x.idea === id); if (r && !['survived', 'narrowed'].includes(r.ruling)) e.push(`chosen: ${id} must have survived (as proposed or narrowed)`); }
    }
    if (!Array.isArray(data.scores)) e.push('scores: one per idea still standing');
    else {
      data.scores.forEach((x, i) => scoreErrors(x, `scores[${i}]`, !!s.goal, e, IDEA_JURY));
      for (const id of standing) if (!data.scores.some((x) => x.idea === id)) e.push(`scores: nothing on ${id}`);
      const totalOf = (id) => { const x = data.scores.find((y) => y.idea === id); return x ? ideaTotal(x, !!s.goal) : 0; };
      const left = standing.filter((id) => !chosen.includes(id));
      for (const id of chosen) { const better = left.find((o) => totalOf(o) > totalOf(id) + 0.05); if (better) e.push(`chosen: ${id} scores ${totalOf(id)}, below ${better} (${totalOf(better)}), which was left out. Choose the best scored, or score again.`); }
    }
    if (restsOnDebate(data.why)) e.push('why: the choice rests on what the debate could not break. Say why these ideas are the strongest, and what each will grow into.');
    len(data.why, 40, 1200, 'why', e);
    // Each idea that may be built is written out as the studio will grow it: the chosen ones, or, when the person
    // chooses, every idea still standing.
    const worked = s.chooser === 'person' ? standing : chosen;
    const list = Array.isArray(data.ideas) ? data.ideas : [];
    for (const id of worked) {
      const c = list.find((x) => x.id === id);
      if (!c) { e.push(`ideas: ${id} written out as the studio will grow it`); continue; }
      len(c.name, 3, 50, `ideas.${id}.name`, e);
      len(c.belief, 30, 300, `ideas.${id}.belief`, e);
      if (!Array.isArray(c.pillars) || c.pillars.length !== 3) e.push(`ideas.${id}.pillars: exactly three`);
      len(c.metaphor, 60, 600, `ideas.${id}.metaphor`, e);
      len(c.feeling, 30, 400, `ideas.${id}.feeling`, e);
      len(c.tagline, 10, 160, `ideas.${id}.tagline`, e);
      if (s.goal && (!MEETS.includes(c.goal?.meets) || one(c.goal?.why).length < 30)) e.push(`ideas.${id}.goal: { meets: yes | partly | no, why }: can a site grown from it reach the person's goal, and what would it take`);
    }
    return e;
  }
  if (role === 'judge') {
    const sketched = s.sketched ?? [];
    if (Array.isArray(data.scores)) data.scores.forEach((x, i) => scoreErrors(x, `scores[${i}]`, !!s.goal, e));
    else if (sketched.length) e.push('scores: one per sketch');
    if (Array.isArray(data.scores)) for (const id of sketched) if (!data.scores.some((x) => x.direction === id)) e.push(`scores: nothing on ${id}`);
    // One pick for each idea being built: the best scored of its directions.
    const picks = Array.isArray(data.picks) ? data.picks : [];
    for (const idea of s.selected ?? []) {
      const own = directionsOf(s, idea);
      const seen = own.filter((d) => sketched.includes(d));
      const among = seen.length ? seen : own;
      const p = picks.find((x) => x.idea === idea);
      const at = `picks.${idea}`;
      if (!p) { e.push(`picks: nothing on ${idea}; one pick for each idea being built, from its directions (${among.join(', ')})`); continue; }
      if (!among.includes(p.chosen)) e.push(`${at}.chosen: one of the directions of ${idea}${seen.length ? ' with a sketch' : ''} (${among.join(', ')})`);
      if (seen.length && Array.isArray(data.scores)) {
        const totalOf = (id) => { const x = data.scores.find((y) => y.direction === id); return x ? total(x, !!s.goal) : 0; };
        const finishOf = (id) => data.scores.find((y) => y.direction === id)?.finish ?? 0;
        const fit = seen.filter((d) => finishOf(d) >= FINISH_FLOOR);
        const pool = fit.length ? fit : seen;
        if (p.chosen && fit.length && !fit.includes(p.chosen)) e.push(`${at}.chosen: ${p.chosen} has finish ${finishOf(p.chosen)}, under ${FINISH_FLOOR}, while ${fit.join(', ')} of the same idea is not. A sketch that looks amateur is not picked over one that does not.`);
        const best = pool.reduce((b, d) => (totalOf(d) > totalOf(b) ? d : b), pool[0]);
        if (p.chosen && totalOf(p.chosen) < totalOf(best) - 0.05) e.push(`${at}.chosen: ${p.chosen} scores ${totalOf(p.chosen)}, below ${best} (${totalOf(best)}). Pick the best scored sketch of the idea, or score again what you saw.`);
      }
      if (s.goal && (!MEETS.includes(p.goal?.meets) || one(p.goal?.why).length < 30)) e.push(`${at}.goal: { meets: yes | partly | no, why }: does the direction picked reach the person's goal, and what would it take`);
      if (restsOnDebate(p.why)) e.push(`${at}.why: the pick rests on what the debate could not break. Say why this is the strongest design, from what the sketches showed and the scores.`);
      len(p.why, 40, 900, `${at}.why`, e);
      e.push(...conceptErrors(p.concept, `${at}.concept`, root));
    }
    for (const p of picks) if (!(s.selected ?? []).includes(p.idea)) e.push(`picks: ${p.idea} is not one of the ideas being built (${(s.selected ?? []).join(', ')})`);
    return e;
  }
  if (baseOf(role) === 'eye') {
    const filmed = path.join(dir, conceptDir(keyOf(role)), 'film', 'film.json');
    if (fs.existsSync(filmed) && fs.statSync(file).mtimeMs <= fs.statSync(filmed).mtimeMs) return ['look.json is older than the latest film of the page: look at the new film and write it again'];
    if (!['ready', 'revise'].includes(data.verdict)) e.push('verdict: "ready" or "revise"');
    len(data.saw?.business, 10, 400, 'saw.business', e);
    len(data.saw?.feeling, 10, 400, 'saw.feeling', e);
    len(data.saw?.motion, 20, 600, 'saw.motion', e);
    len(data.saw?.idea, 20, 500, 'saw.idea', e);
    scoreErrors(data.scores, 'scores', !!s.goal, e);
    if (s.goal && (!MEETS.includes(data.goal?.meets) || one(data.goal?.why).length < 20)) e.push('goal: { meets: yes | partly | no, why }: does the page reach the person\'s goal');
    if (data.verdict === 'revise' && (!Array.isArray(data.fixes) || !data.fixes.length || data.fixes.length > 8)) e.push('fixes: one to eight things to change, each one sentence');
    return e;
  }
  if (baseOf(role) === 'finish') {
    const k = keyOf(role);
    const filmed = path.join(dir, conceptDir(k), 'film', 'film.json');
    if (fs.existsSync(filmed) && fs.statSync(file).mtimeMs <= fs.statSync(filmed).mtimeMs) return ['finish.json is older than the latest film of the page: look at the new pictures and write it again'];
    const pictures = Object.keys(s.lineups?.[k] ?? {});
    const lineup = Array.isArray(data.lineup) ? data.lineup : [];
    for (const id of pictures) if (!lineup.some((x) => String(x.picture) === id)) e.push(`lineup: nothing on picture ${id}; every picture is scored, or marked unusable`);
    lineup.forEach((x, i) => {
      if (!pictures.includes(String(x.picture))) e.push(`lineup[${i}].picture: one of ${pictures.join(', ')}`);
      if (x.unusable !== true && !(Number.isFinite(x.finish) && x.finish >= 1 && x.finish <= 10)) e.push(`lineup[${i}].finish: 1 to 10, or "unusable": true for a loading or error screen`);
      if (x.unusable !== true && !(Number.isFinite(x.memorable) && x.memorable >= 1 && x.memorable <= 10)) e.push(`lineup[${i}].memorable: 1 to 10, whether you would remember this screen tomorrow and could tell it from any other firm's`);
      len(x.why, 10, 400, `lineup[${i}].why`, e);
    });
    if (!Array.isArray(data.faults) || data.faults.length > 20) e.push('faults: a list (empty when there are none), at most 20, each { kind, where, what }');
    else data.faults.forEach((f, i) => {
      if (!FAULTS.includes(f.kind)) e.push(`faults[${i}].kind: ${FAULTS.join(', ')}`);
      len(f.where, 2, 120, `faults[${i}].where`, e);
      len(f.what, 15, 400, `faults[${i}].what`, e);
    });
    if (typeof data.audience?.plain !== 'boolean') e.push('audience.plain: true when the first screen says plainly what the business does, else false');
    len(data.audience?.says, 10, 300, 'audience.says', e);
    if (!(Number.isFinite(data.audience?.trust) && data.audience.trust >= 1 && data.audience.trust <= 10)) e.push('audience.trust: 1 to 10');
    len(data.audience?.why, 20, 500, 'audience.why', e);
    return e;
  }
  return [`no check for role ${role}`];
}

// ---- Dealing framings and cards ----

// Each seat is dealt two framings (the ones the person picked first) and three cards from three different families.
export function deal(s, frame) {
  const rand = seeded(s.id);
  const framings = [...(frame.questions ?? []).map((x) => x.id), ...(frame.contradictions ?? []).map((x) => x.id)];
  const picked = (s.framingPick ?? []).filter((id) => framings.includes(id));
  const order = [...picked, ...framings.filter((id) => !picked.includes(id)).sort(() => rand() - 0.5)];
  const dealt = {};
  SEATS.forEach((seat, i) => {
    const mine = [order[(2 * i) % order.length], order[(2 * i + 1) % order.length]];
    const families = [...new Set(CARDS.map((c) => c.family))].sort(() => rand() - 0.5).slice(0, 3);
    const cards = families.map((f) => { const pool = CARDS.filter((c) => c.family === f); return pool[Math.floor(rand() * pool.length)].id; });
    dealt[seat.role] = { framings: [...new Set(mine)], cards };
  });
  return dealt;
}

// ---- The brief a member reads ----

function brief(root, dir, s, role) {
  const seat = SEATS.find((x) => x.role === role);
  const step = seat ? ({ reply: 'reply', grow: 'grow' }[s.phase] ?? 'seat') : s.phase === 'view' && ['critic', 'visitor'].includes(role) ? 'view' : role === 'judge' && s.phase === 'choose' ? 'choose' : baseOf(role);
  const abs = (rel) => path.resolve(root, rel);
  const out = [fs.readFileSync(path.join(STEPS, `${step}.md`), 'utf8').trim(), ''];
  // The finish reviewer judges what is on the screen: it is given no study, no idea, no concept and no goal.
  if (baseOf(role) === 'finish') {
    const cd = path.join(dir, conceptDir(keyOf(role)));
    out.push('## Your material', '', `- **First, the line-up**: the pictures in ${path.join(cd, 'lineup')}. Score every one before you open anything else. Do not open any other file of the session folder to learn where they come from.`, `- **Then the film of the page under review** (every picture, the phone and less motion included): ${path.join(cd, 'film')}. What it measured: ${path.join(cd, 'film', 'film.json')}`, '', '## Saving', '', `Write **${path.join(dir, outOf(s, role))}** with the Write tool. Then run:`, '', `    node ${q(SCRIPT)} done --root ${q(root)} --session ${s.id} --role ${role}`, '', 'It checks what you wrote and says what to fix. Fix it and run it again until it says ok. Then reply with one line: what you saved, or what failed.');
    return out.join('\n');
  }
  if (s.goal && !STUDY[role]) out.push('## The person\'s goal', '', `> ${one(s.goal)}`, '', 'Everything in this session works to this goal. The sketches, the pick and the built page are each scored against it, and the judge and the stranger rule on whether it is reached. A concept that is safe, true and tidy but does not reach it has failed.', '');
  out.push('## Your material', '');
  out.push(`- The session folder: ${dir}`);
  if (s.url) out.push(`- The live site: ${s.url}`);
  out.push(`- The project's files: ${root} (read; never change anything outside the session folder)`);
  if (s.goal && STUDY[role]) out.push(`- The person's goal for this session (study with it in mind): ${one(s.goal)}`);
  if (s.focus) out.push(`- The part of the site the person wants looked at first: ${one(s.focus)}`);
  const studies = (kinds) => kinds.flatMap((k) => (s.study.kinds[k]?.files ?? []).map((f) => `  - ${k}: ${abs(f)}`));
  const seesField = ['critic', 'judge', 'builder', 'eye', 'awards', 'trade', 'templates'].includes(baseOf(role));
  if (!STUDY[role]) {
    const lines = [...new Set(studies(Object.keys(STUDY)))];
    if (lines.length) out.push('- The studies (what the studio understood; read them all):', ...lines);
    const corr = path.join(dir, 'study', 'corrections.md');
    if (fs.existsSync(corr)) out.push(`- What the person corrected in the study (this overrides it): ${corr}`);
  }
  if (seesField && s.study.looks.length) out.push(`- Pictures of honoured, rival and template sites: ${s.study.looks.map(abs).join(', ')}`);
  if (['framer', ...SEATS.map((x) => x.role), 'bolder', 'critic', 'judge', 'builder'].includes(baseOf(role))) out.push(`- **What a core idea is, and how one grows into a visual world**: five worked examples from other trades, ${EXAMPLES}. Read them before you write: they show the shape, not something to copy.`);
  if (['provocations', ...SEATS.map((x) => x.role), 'bolder', 'critic', 'visitor', 'judge'].includes(role) && fs.existsSync(path.join(dir, 'frame.json'))) out.push(`- The frame (ideal result, contradictions T…, morphological box, line of evolution, "how might we" questions H…): ${path.join(dir, 'frame.json')}`);
  if (seat && s.phase === 'ideas') {
    out.push(`- The provocations (P…), to mine: ${path.join(dir, 'provocations.json')}`);
    const d = s.dealt?.[role];
    if (d) {
      const frame = readJson(path.join(dir, 'frame.json'), {});
      const text = (id) => (frame.questions ?? []).find((x) => x.id === id)?.text ?? (() => { const c = (frame.contradictions ?? []).find((x) => x.id === id); return c ? `${c.want}, but then ${c.butThen}` : id; })();
      out.push('', '**Your framings** (answer these first):', ...d.framings.map((id) => `- ${id}: ${one(text(id))}`));
      out.push('', '**Your cards** (apply each to the material):', ...d.cards.map((id) => { const c = CARDS.find((x) => x.id === id); return `- ${id} ${c.name}: ${c.prompt}`; }));
    }
    out.push('', `**Your starting place: ${seat.title}.** ${seat.start}`);
  }
  const debating = ['critic', 'visitor'].includes(role) && ['attack', 'reply'].includes(s.phase);
  const onIdeas = ['bolder', 'critic', 'visitor'].includes(role) && !['view'].includes(s.phase) || (role === 'judge' && s.phase === 'choose') || (seat && s.phase === 'reply');
  if (onIdeas) {
    out.push(`- The core ideas, as they stand now: ${path.join(dir, 'ideas.json')}`);
    if (role !== 'bolder') out.push(`- Each idea taken further by another seat: ${path.join(dir, 'bolder.json')}`);
  }
  if ((debating && s.round > 1) || (role === 'judge' && s.phase === 'choose') || (seat && s.phase === 'reply')) out.push(`- The debate (attacks and replies, by round): ${path.join(dir, 'rounds')}`);
  if (role === 'judge' && s.phase === 'choose') {
    out.push(`- The ideas still standing, among which you choose: ${(s.standing ?? []).join(', ')}. Choose the ${Math.min(MAX_CONCEPTS, (s.standing ?? []).length)} best scored.`);
    if (s.chooser === 'person') out.push('- **The person chooses** which ideas are built, from your scores and recommendation: write out every idea still standing, not only the ones you choose.');
  }
  if (debating) out.push('', `**This is round ${s.round} of at most ${MAX_ROUNDS}.** Write a note on each of these ideas, and only these: ${s.open.join(', ')}.`);
  if (seat && s.phase === 'reply') {
    const owner = bySeat(dir);
    out.push('', `**Round ${s.round}. Your ideas that were pressed:** ${s.pressed.filter((id) => owner[id] === role).join(', ')}. The attacks are in rounds/r${s.round}-critic.json and rounds/r${s.round}-visitor.json.`);
  }
  // From the choice on, everyone works on the core ideas chosen: each written out in idea.json.
  const ideaLine = (id) => { const c = workedIdea(dir, id); return c ? `${id}, "${one(c.name)}": ${one(c.belief)}` : id; };
  if ((s.selected ?? []).length && !(role === 'judge' && s.phase === 'choose')) out.push(`- **The core ideas being built** (${s.selected.join(', ')}), each written out (name, belief, three pillars, metaphor, feeling, tagline) in ${path.join(dir, 'idea.json')}:`, ...s.selected.map((id) => `  - ${ideaLine(id)}`));
  if (seat && s.phase === 'grow') {
    const id = directionOf(s, role);
    const idea = s.directions[id].idea;
    out.push('', `**Your direction: ${id}. The idea you grow: ${ideaLine(idea)}** Read it in full in idea.json (the entry with id ${idea}). Write the direction as ${path.join(dir, outOf(s, role))} and build its sketch as ${path.join(dir, 'sketches', id, 'index.html')} (pictures in sketches/${id}/assets/).`, '', `**Grow it from your starting place: ${seat.title}.** ${seat.grow}`);
  }
  const sketchLines = (ids) => ids.map((id) => `  - ${id} (grows ${s.directions?.[id]?.idea ?? '?'}): the direction ${path.join(dir, 'directions', `${id}.json`)}; the page ${path.join(dir, 'sketches', id, 'index.html')}; its film (pictures and film.json) ${path.join(dir, 'sketches', id, 'film')}`);
  if ((['critic', 'visitor'].includes(role) && s.phase === 'view') || (role === 'judge' && s.phase === 'pick')) {
    if ((s.sketched ?? []).length) out.push('- **The directions and their sketches**, each with its film. Look at every picture of the film before you read anything else:', ...sketchLines(s.sketched));
    else out.push(`- No sketch could be built or filmed: judge from the directions as written (${path.join(dir, 'directions')}), and say so in why.`);
  }
  if (role === 'judge' && s.phase === 'pick' && (s.sketched ?? []).length) out.push(`- How the critic and the visitor's voice scored the sketches: ${path.join(dir, 'view-critic.json')}, ${path.join(dir, 'view-visitor.json')}`);
  const key = keyOf(role);
  if (['builder', 'eye'].includes(baseOf(role))) {
    const cd = path.join(dir, conceptDir(key));
    const sk = (readJson(path.join(dir, 'pick.json'))?.picks ?? []).find((p) => p.idea === key)?.chosen;
    const b = s.builds?.[key] ?? {};
    out.push('', `**Your concept: the one built on ${ideaLine(key)}** Its direction, worked out in full, is the entry with idea ${key} in ${path.join(dir, 'pick.json')}. The studio builds ${building(s).length} concept${building(s).length === 1 ? '' : 's'}, each on its own idea; yours is only this one.`);
    if (baseOf(role) === 'builder') {
      if (sk && fs.existsSync(path.join(dir, 'sketches', sk, 'index.html'))) out.push(`- The sketch that won (start from it, keep what made it win): ${path.join(dir, 'sketches', sk, 'index.html')}, and its film ${path.join(dir, 'sketches', sk, 'film')}`);
      out.push(`- Your pages go in ${path.join(cd, 'page')}, pictures in ${path.join(cd, 'page', 'assets')}.`, `- The still page's design system, settled before anything moves: ${path.join(cd, 'system.json')}.`);
      if (s.phase === 'revise') {
        out.push(`- **Revision ${b.revisions} of at most ${MAX_REVISIONS}. What the stranger saw, and what to change**: ${path.join(cd, 'look.json')}. Revise the pages you made: change what the look asks, within the concept.`);
        if (b.finish && !b.finish.pass) {
          const mine = Object.entries(s.lineups?.[key] ?? {}).filter(([, v]) => v.ours).map(([n, v]) => `picture ${n} is your ${v.from}`);
          out.push(`- **The page did not pass the finish check**, and is reported to the person as not ready until it does. A reviewer who knows nothing of the concept wrote ${path.join(cd, 'finish.json')} (${mine.join('; ')}). Fix each of these first. Redraw what is amateur as something code makes well (large clean forms, light, depth, real photographs), within the concept's world; never fix a fault by taking the world away, for a page left plainer than it was fails as surely as a crude one:`, ...b.finish.reasons.map((x) => `  - ${x}`));
          const lesser = (readJson(path.join(cd, 'finish.json'))?.faults ?? []).filter((f) => !HARD_FAULTS.includes(f.kind));
          if (lesser.length) out.push('- **The other faults the reviewer listed**, to fix in the same pass:', ...lesser.map((f) => `  - ${f.kind} (${one(f.where)}): ${one(f.what)}`));
        }
        const blocking = blockingOf(readJson(path.join(cd, 'film', 'film.json')));
        if (blocking.length) out.push('- **What the film found broken** (each must be gone when you finish; film the page again to see):', ...blocking.map((x) => `  - ${x}`));
      }
    } else {
      out.push(`- The film of the page (look at every picture before you read anything else): ${path.join(cd, 'film')}. What it measured and found: ${path.join(cd, 'film', 'film.json')}. The pages themselves: ${path.join(cd, 'page')}`);
      if (b.revisions) out.push(`- This is the look after revision ${b.revisions} of at most ${MAX_REVISIONS}. The earlier looks: ${path.join(cd, 'looks')}`);
    }
  }
  const says = personSays(root);
  out.push('', '## What the person said (respect every line)', '', ...(says.length ? says : ['- Nothing yet.']));
  out.push('', '## Saving', '');
  const growing = seat && s.phase === 'grow';
  const builder = baseOf(role) === 'builder';
  out.push(`Write **${path.join(dir, outOf(s, role))}** with the Write tool${builder ? ' (and the inner pages and files it needs beside it)' : growing ? `, and the sketch ${path.join(dir, 'sketches', directionOf(s, role), 'index.html')}` : ''}. Then run:`, '', `    node ${q(SCRIPT)} done --root ${q(root)} --session ${s.id} --role ${role}`, '', 'It checks what you wrote and says what to fix. Fix it and run it again until it says ok. Then reply with one line: what you saved, or what failed.');
  const cmds = [];
  if (STUDY[role]?.looks || ['critic', 'business'].includes(role) || builder || (seat && s.phase === 'reply')) cmds.push(`- Photograph a live page (desktop, long, phone): node ${q(SCRIPT)} look --root ${q(root)} --session ${s.id} --url <https://…>`);
  if (['awards', 'trade', 'critic'].includes(role)) cmds.push(`- Read what a live page is built with (libraries, frameworks, fonts, canvases, reduced motion): node ${q(SCRIPT)} probe --root ${q(root)} --session ${s.id} --url <https://…>`);
  if (builder || growing) {
    const into = builder ? `${conceptDir(key)}/page/assets/` : `sketches/${directionOf(s, role)}/assets/`;
    const forSketch = builder ? ` --concept ${key}` : ` --sketch ${directionOf(s, role)}`;
    cmds.push(`- Copy a picture, a font or another file of the project into ${into}: node ${q(SCRIPT)} asset --root ${q(root)} --session ${s.id}${forSketch} --from "<path under the project>" [--as <name>]`);
    cmds.push(`- Film your page as a visitor meets it (moments after it loads, while scrolling, on a 390-pixel phone, with less motion) and check it for what is broken; then look at every picture: node ${q(SCRIPT)} film --root ${q(root)} --session ${s.id}${forSketch}`);
  }
  if (cmds.length) out.push('', 'Commands you may run:', '', ...cmds);
  out.push('', fs.readFileSync(path.join(STEPS, '_rules.md'), 'utf8').trim());
  return out.join('\n');
}

// ---- Pictures ----

// Films a page (the built page in page/, or a sketch in sketches/<id>/) into its film/ folder. The film runs in its own
// process because the browser is driven asynchronously; this script stays synchronous.
export function filmFolder(dir, folder, mode) {
  const browser = findBrowser();
  if (!browser) return { errors: ['No Chrome, Edge or Chromium was found: the page cannot be filmed.'], frames: 0, blocking: [] };
  const page = path.join(dir, folder, 'index.html');
  // A built concept's film sits beside its pages (concepts/I3/film); a sketch's inside its folder.
  const out = path.join(dir, /(^|\/)page$/.test(folder) ? path.join(path.dirname(folder), 'film') : path.join(folder, 'film'));
  const r = spawnSync(process.execPath, [FILM, '--browser', browser, '--page', page, '--out', out, '--mode', mode], { encoding: 'utf8', timeout: 15 * 60e3, maxBuffer: 16 * 1024 * 1024 });
  let res;
  try { res = JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch { res = { ok: false, errors: [`The film did not finish (exit ${r.status ?? 'timeout'}). ${String(r.stderr ?? '').slice(0, 300)}`] }; }
  return { errors: res.errors ?? [], frames: res.frames ?? 0, blocking: res.blocking ?? [], film: res.film ?? null };
}

function lookAt(dir, url) {
  const browser = findBrowser();
  if (!browser) return { errors: ['No Chrome, Edge or Chromium was found.'] };
  const slug = lookSlug(url);
  const files = {};
  const errors = [];
  for (const [name, size] of [['desktop', [1440, 900]], ['desktop-long', [1440, 3600]], ['phone', [500, 900]]]) {
    try { files[name] = screenshot(browser, url, path.join(dir, 'study', 'looks', `${slug}-${name}.png`), size); } catch (err) { errors.push(err.message); }
  }
  return { errors, files };
}

// ---- The unmarked line-up the finish reviewer scores ----

// How much of the window one section must fill for a frame to show a screen a visitor stops on.
const WHOLE_SCREEN = 0.75;
// A saved first screen smaller than this is a flat colour: a loading screen, a blank or a cookie wall, not a design.
const BLANK_BYTES = 50_000;
// The honoured screens a finish reviewer marked as loading or error screens, kept next to them so no later line-up,
// in this session or the next that reuses the study, shows them again.
const UNUSABLE = 'unusable.json';
const unusableIn = (folder) => new Set(readJson(path.join(folder, UNUSABLE)) ?? []);
export function rememberUnusable(finish, key) {
  for (const x of finish?.lineup ?? []) {
    const p = key?.[x.picture];
    if (!x.unusable || !p || p.ours || !p.file) continue;
    const folder = path.dirname(p.file);
    const seen = unusableIn(folder);
    if (!seen.has(p.from)) writeJson(path.join(folder, UNUSABLE), [...seen, p.from].sort());
  }
}

// Our screens (the first screen once it has settled, and two further down) shuffled among first screens of honoured
// sites, the ones the awards study names, leaving out the blank ones and those a reviewer found unusable. Every picture
// is photographed again to one format and size, so neither the file's name nor its type says which is which. Returns
// the key: which are ours.
export function makeLineup(dir, s, k, root) {
  const cd = path.join(dir, conceptDir(k));
  const film = path.join(cd, 'film');
  const frames = fs.existsSync(film) ? fs.readdirSync(film) : [];
  const num = (f) => Number(f.match(/(\d+)\.jpg$/)?.[1] ?? 0);
  const of = (re) => frames.filter((f) => re.test(f)).sort((a, b) => num(a) - num(b));
  const first = of(/^desktop-t\d+\.jpg$/).slice(-1);
  // Further down, only frames where one section fills most of the window: a frame caught at the seam between two
  // sections is a moment no visitor stops on. A film that did not measure it, or a page with no such frame, uses all.
  const fills = Object.fromEntries((readJson(path.join(film, 'film.json'))?.views?.desktop?.frames ?? []).map((f) => [f.file, f.fill]));
  const settled = of(/^desktop-s\d+\.jpg$/);
  const whole = settled.filter((f) => !(fills[f] < WHOLE_SCREEN));
  const down = whole.length >= 2 ? whole : settled;
  const mine = [...first, ...new Set([down[Math.floor(down.length / 3)], down[Math.floor((2 * down.length) / 3)]].filter(Boolean))];
  const awards = s.study.kinds.awards?.files?.[0] ? path.resolve(root, s.study.kinds.awards.files[0]) : null;
  const named = awards && fs.existsSync(awards) ? [...new Set(fs.readFileSync(awards, 'utf8').match(/[a-z0-9-]+-desktop\.png/gi) ?? [])] : [];
  const looks = (s.study.looks ?? []).map((x) => path.resolve(root, x));
  const found = named
    .map((n) => looks.map((d) => path.join(d, n)).find((f) => fs.existsSync(f)))
    .filter((f) => f && fs.statSync(f).size >= BLANK_BYTES && !unusableIn(path.dirname(f)).has(path.basename(f)));
  const rand = seeded(`${s.id}-${k}-${s.builds?.[k]?.revisions ?? 0}`);
  const shuffled = (list) => list.map((x) => [rand(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const pictures = shuffled([
    ...mine.map((f) => ({ ours: true, from: f, file: path.join(film, f) })),
    ...shuffled(found).slice(0, 6).map((f) => ({ ours: false, from: path.basename(f), file: f })),
  ]);
  const out = path.join(cd, 'lineup');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const browser = findBrowser();
  const key = {};
  pictures.forEach((p, i) => {
    const id = String(i + 1).padStart(2, '0');
    let made = false;
    if (browser) {
      const page = path.join(os.tmpdir(), `studio-lineup-${process.pid}-${id}.html`);
      try {
        fs.writeFileSync(page, `<!doctype html><body style="margin:0"><img src="${pathToFileURL(p.file).href}" style="display:block;width:1440px;height:900px;object-fit:cover;object-position:top">`);
        screenshot(browser, pathToFileURL(page).href, path.join(out, `${id}.png`), [1440, 900]);
        made = true;
      } catch { /* copied as it is below */ } finally { fs.rmSync(page, { force: true }); }
    }
    if (!made) fs.copyFileSync(p.file, path.join(out, `${id}${path.extname(p.file)}`));
    key[id] = p.ours ? { ours: true, from: p.from } : { ours: false, from: p.from, file: p.file };
  });
  return key;
}

// ---- The note for whoever builds the site ----

// What the page is, said plainly: the person must not take a prototype for a finished site.
export const WHAT_IT_IS = 'The page is a working prototype of the concept, written in code by one agent in a few passes. It shows the idea, the world and the motion. A site that wins Site of the Day also needs art made for it (renders, illustration, photography, type) and several rounds of polish by a designer and a developer; the note says what to commission.';

// The note reads as a design concept is written: the core idea first (its belief, three pillars, the metaphor), then the
// visual execution with what each colour, face and movement carries of the idea, the impression, and the direction's
// name and tagline; then what a builder needs.
function handoff(s, pick, look, worked, sc, built = {}) {
  const c = pick.concept;
  const idea = worked ?? {};
  const L = [`# ${one(idea.name ?? c.name)}`, '', `*${one(c.tagline ?? idea.tagline ?? '')}*`, '', `A design concept for ${s.url ?? 'the site'}, from the design studio session ${s.id}. Open \`page/index.html\` first: the page is the new site; this note says what it means and how to build it.`, ''];
  L.push(`> ${WHAT_IT_IS}`, '');
  if (built.ready !== undefined) {
    L.push('## Is it ready to show?', '', built.ready ? '**Yes**: it passed the finish check and the film finds nothing broken.' : '**No.** Do not show it to a client or a visitor as it is.', '');
    if (!built.ready && built.finish?.reasons?.length) L.push(...built.finish.reasons.map((x) => `- ${one(x)}`), '');
  }
  if (idea.belief) {
    L.push('## Core concept', '', `**${one(idea.name)}.** ${one(idea.belief)}`, '', 'It stands on three things:', '', ...(idea.pillars ?? []).map((p) => `- ${one(p)}`), '');
    L.push('## Visual metaphor', '', one(idea.metaphor), '', c.metaphor ? one(c.metaphor) : '', '');
  }
  L.push('## Visual execution', '');
  L.push(`- **The world.** ${one(c.forms)}`);
  L.push(`- **Imagery.** ${one(c.imagery)}`);
  for (const p of c.palette) L.push(`- **Colour: ${one(p.name)}** (\`${p.value}\`): ${one(p.means ?? p.from)}`);
  for (const t of c.type) L.push(`- **Type: ${one(t.family)}**, ${one(t.role)}: ${one(t.means ?? t.why)}`);
  for (const m of c.motion) L.push(`- **Motion: ${one(m.name)}**: ${one(m.means ?? m.feels)}`);
  L.push('');
  L.push('## Overall impression', '', one(c.impression ?? c.feeling), '', `**What a visitor should feel.** ${one(c.feeling)}`, '', `**Why only this business.** ${one(c.onlyThem)}`, '');
  L.push('## Design direction', '', `**${one(c.name)}**  `, `*${one(c.tagline ?? idea.tagline ?? '')}*`, '');
  L.push('---', '', '# Building it', '');
  if (s.goal) {
    L.push('## Against the goal', '', `The goal: ${one(s.goal)}`, '');
    if (idea.goal) L.push(`- **The judge, on the core idea** (${idea.goal.meets}): ${one(idea.goal.why)}`);
    if (pick.goal) L.push(`- **The judge, on the direction** (${pick.goal.meets}): ${one(pick.goal.why)}`);
    if (look?.goal) L.push(`- **The stranger, on the built page** (${look.goal.meets}): ${one(look.goal.why)}`);
    L.push('');
  }
  if (sc || look?.scores) {
    const keys = Object.keys(JURY);
    const row = (who, x) => `| ${who} | ${keys.map((k) => x[k]).join(' | ')} |${s.goal ? ` ${x.goal} |` : ''} ${total(x, !!s.goal)} |`;
    L.push('## Scores', '', `From 1 to 10 (${keys.map((k) => `${k} ${JURY[k] * 100}%`).join(', ')}${s.goal ? `, and the goal ${GOAL_WEIGHT * 100}% of the total` : ''}).`, '');
    L.push(`| Who | ${keys.map((k) => k[0].toUpperCase() + k.slice(1)).join(' | ')} |${s.goal ? ' Goal |' : ''} Total |`, `|---|${keys.map(() => '---|').join('')}${s.goal ? '---|' : ''}---|`);
    if (sc) L.push(row('The judge, on the sketch', sc));
    if (look?.scores) L.push(row('The stranger, on the built page', look.scores));
    L.push('');
  }
  L.push('## How it unfolds', '', ...c.story.map((b, i) => `${i + 1}. ${one(b)}`), '');
  L.push('## The first screen', '', one(c.hero), '');
  L.push('## Inside', '', ...c.pages.map((p) => `- **${one(p.page)}**: ${one(p.what)}`), '');
  L.push('## Colour', '', '| Name | Value | What of the idea it carries |', '|---|---|---|', ...c.palette.map((p) => `| ${one(p.name)} | \`${p.value}\` | ${one(p.means ?? p.from)} |`), '');
  L.push('## Type', '', ...c.type.map((t) => `- **${one(t.role)}**: ${one(t.family)}${t.source ? ` (${one(t.source)})` : ''}. ${one(t.means ?? t.why)}`), '');
  L.push('## Motion', '', '| Movement | When | What happens | What of the idea it carries | What it makes you feel | Duration | Easing |', '|---|---|---|---|---|---|---|', ...c.motion.map((m) => `| ${one(m.name)} | ${one(m.trigger)} | ${one(m.what)} | ${one(m.means)} | ${one(m.feels)} | ${one(m.duration)} | ${one(m.easing)} |`), '');
  L.push(`**The moment people will tell someone about.** ${one(c.moment.what)}${c.moment.why ? ` ${one(c.moment.why)}` : ''}`, '');
  L.push('## Voice', '', one(c.voice), '');
  if (c.needs?.length) L.push('## What the business must supply or commission', '', ...c.needs.map((n) => `- ${one(n)}`), '');
  if (pick.borrowed?.length) L.push('## Taken from the other directions', '', ...pick.borrowed.map((b) => `- ${one(b.what)}`), '');
  const left = blockingOf(look?.film);
  if (left.length) L.push('## Still broken on the page', '', 'The film found these after the last revision; fix them before anyone judges the page:', '', ...left.map((b) => `- ${b}`), '');
  return `${L.join('\n')}\n`;
}

// ---- The record of the session, written only when asked ----

function record(root, dir, s) {
  const all = ideas(dir);
  const owner = bySeat(dir);
  const frame = readJson(path.join(dir, 'frame.json'));
  const prov = readJson(path.join(dir, 'provocations.json'));
  const bolder = readJson(path.join(dir, 'bolder.json'), { takes: [] });
  const pick = readJson(path.join(dir, 'pick.json'));
  const core = readJson(path.join(dir, 'idea.json'));
  const views = { critic: readJson(path.join(dir, 'view-critic.json')), visitor: readJson(path.join(dir, 'view-visitor.json')) };
  const rounds = fs.existsSync(path.join(dir, 'rounds')) ? fs.readdirSync(path.join(dir, 'rounds')).sort().map((f) => ({ f, d: readJson(path.join(dir, 'rounds', f)) })) : [];
  const seatTitle = (r) => SEATS.find((x) => x.role === r)?.title ?? r;
  const H = [];
  H.push(`<h1>Design studio · ${esc(s.id)}</h1><p class="lead">${esc(s.url ?? '')} — the record of the session: what was studied, how the problem was set, every core idea, the debate, the ideas chosen, the directions they grew into and the picks.</p>`);
  if (core) H.push(`<p class="pick"><i>${esc(core.why)}</i>${s.chooser === 'person' ? ' The person chose which ideas to build.' : ''}</p>`);
  for (const id of s.selected ?? []) {
    const w = (core?.ideas ?? []).find((x) => x.id === id);
    const p = (pick?.picks ?? []).find((x) => x.idea === id);
    if (w) H.push(`<section class="pick"><h2>The core idea ${esc(id)}: ${esc(w.name)}</h2><p><b>${esc(w.belief)}</b></p><ul>${(w.pillars ?? []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p>${esc(w.metaphor)}</p>${p ? `<h3>Built in the direction ${esc(p.chosen)}: ${esc(p.concept?.name)}</h3><p><b>${esc(p.concept?.tagline)}</b></p><p>${esc(p.why)}</p>` : ''}</section>`);
  }
  H.push('<h2>What was studied</h2><ul>', ...Object.entries(s.study.kinds).map(([k, v]) => `<li><b>${esc(k)}</b>: ${v ? `${v.files.map(esc).join(', ')}${v.from !== s.id ? ` (from session ${esc(v.from)})` : ''}` : 'not studied'}</li>`), '</ul>');
  if (frame) {
    H.push(`<h2>The frame</h2><p><b>Ideal result.</b> ${esc(frame.ideal)}</p><h3>Contradictions</h3><ul>${frame.contradictions.map((c) => `<li><b>${esc(c.id)}</b> ${esc(c.want)}, but then ${esc(c.butThen)}. <i>${esc(c.separate)}</i></li>`).join('')}</ul>`);
    H.push(`<h3>How might we</h3><ul>${frame.questions.map((x) => `<li><b>${esc(x.id)}</b> ${esc(x.text)} <i>(${esc(x.altitude)})</i></li>`).join('')}</ul>`);
    H.push(`<h3>Morphological box</h3><table>${frame.morphology.map((d) => `<tr><th>${esc(d.name)}</th>${d.options.map((o, i) => `<td${i === d.now ? ' class="now"' : ''}>${esc(o)}</td>`).join('')}</tr>`).join('')}</table><p><b>Line of evolution.</b> ${esc(frame.evolution.now)} → ${esc(frame.evolution.next)}</p>`);
  }
  if (prov) H.push(`<h2>Provocations</h2><ul>${prov.provocations.map((p) => `<li><b>${esc(p.id)}</b> ${esc(p.text)} <i>(${esc(p.kind)})</i></li>`).join('')}</ul>`);
  H.push('<h2>Every core idea</h2>');
  for (const c of all) {
    const ruling = core?.rulings?.find((r) => r.idea === c.id);
    const take = bolder.takes.find((t) => t.idea === c.id);
    H.push(`<article><h3>${esc(c.id)} · ${esc(c.name)} <small>${esc(seatTitle(owner[c.id]))}${ruling ? ` · <b>${esc(ruling.ruling)}</b>` : ''}</small></h3>`);
    H.push(`<p><b>${esc(c.belief)}</b></p><ul>${(c.pillars ?? []).map((p) => `<li>${esc(p)}</li>`).join('')}</ul><dl>${['metaphor', 'feeling', 'see', 'onlyThem'].map((k) => `<dt>${k}</dt><dd>${esc(c[k])}</dd>`).join('')}</dl>`);
    if (c.priorArt) H.push(`<p class="small"><b>Prior art (${esc(c.priorArt.exists)}).</b> ${esc(c.priorArt.searched)} ${esc(c.priorArt.nearest ?? '')} ${esc(c.priorArt.difference ?? '')}</p>`);
    if (take) H.push(`<p class="small"><b>Taken further.</b> ${esc(take.text)} <i>${esc(take.bigger.belief)}</i></p>`);
    for (const { f, d } of rounds) {
      for (const n of d?.notes ?? []) if (n.idea === c.id) H.push(`<p class="small"><b>${esc(f.replace('.json', ''))}</b>${n.flags?.length ? ` [${n.flags.map(esc).join(', ')}]` : ''}: ${esc(n.says)}</p>`);
      for (const r of d?.replies ?? []) if (r.idea === c.id) H.push(`<p class="small"><b>${esc(f.replace('.json', ''))} · ${esc(r.stance)}</b>: ${esc(r.says)}</p>`);
    }
    const sc = (core?.scores ?? []).find((x) => x.idea === c.id);
    if (sc) H.push(`<p class="small"><b>The judge's score.</b> ${Object.keys(IDEA_JURY).map((k) => `${k} ${sc[k]}`).join(', ')}${s.goal ? `, goal ${sc.goal}` : ''}: ${ideaTotal(sc, !!s.goal)}</p>`);
    if (ruling) H.push(`<p class="small"><b>Ruling.</b> ${esc(ruling.why)}</p>`);
    H.push('</article>');
  }
  if (Object.keys(s.directions ?? {}).length) H.push('<h2>The directions the ideas grew into</h2>');
  for (const [id, { seat, idea }] of Object.entries(s.directions ?? {})) {
    const d = readJson(path.join(dir, 'directions', `${id}.json`));
    if (!d) continue;
    H.push(`<article><h3>${esc(id)} · ${esc(d.name)} <small>${esc(seatTitle(seat))} · grows ${esc(idea)}</small></h3><p><b>${esc(d.tagline)}</b></p><dl>${['metaphor', 'world', 'forms', 'imagery', 'moment', 'hero'].map((k) => `<dt>${k}</dt><dd>${esc(d[k])}</dd>`).join('')}</dl>`);
    H.push(`<ul class="small">${[...(d.colour ?? []).map((x) => `colour ${x.name} ${x.value}: ${x.means}`), ...(d.type ?? []).map((x) => `type ${x.family} (${x.role}): ${x.means}`), ...(d.motion ?? []).map((x) => `motion ${x.name}: ${x.means}`)].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`);
    for (const who of ['critic', 'visitor']) {
      const v = (views[who]?.scores ?? []).find((x) => x.direction === id);
      if (v) H.push(`<p class="small"><b>The sketch, seen by the ${who === 'critic' ? 'critic' : 'visitor\'s voice'}</b> (${total(v, !!s.goal)}): ${esc(v.saw)} <i>Best: ${esc(v.best)} Worst: ${esc(v.worst)}</i></p>`);
    }
    const sc = (pick?.scores ?? []).find((x) => x.direction === id);
    if (sc) H.push(`<p class="small"><b>The judge's score.</b> ${Object.keys(JURY).map((k) => `${k} ${sc[k]}`).join(', ')}${s.goal ? `, goal ${sc.goal}` : ''}: ${total(sc, !!s.goal)}</p>`);
    H.push('</article>');
  }
  const css = 'body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:40px auto;padding:0 24px;color:#1b1b1b}h1{font-size:30px}h2{margin-top:40px;border-top:2px solid #222;padding-top:12px}article{border-top:1px solid #ccc;padding:12px 0;break-inside:avoid-page}small{font-weight:400;color:#666}dt{font-weight:600;font-size:12px;text-transform:uppercase;color:#555}dd{margin:0 0 6px}.small{font-size:13px;color:#333}.lead{color:#555}.pick{background:#f4f1ea;padding:12px 18px}table{border-collapse:collapse;font-size:13px}td,th{border:1px solid #ccc;padding:4px 6px;text-align:left}td.now{background:#ffe9b3}';
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Design studio ${esc(s.id)} · record</title><style>${css}</style><body>${H.join('\n')}</body></html>`;
}

// ---- Moving on ----

function nextLine(root, dir, s) {
  const waiting = turnsOf(root, dir, s).filter((t) => !t.done);
  const start = waiting.length ? `Start, all at once: ${waiting.map((t) => t.name).join(', ')}. Then run "next".` : 'Everyone has done their turn: run "next".';
  switch (s.phase) {
    case 'study': {
      const reused = Object.entries(s.study.kinds).filter(([, v]) => v && v.from !== s.id).map(([k, v]) => `${k} (from ${v.from})`);
      const head = reused.length ? `Reused: ${reused.join(', ')}. ` : '';
      if (waiting.length) return `${head}Study: ${start}`;
      return `${head}The study is complete. Show the person "show --what study" when it is new (or ask in one line whether anything has changed when it was all reused), save corrections with "correct", then run "next".`;
    }
    case 'frame': return `The frame: ${start}`;
    case 'provoke': return waiting.length ? `Provocations: ${start}` : 'Optionally show the person "show --what frame" and ask which questions and contradictions matter most ("framings --pick H2,T1"); then run "next" to deal the cards.';
    case 'ideas': return `Core ideas, no visuals yet: ${start}`;
    case 'bolder': return `Every idea is taken further before anyone attacks it: ${start}`;
    case 'attack': return `Round ${s.round}, attack (${s.open.length} ideas open): ${start}`;
    case 'reply': return `Round ${s.round}, reply (${s.pressed.length} ideas pressed): ${start}`;
    case 'choose': {
      if (waiting.length) return `The judge scores the ideas still standing (${(s.standing ?? []).join(', ')}), rules on every idea and chooses up to ${MAX_CONCEPTS} to build: ${start}`;
      if (s.chooser === 'person' && !(s.selected ?? []).length) return 'The person chooses which ideas to build. Show them "show --what ideas" (every idea still standing, scored, with the judge\'s choice) and ask which one to three to build, or whether to go with the judge\'s choice. Save their answer with "select --ideas I2,I5" (or "select --judge"), then run "next".';
      return 'The ideas to build are chosen: run "next".';
    }
    case 'grow': {
      const names = (s.selected ?? []).map((id) => { const c = workedIdea(dir, id); return c ? `${id} "${one(c.name)}"` : id; });
      return `Building ${names.length} core idea${names.length === 1 ? '' : 's'}: ${names.join(', ')}. Every seat grows one of them into a visual direction and builds its sketch (${Object.entries(s.directions ?? {}).map(([d, x]) => `${d}→${x.idea}`).join(', ')}). ${start} "next" films them (allow a minute or two per sketch).`;
    }
    case 'view': return `The critic and the visitor's voice score the ${(s.sketched ?? []).length} filmed sketches: ${start}`;
    case 'pick': return `The judge scores every sketch and picks the best scored direction of each idea being built (${(s.selected ?? []).join(', ')}): ${start}`;
    case 'build': return `The concepts (${building(s, 'build').join(', ')}), one builder each: ${start} "next" films them (allow five minutes each).`;
    case 'look': return `A stranger looks at the film of each concept (${building(s, 'look').join(', ')}), and a finish reviewer scores its screens among honoured sites: ${start}`;
    case 'revise': return `Revisions (${building(s, 'revise').map((k) => `${k}: ${s.builds[k].revisions} of at most ${MAX_REVISIONS}`).join(', ')}), from the looks and the film: ${start} "next" films them again.`;
    case 'done': return 'Done. Run "close" for the result.';
    default: return '';
  }
}

// Gives every item of a list an id with the prefix, in place.
const number = (list, prefix) => list.map((x, i) => ({ id: `${prefix}${i + 1}`, ...x }));

function advance(root, dir, s, o, warnings) {
  switch (s.phase) {
    case 'study': {
      for (const kind of Object.keys(STUDY)) {
        if (s.study.kinds[kind]) continue;
        if (!check(root, dir, s, kind).length) {
          s.study.kinds[kind] = { from: s.id, files: [path.relative(root, path.join(dir, `study/${kind}.md`))] };
          s.studyVersions = { ...(s.studyVersions ?? {}), [kind]: STUDY[kind].v };
        } else warnings.push(`No study of ${kind}: ${STUDY[kind].title} did not finish.`);
      }
      if (!s.study.kinds.business) return ['There is no study of the business: the studio cannot design without one.'];
      if (fs.existsSync(path.join(dir, 'study', 'looks'))) s.study.looks = [...new Set([...s.study.looks, path.relative(root, path.join(dir, 'study', 'looks'))])];
      s.phase = 'frame';
      return [];
    }
    case 'frame': {
      if (check(root, dir, s, 'framer').length) return ['There is no frame: start the framer again.'];
      const f = readJson(path.join(dir, 'frame.json'));
      if (!f.questions[0].id) writeJson(path.join(dir, 'frame.json'), { ...f, contradictions: number(f.contradictions, 'T'), questions: number(f.questions, 'H') });
      s.phase = 'provoke';
      return [];
    }
    case 'provoke': {
      if (!check(root, dir, s, 'provocations').length) {
        const p = readJson(path.join(dir, 'provocations.json'));
        if (!p.provocations[0].id) writeJson(path.join(dir, 'provocations.json'), { provocations: number(p.provocations, 'P') });
      } else { warnings.push('No provocations: the seats propose without them.'); writeJson(path.join(dir, 'provocations.json'), { provocations: [] }); }
      s.dealt = deal(s, readJson(path.join(dir, 'frame.json')));
      s.phase = 'ideas';
      return [];
    }
    case 'ideas': {
      const all = [];
      for (const seat of SEATS) {
        if (check(root, dir, s, seat.role).length) { warnings.push(`${seat.title} left out: it did not finish.`); continue; }
        for (const c of readJson(path.join(dir, outOf(s, seat.role))).ideas) all.push({ id: `I${all.length + 1}`, seat: seat.role, ...c });
      }
      if (all.length < 3) return ['Fewer than three ideas: start the seats that did not finish.'];
      // The critics and the judge see the ideas without the seat that proposed them.
      writeJson(path.join(dir, 'ideas.json'), { ideas: all.map(({ seat, ...c }) => c) });
      writeJson(path.join(dir, 'ideas-by-seat.json'), { seats: all.map((c) => ({ id: c.id, seat: c.seat })) });
      s.phase = 'bolder';
      return [];
    }
    case 'bolder':
      if (check(root, dir, s, 'bolder').length) warnings.push('No idea was taken further.');
      Object.assign(s, { phase: 'attack', round: 1, open: ideas(dir).map((c) => c.id), pressed: [] });
      return [];
    case 'attack': {
      const said = ['critic', 'visitor'].filter((r) => !check(root, dir, s, r).length).map((r) => readJson(path.join(dir, outOf(s, r))));
      if (!said.length) return ['Nobody attacked: start the critic and the visitor\'s voice.'];
      const pressed = s.open.filter((id) => said.some((d) => d.notes.some((n) => n.idea === id && n.presses)));
      s.closed = [...(s.closed ?? []), ...s.open.filter((id) => !pressed.includes(id)).map((id) => ({ id, round: s.round, why: 'the attack rests' }))];
      if (!pressed.length) { s.open = []; toChoose(dir, s); return []; }
      Object.assign(s, { phase: 'reply', pressed });
      return [];
    }
    case 'reply': {
      const owner = bySeat(dir);
      const all = ideas(dir);
      const stillOpen = [];
      for (const id of s.pressed) {
        const seat = owner[id];
        const reply = !check(root, dir, s, seat).length ? readJson(path.join(dir, outOf(s, seat))).replies.find((r) => r.idea === id) : null;
        const c = all.find((x) => x.id === id);
        if (!reply) { s.closed.push({ id, round: s.round, why: 'the attack went unanswered' }); continue; }
        c.history = [...(c.history ?? []), { round: s.round, stance: reply.stance }];
        if (reply.stance === 'concede') { s.closed.push({ id, round: s.round, why: 'conceded' }); continue; }
        if (reply.stance === 'narrow') Object.assign(c, Object.fromEntries(Object.entries(reply.change).filter(([k]) => ['name', 'belief', 'pillars', 'metaphor', 'feeling', 'see', 'onlyThem'].includes(k))), { narrowed: true });
        stillOpen.push(id);
      }
      writeJson(path.join(dir, 'ideas.json'), { ideas: all });
      if (s.round >= MAX_ROUNDS || !stillOpen.length) {
        s.closed.push(...stillOpen.map((id) => ({ id, round: s.round, why: 'the last round is over' })));
        Object.assign(s, { open: [], pressed: [] });
        toChoose(dir, s);
      } else Object.assign(s, { phase: 'attack', round: s.round + 1, open: stillOpen, pressed: [] });
      return [];
    }
    case 'choose': {
      if (check(root, dir, s, 'judge').length) return ['The judge has not chosen: start the judge again. Nothing is grown without it.'];
      // By default the judge's choice is built; when the person chooses, nothing goes on until they have.
      if (s.chooser === 'person') {
        if (!(s.selected ?? []).length) return ['The person has not chosen which ideas to build: show them "show --what ideas", ask, and save their answer with "select".'];
      } else s.selected = readJson(path.join(dir, 'idea.json')).chosen;
      // Every seat grows one of the ideas, each from its own starting place: D1, D2, … in the order of the seats, the
      // ideas dealt in turn.
      s.directions = Object.fromEntries(SEATS.map((seat, i) => [`D${i + 1}`, { seat: seat.role, idea: s.selected[i % s.selected.length] }]));
      s.phase = 'grow';
      return [];
    }
    case 'grow': {
      s.sketched = [];
      for (const [id, { seat }] of Object.entries(s.directions)) {
        if (check(root, dir, s, seat).length) { warnings.push(`No direction ${id}: the seat of ${seat} did not finish it.`); continue; }
        const film = filmFolder(dir, `sketches/${id}`, 'sketch');
        if (film.errors.length) warnings.push(`${id}: ${film.errors.join('; ')}`);
        s.sketched.push(id);
      }
      if (s.sketched.length && !fs.existsSync(path.join(dir, 'sketches', s.sketched[0], 'film', 'film.json'))) warnings.push('The sketches could not be filmed: the critic, the visitor\'s voice and the judge read their code instead of seeing them.');
      s.phase = s.sketched.length ? 'view' : 'pick';
      if (!s.sketched.length) warnings.push('No direction was sketched: the judge picks from the directions as written.');
      return [];
    }
    case 'view':
      if (['critic', 'visitor'].every((r) => check(root, dir, s, r).length)) warnings.push('Nobody scored the sketches: the judge scores them alone.');
      s.phase = 'pick';
      return [];
    case 'pick': {
      if (check(root, dir, s, 'judge').length) return ['The judge has not picked: start the judge again. A concept cannot be built without its pick.'];
      const picked = (readJson(path.join(dir, 'pick.json')).picks ?? []).map((p) => p.idea);
      s.builds = Object.fromEntries(picked.map((k) => [k, { state: 'build', revisions: 0 }]));
      s.phase = 'build';
      return [];
    }
    // Every concept is built, filmed and looked at on its own; the phase moves on when every concept has.
    case 'build':
    case 'revise': {
      const mine = building(s, s.phase);
      for (const k of mine) {
        if (check(root, dir, s, `builder:${k}`).length) {
          if (s.phase === 'build') { warnings.push(`The concept built on ${k} has no page that passes its check: it is left out.`); s.builds[k].state = 'left out'; continue; }
          warnings.push(`The revision of ${k} did not pass its check: the last version stands.`);
        }
        const film = filmFolder(dir, `${conceptDir(k)}/page`, 'full');
        if (film.errors.length) warnings.push(...film.errors.map((x) => `${k}: ${x}`));
        if (!film.frames) {
          warnings.push(`The concept built on ${k} could not be filmed, so nobody looked at it as a stranger and its finish was not checked.`);
          Object.assign(s.builds[k], { state: 'done', ready: false, finish: { pass: false, checked: false, reasons: ['The page could not be filmed, so its finish was not checked.'] } });
        } else {
          s.builds[k].state = 'look';
          s.lineups = { ...(s.lineups ?? {}), [k]: makeLineup(dir, s, k, root) };
        }
      }
      if (!building(s).some((k) => ['look', 'done'].includes(s.builds[k].state))) return ['No concept has a page that passes its check: start the builders again.'];
      s.phase = building(s, 'look').length ? 'look' : 'done';
      return [];
    }
    case 'look': {
      for (const k of building(s, 'look')) {
        const cd = path.join(dir, conceptDir(k));
        const look = readJson(path.join(cd, 'look.json'));
        const b = s.builds[k];
        // Every look is kept, so the next one can see what was asked before.
        writeJson(path.join(cd, 'looks', `look-${b.revisions}.json`), look);
        const finish = !check(root, dir, s, `finish:${k}`).length ? readJson(path.join(cd, 'finish.json')) : null;
        if (finish) { writeJson(path.join(cd, 'looks', `finish-${b.revisions}.json`), finish); rememberUnusable(finish, s.lineups?.[k]); }
        b.finish = finish ? finishGate(finish, s.lineups?.[k]) : { pass: false, checked: false, reasons: ['The finish reviewer did not finish, so the finish was not checked.'] };
        const broken = blockingOf(readJson(path.join(cd, 'film', 'film.json')));
        if ((look?.verdict === 'revise' || broken.length || (finish && !b.finish.pass)) && b.revisions < MAX_REVISIONS) { b.revisions += 1; b.state = 'revise'; } else {
          if (broken.length) warnings.push(`${k}: after ${b.revisions} revisions the film still finds ${broken.length} thing(s) broken; they are listed in its note.`);
          if (!b.finish.pass) warnings.push(`${k} is not ready: ${b.finish.reasons.length} reason(s) from the finish check; they are listed in its note.`);
          b.ready = b.finish.pass && !broken.length;
          b.state = 'done';
        }
      }
      s.phase = building(s, 'revise').length ? 'revise' : 'done';
      return [];
    }
    default: return [`Nothing comes after ${s.phase}: run "close".`];
  }
}

// The note of each concept built, in its own folder.
function writeNotes(dir, s) {
  const pick = readJson(path.join(dir, 'pick.json'));
  for (const p of pick?.picks ?? []) {
    if (!s.builds?.[p.idea] || s.builds[p.idea].state === 'left out') continue;
    const cd = path.join(dir, conceptDir(p.idea));
    const look = readJson(path.join(cd, 'look.json'));
    const sc = (pick.scores ?? []).find((x) => x.direction === p.chosen);
    fs.mkdirSync(cd, { recursive: true });
    fs.writeFileSync(path.join(cd, 'concept.md'), handoff(s, p, { ...(look ?? {}), film: readJson(path.join(cd, 'film', 'film.json')) }, workedIdea(dir, p.idea), sc, s.builds[p.idea]));
  }
}

// When the debate ends: every idea that was not conceded and not left unanswered is still standing, and the judge
// chooses among them. When every idea fell, the judge chooses among all of them and says so.
function toChoose(dir, s) {
  const gone = new Set((s.closed ?? []).filter((c) => /conceded|unanswered/.test(c.why)).map((c) => c.id));
  const all = ideas(dir).map((c) => c.id);
  s.standing = all.filter((id) => !gone.has(id));
  if (!s.standing.length) s.standing = all;
  s.phase = 'choose';
}

// ---- Commands ----

const rootOf = (o) => path.resolve(typeof o.root === 'string' ? o.root : process.cwd());
// The folder a command works on: a sketch (--sketch D3) or a built concept's pages (--concept I3).
const targetOf = (o) => {
  if (o.sketch !== undefined) return /^D\d+$/.test(String(o.sketch)) ? { path: `sketches/${o.sketch}` } : { error: '--sketch: a direction id such as D3' };
  if (o.concept !== undefined) return /^I\d+$/.test(String(o.concept)) ? { path: `${conceptDir(o.concept)}/page` } : { error: '--concept: the id of the idea the concept is built on, such as I3' };
  return { error: 'Say which page: --sketch <D…> or --concept <I…>' };
};

const COMMANDS = {
  init(o) {
    const root = rootOf(o);
    if (o.choose !== undefined && !['person', 'judge'].includes(o.choose)) return { ok: false, errors: ['--choose: person (the person chooses which ideas to build) or judge (the default: the best scored are built)'] };
    let id = today();
    for (let n = 2; fs.existsSync(path.join(studioDir(root), id)); n++) id = `${today()}-${n}`;
    const open = sessions(root).map((x) => ({ x, s: readJson(sessionFile(path.join(studioDir(root), x))) })).find((r) => r.s && r.s.phase !== 'done' && !r.s.closedSession && r.s.study?.kinds && (r.s.version ?? 0) >= VERSION);
    if (open && !o.new) return { ok: false, errors: [`Session ${open.x} is not finished (phase ${open.s.phase}). Ask the person whether to continue it (pass --session ${open.x} to the other commands) or start anew (init --new).`] };
    const wanted = typeof o.reuse === 'string' ? o.reuse : 'latest';
    const found = findStudies(root, id, wanted);
    // The craft scan is never reused when the person asked for a fresh look at what is possible.
    if (o.fresh) for (const k of String(o.fresh === true ? 'all' : o.fresh).split(',')) for (const kind of Object.keys(STUDY)) if (k === 'all' || k === kind) found.kinds[kind] = null;
    const dir = path.join(studioDir(root), id);
    fs.mkdirSync(path.join(dir, 'study'), { recursive: true });
    const s = {
      id, version: VERSION, createdAt: new Date().toISOString(), phase: 'study', round: 0, open: [], pressed: [], closed: [], studyVersions: {},
      url: typeof o.url === 'string' ? o.url : null, goal: typeof o.goal === 'string' ? o.goal : null, focus: typeof o.focus === 'string' ? o.focus : null,
      // Who chooses which ideas are built: the judge (the best scored), unless the person asked to choose.
      chooser: o.choose === 'person' ? 'person' : 'judge',
      study: { kinds: found.kinds, looks: found.looks },
    };
    if (!s.url) {
      for (const from of new Set(Object.values(found.kinds).filter(Boolean).map((v) => v.from))) {
        const prevDir = path.join(studioDir(root), from);
        const prev = readJson(sessionFile(prevDir)) ?? readJson(path.join(prevDir, 'session.json'));
        if (prev?.url) { s.url = prev.url; break; }
      }
    }
    save(dir, s);
    arm({ root, skill: 'studio' });
    const browser = !!findBrowser();
    return {
      ok: true, session: id, dir, url: s.url, browser, chooser: s.chooser,
      reused: Object.fromEntries(Object.entries(found.kinds).filter(([, v]) => v).map(([k, v]) => [k, v.from])),
      toStudy: Object.keys(STUDY).filter((k) => !found.kinds[k]),
      warnings: browser ? [] : ['No Chrome, Edge or Chromium was found: the scouts cannot photograph or measure sites, and the page will be built but not photographed, so nobody looks at it as a stranger. Tell the person before anything is spent.'],
    };
  },

  status(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    return { ok: true, session: s.id, dir, phase: s.phase, round: s.round, next: nextLine(root, dir, s), turns: turnsOf(root, dir, s) };
  },

  brief(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    if (!rolesOf(dir, s).includes(o.role)) return { ok: false, errors: [`${o.role} has no turn in the ${s.phase} phase.`] };
    return { markdown: brief(root, dir, s, o.role) };
  },

  done(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    const errors = check(root, dir, s, o.role);
    return errors.length ? { ok: false, errors } : { ok: true };
  },

  correct(o) {
    const root = rootOf(o);
    const { dir } = load(root, o.session);
    if (typeof o.text !== 'string') return { ok: false, errors: ['Usage: correct --text "<the person\'s words>"'] };
    fs.mkdirSync(path.join(dir, 'study'), { recursive: true });
    fs.appendFileSync(path.join(dir, 'study', 'corrections.md'), `- ${one(o.text)}\n`);
    return { ok: true };
  },

  framings(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    if (typeof o.pick !== 'string') return { ok: false, errors: ['Usage: framings --pick H2,T1'] };
    const f = readJson(path.join(dir, 'frame.json'), {});
    const known = [...(f.questions ?? []), ...(f.contradictions ?? [])].map((x) => x.id);
    const pick = o.pick.split(',').map((x) => x.trim()).filter(Boolean);
    const unknown = pick.filter((x) => !known.includes(x));
    if (unknown.length) return { ok: false, errors: [`Not in the frame: ${unknown.join(', ')}`] };
    s.framingPick = pick;
    save(dir, s);
    return { ok: true, picked: pick };
  },

  show(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    if (o.what === 'study') {
      const files = Object.entries(s.study.kinds).filter(([, v]) => v && v.from === s.id).flatMap(([, v]) => v.files);
      return { markdown: files.map((f) => fs.readFileSync(path.resolve(root, f), 'utf8')).join('\n\n') || 'The whole study was reused.' };
    }
    if (o.what === 'frame') {
      const f = readJson(path.join(dir, 'frame.json'));
      if (!f) return { ok: false, errors: ['No frame yet.'] };
      return { markdown: [`**The ideal result.** ${one(f.ideal)}`, '', '**How might we**', ...f.questions.map((x) => `- ${x.id}: ${one(x.text)}`), '', '**Contradictions**', ...f.contradictions.map((c) => `- ${c.id}: ${one(c.want)}, but then ${one(c.butThen)}`)].join('\n') };
    }
    // The ideas the judge scored, best first: those chosen to build (or, when the person chooses, those they may pick).
    if (o.what === 'ideas' || o.what === 'idea') {
      const c = readJson(path.join(dir, 'idea.json'));
      if (!c) return { ok: false, errors: ['No ideas have been chosen yet.'] };
      const scoreOf = (id) => (c.scores ?? []).find((x) => x.idea === id);
      const rows = [...(c.ideas ?? [])].sort((a, b) => ideaTotal(scoreOf(b.id) ?? {}, !!s.goal) - ideaTotal(scoreOf(a.id) ?? {}, !!s.goal));
      const chosen = s.selected?.length ? s.selected : c.chosen ?? [];
      const L = [s.selected?.length ? `**Being built:** ${s.selected.join(', ')}` : `**The judge's choice:** ${(c.chosen ?? []).join(', ')}${s.chooser === 'person' ? ' (the person may pick other ideas, one to three)' : ''}`, ''];
      for (const w of rows) {
        const sc = scoreOf(w.id);
        L.push(`### ${w.id} · ${one(w.name)}${chosen.includes(w.id) ? ' ✓' : ''}${sc ? ` (score ${ideaTotal(sc, !!s.goal)})` : ''}`, '', one(w.belief), '', ...w.pillars.map((p) => `- ${one(p)}`), '', `*${one(w.tagline)}*`, '');
      }
      return { markdown: L.join('\n') };
    }
    if (o.what === 'pick') {
      const p = readJson(path.join(dir, 'pick.json'));
      if (!p) return { ok: false, errors: ['No pick yet.'] };
      return { markdown: (p.picks ?? []).map((x) => `**${x.idea} · ${one(x.concept?.name)}**: ${one(x.concept?.tagline)}\n\nWhat a visitor should feel: ${one(x.concept?.feeling)}`).join('\n\n') };
    }
    return { ok: false, errors: ['Usage: show --what study|frame|ideas|pick'] };
  },

  // The person's choice of which ideas to build (one to three of those still standing), or the judge's (--judge).
  select(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    const c = readJson(path.join(dir, 'idea.json'));
    if (s.phase !== 'choose' || !c) return { ok: false, errors: ['Ideas are selected after the judge has scored them, in the choose phase.'] };
    if (o.judge) { s.selected = c.chosen; save(dir, s); return { ok: true, selected: s.selected, by: 'judge' }; }
    if (typeof o.ideas !== 'string') return { ok: false, errors: ['Usage: select --ideas I2,I5 (one to three ideas still standing), or select --judge'] };
    const pick = [...new Set(o.ideas.split(',').map((x) => x.trim()).filter(Boolean))];
    const bad = pick.filter((id) => !(s.standing ?? []).includes(id) || !(c.ideas ?? []).some((x) => x.id === id));
    if (!pick.length || pick.length > MAX_CONCEPTS) return { ok: false, errors: [`Choose one to ${MAX_CONCEPTS} ideas.`] };
    if (bad.length) return { ok: false, errors: [`Not among the ideas still standing: ${bad.join(', ')} (${(s.standing ?? []).join(', ')})`] };
    s.selected = pick;
    save(dir, s);
    return { ok: true, selected: pick, by: 'person' };
  },

  asset(o) {
    const root = rootOf(o);
    const { dir } = load(root, o.session);
    if (typeof o.from !== 'string') return { ok: false, errors: ['Usage: asset --from "<path under the project>" (--sketch <D…> | --concept <I…>) [--as <name>]'] };
    const from = path.resolve(root, o.from);
    if (!from.startsWith(root + path.sep) || !fs.existsSync(from) || !fs.statSync(from).isFile()) return { ok: false, errors: [`${o.from} is not a file under the project`] };
    if (/[\\/]\.(env|git)\b|[\\/]kb[\\/]/i.test(from)) return { ok: false, errors: ['That file may not be copied into a page.'] };
    const folder = targetOf(o);
    if (folder.error) return { ok: false, errors: [folder.error] };
    const name = (typeof o.as === 'string' ? o.as : path.basename(from)).replace(/[^a-z0-9._-]+/gi, '-');
    const to = path.join(dir, folder.path, 'assets', name);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    return { ok: true, src: `assets/${name}` };
  },

  look(o) {
    const root = rootOf(o);
    const { dir } = load(root, o.session);
    if (typeof o.url !== 'string' || !/^https?:\/\//.test(o.url)) return { ok: false, errors: ['Usage: look --url https://…'] };
    const r = lookAt(dir, o.url);
    return { ok: !r.errors?.length || !!Object.keys(r.files ?? {}).length, ...r };
  },

  probe(o) {
    rootOf(o);
    if (typeof o.url !== 'string' || !/^https?:\/\//.test(o.url)) return { ok: false, errors: ['Usage: probe --url https://…'] };
    const browser = findBrowser();
    if (!browser) return { ok: false, errors: ['No Chrome, Edge or Chromium was found: what a page is built with cannot be measured. Say so, and read the makers\' notes instead.'] };
    try { return { ok: true, url: o.url, ...detectTech(dumpUrl(browser, o.url)), note: 'A library bundled without a trace is not seen: add what the makers\' notes or credits say.' }; } catch (err) { return { ok: false, errors: [err.message] }; }
  },

  // Films a sketch (--sketch D3) or a built concept (--concept I3), and says what it found broken.
  film(o) {
    const root = rootOf(o);
    const { dir } = load(root, o.session);
    const folder = targetOf(o);
    if (folder.error) return { ok: false, errors: [folder.error] };
    const errors = pageErrors(dir, folder.path);
    if (errors.length) return { ok: false, errors };
    const r = filmFolder(dir, folder.path, o.sketch ? 'sketch' : 'full');
    return { ok: !r.errors.length, frames: r.frames, folder: r.film ? path.dirname(r.film) : null, broken: r.blocking, errors: r.errors, next: r.blocking.length ? 'Fix what is broken, film again, and look at every picture.' : 'Look at every picture of the film.' };
  },
  shoot(o) { return COMMANDS.film(o); },

  next(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    const waiting = turnsOf(root, dir, s).filter((t) => !t.done);
    const from = { phase: s.phase, round: s.round };
    const warnings = [];
    if (waiting.length && !o.force) return { ok: false, errors: [`${waiting.map((t) => t.name).join(', ')} ${waiting.length > 1 ? 'have' : 'has'} not finished: ${waiting.map((t) => `${t.role}: ${check(root, dir, s, t.role)[0]}`).join('; ')}. Start ${waiting.length > 1 ? 'them' : 'it'} again, or pass --force to go on without.`] };
    const errors = advance(root, dir, s, o, warnings);
    if (errors.length) return { ok: false, errors };
    if (s.phase === 'done') writeNotes(dir, s);
    s.log = [...(s.log ?? []), { from, to: { phase: s.phase, round: s.round }, at: new Date().toISOString(), forced: !!(o.force && waiting.length), left: waiting.map((t) => t.role) }];
    save(dir, s);
    return { ok: true, from: from.phase, to: s.phase, round: s.round, warnings, next: nextLine(root, dir, s) };
  },

  // The record of the session (the frame, every concept, the debate, the rulings), as a page and, with a browser, a
  // PDF. Written only when the person asks for it.
  render(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    const html = path.join(dir, 'record.html');
    fs.writeFileSync(html, record(root, dir, s));
    const browser = findBrowser();
    if (!browser) return { ok: true, html, pdf: null, warnings: ['No browser: the record is written as HTML only.'] };
    const pdf = path.join(dir, 'record.pdf');
    try { printPdf(browser, html, pdf); return { ok: true, html, pdf }; } catch (err) { return { ok: true, html, pdf: null, warnings: [err.message] }; }
  },

  // A rule the person gave that reaches past this concept: kept in the shared knowledge bank, where every skill of the
  // plugin reads it.
  note(o) {
    const root = rootOf(o);
    if (!NOTE_KINDS.includes(o.type) || typeof o.title !== 'string' || typeof o.value !== 'string') return { ok: false, errors: [`Usage: note --type ${NOTE_KINDS.join('|')} --title "<a few words>" --value "<the person's words>" [--scope design]`] };
    const name = readJson(path.join(root, '.project-health', 'kb', 'facts.json'), { facts: [] }).facts?.find((f) => f.key === 'brand.name')?.value ?? path.basename(root);
    const r = addNote(root, { kind: o.type, title: o.title, detail: o.value, scope: typeof o.scope === 'string' ? o.scope : undefined, by: 'studio', name });
    return r.errors.length ? { ok: false, errors: r.errors } : { ok: true, id: r.note.id };
  },

  close(o) {
    const root = rootOf(o);
    const { s, dir } = load(root, o.session);
    if (s.phase !== 'done' && !o.abandon) return { ok: false, errors: [`The session is in the ${s.phase} phase. Finish it, or pass --abandon.`] };
    s.closed_at = new Date().toISOString();
    s.closedSession = true;
    if (o.abandon) s.abandoned = true;
    save(dir, s);
    disarm({ root });
    const pick = readJson(path.join(dir, 'pick.json'));
    const core = readJson(path.join(dir, 'idea.json'));
    const rulings = Object.fromEntries(RULINGS.map((r) => [r, (core?.rulings ?? []).filter((x) => x.ruling === r).length]));
    // One entry per concept built, best scored first as the judge saw its sketch.
    const concepts = (pick?.picks ?? []).filter((p) => s.builds?.[p.idea] && s.builds[p.idea].state !== 'left out').map((p) => {
      const cd = path.join(dir, conceptDir(p.idea));
      const look = readJson(path.join(cd, 'look.json'));
      const w = workedIdea(dir, p.idea);
      const sc = (pick.scores ?? []).find((x) => x.direction === p.chosen);
      const frames = fs.existsSync(path.join(cd, 'film')) ? fs.readdirSync(path.join(cd, 'film')).filter((f) => /\.(jpg|png)$/.test(f)).length : 0;
      return {
        idea: w ? { id: p.idea, name: w.name, belief: w.belief, pillars: w.pillars, tagline: w.tagline } : { id: p.idea },
        concept: { direction: p.chosen, name: p.concept?.name, tagline: p.concept?.tagline },
        page: fs.existsSync(path.join(cd, 'page', 'index.html')) ? path.join(cd, 'page', 'index.html') : null,
        handoff: fs.existsSync(path.join(cd, 'concept.md')) ? path.join(cd, 'concept.md') : null,
        film: frames ? { folder: path.join(cd, 'film'), frames } : null,
        stillBroken: blockingOf(readJson(path.join(cd, 'film', 'film.json'))),
        look: look ? { verdict: look.verdict, business: look.saw?.business, idea: look.saw?.idea, feeling: look.saw?.feeling, motion: look.saw?.motion, scores: look.scores ? { ...look.scores, total: total(look.scores, !!s.goal) } : null } : null,
        goal: s.goal ? { idea: w?.goal ?? null, direction: p.goal ?? null, stranger: look?.goal ?? null } : null,
        pickScore: sc ? { ...sc, total: total(sc, !!s.goal) } : null,
        revisions: s.builds[p.idea].revisions,
        ready: s.builds[p.idea].ready === true,
        finish: s.builds[p.idea].finish ?? null,
      };
    }).sort((a, b) => Number(b.ready) - Number(a.ready) || (b.pickScore?.total ?? 0) - (a.pickScore?.total ?? 0));
    return {
      ok: true,
      concepts,
      chosenBy: s.chooser === 'person' ? 'the person' : 'the judge',
      whatItIs: WHAT_IT_IS,
      goal: s.goal ?? null,
      sketches: (s.sketched ?? []).length,
      leftOut: (s.log ?? []).flatMap((l) => l.left ?? []),
      ideas: ideas(dir).length,
      directions: Object.keys(s.directions ?? {}).length,
      rounds: s.round,
      rulings,
      studied: Object.fromEntries(Object.entries(s.study.kinds).map(([k, v]) => [k, v ? (v.from === s.id ? 'new' : `reused from ${v.from}`) : 'missing'])),
      record: 'Everything the debate said is in the session folder. "render" writes it as a document and a PDF, when the person asks.',
    };
  },
};

// ---- Entry ----

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT) {
  const [cmd, ...rest] = process.argv.slice(2);
  const o = args(rest);
  if (!COMMANDS[cmd]) {
    console.log(JSON.stringify({ ok: false, errors: [`Commands: ${Object.keys(COMMANDS).join(', ')}`] }));
    process.exit(1);
  }
  try {
    const r = COMMANDS[cmd](o);
    if (r.markdown !== undefined) console.log(r.markdown);
    else console.log(JSON.stringify(r, null, 2));
    process.exit(r.ok === false ? 1 : 0);
  } catch (err) {
    console.log(JSON.stringify({ ok: false, errors: [err.message] }));
    process.exit(1);
  }
}

export { COMMANDS };
