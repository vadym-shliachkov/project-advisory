import { esc, rich, readerText, page, countChips, tag, stamp } from './html.mjs';
import { labelOf as kindLabel } from './paths.mjs';

// ---- The decision brief ----
// Two forms. Printed (brief.pdf), it is a short report of ideas for someone who decides many things a day: each
// survivor as what it is and what it could give, the bold ideas in a sentence, the rest named in one line. On the
// session's site, its first page keeps the decision rows (first step, what to expect, when to drop it, what it needs
// from you) and an analysis of every killed idea, each linked to the idea's own page.

const row = (label, html) => (html ? `<div><dt>${esc(label)}</dt><dd>${html}</dd></div>` : '');
const list = (items) => (items?.length ? `<ul>${items.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>` : '');

// Whose session this is: the council's, the venture board's or the invention lab's.
export const labelOf = (model) => kindLabel(model.session.kind ?? 'council');
// What the brief calls an idea of its session.
const unitOf = (model) => ({ venture: 'bet', lab: 'invention' })[model.session.kind] ?? 'idea';

// In the brief a survivor is "idea 3", its number in the list; any other idea is named by its title.
export function namer(model) {
  const numberOf = new Map(model.survivors.map((idea, i) => [idea.thread, i + 1]));
  const unit = unitOf(model);
  return (text) => readerText(text, (id) => (numberOf.has(id) ? `${unit} ${numberOf.get(id)}` : model.ideas.find((i) => i.thread === id) ? `“${model.ideas.find((i) => i.thread === id).title}”` : null));
}

export const ideaTags = (idea) => `${idea.scale ? tag(idea.scale, `scale-${idea.scale}`) : ''}${idea.novelty === 'fresh' ? tag('fresh', 'fresh') : ''}${idea.invention?.newTo ? tag(`new to the ${idea.invention.newTo === 'here' ? 'thing only' : idea.invention.newTo}`, `new-${idea.invention.newTo}`) : ''}${idea.strength ? tag(`${idea.strength} support`, idea.strength) : ''}${idea.effort ? tag(`${idea.effort} effort`) : ''}`;

// The analysis of a killed idea, or the judge's cause of death when the writer gave none (an older session). For a
// bet the sentence above it already says what it was, and what would make it worth trying says whether it could return.
export function killedRows(idea, analysis, plain, { bet = false } = {}) {
  if (!analysis) return row('Why it fell', `<p>${rich(plain(idea.ruling.causeOfDeath))}</p>`);
  return [
    bet ? '' : row('What it was', `<p>${rich(analysis.what)}</p>`),
    row('Its strongest point', `<p>${rich(analysis.strongestPoint)}</p>`),
    row('Killed by', `<p>${rich(analysis.killedBy)}</p>`),
    bet ? '' : row('Could it return', `<p>${rich(analysis.couldReturn)}</p>`),
  ].join('');
}

// `ideaHref` links each idea to its own page (on the session's site); without it the titles are plain text.
export function briefSections({ model, suggestions, ideaHref = null, more = '' }) {
  const plain = namer(model);
  const noOfId = new Map(model.survivors.map((idea, i) => [idea.id, i + 1]));
  const titleOf = (idea) => (ideaHref ? `<a class="idea-link" href="${esc(ideaHref(idea))}">${esc(plain(idea.title))}</a>` : `<b>${esc(plain(idea.title))}</b>`);
  const written = new Map((suggestions.survivors ?? []).map((s) => [s.idea, s]));
  const dead = new Map((suggestions.killed ?? []).map((k) => [k.idea, k]));
  const betText = new Map((suggestions.bets ?? []).map((b) => [b.idea, b]));
  const head = (idea, n = null) => `<p class="b-head">${n ? `<span class="b-no">${n}</span>` : ''}<span class="b-title">${titleOf(idea)} ${stamp(idea.verdict)}</span></p>\n<p class="tags">${ideaTags(idea)}</p>`;

  const plan = (suggestions.plan ?? []).filter((p) => p.ideas.some((id) => noOfId.has(id)));
  const steps = plan.map((p) => `<li>${rich(plain(p.text))} <span class="refs">${p.ideas.filter((id) => noOfId.has(id)).map((id) => noOfId.get(id)).sort((a, b) => a - b).map((n) => `${unitOf(model)} ${n}`).join(', ')}</span></li>`);
  const glance = `<section class="glance b-glance">
<p class="eyebrow">The goal</p>
<p class="goal">${esc(model.session.goal)}</p>
<p class="verdict">${rich(suggestions.summary)}</p>
${countChips(model)}
${steps.length ? `<div class="start"><h2>Where to start</h2><ol>${steps.join('')}</ol></div>` : ''}
</section>`;

  const n = model.survivors.length;
  const unit = unitOf(model);
  const heading = { venture: 'The bets worth a first step', lab: 'The inventions that survived' }[model.session.kind] ?? 'The ideas that survived';
  const order = model.session.kind === 'lab' ? 'remakes first, then new things built from it, then new capabilities inside it' : 'new things first, then remakes, additions and adjustments';
  const survivors = `<section class="b-part"><h2>${heading}</h2>
${n ? `<p class="lead">${n === 1 ? `The one ${unit}` : `All ${n} ${unit}s`} that survived the debate, none ranked above another: ${order}. Each is a test to run, not a result.</p>
${model.survivors.map((idea, i) => {
    const s = written.get(idea.id) ?? {};
    const fromYou = s.fromYou === undefined ? '' : s.fromYou.length ? list(s.fromYou) : '<p>Nothing beyond the go-ahead.</p>';
    return `<article class="b-idea" id="b-${esc(idea.id)}">
${head(idea, i + 1)}
${s.sentence ? `<p class="b-lede">${rich(s.sentence)}</p>` : ''}
<dl class="decide b-facts">${row('First step', s.firstStep ? `<p>${rich(s.firstStep)}</p>` : '')}${row('Smallest prototype', s.prototype ? `<p>${rich(s.prototype)}</p>` : '')}${s.upside ? '' : row('Expect', s.expected ? `<p>${rich(s.expected)}</p>` : '')}${row('If it works', s.upside ? `<p>${rich(s.upside)}</p>` : '')}${row('Drop it if', s.killCondition ? `<p>${rich(s.killCondition)}</p>` : '')}${row('Needs from you', fromYou)}</dl>
</article>`;
  }).join('\n')}` : `<p class="lead">No ${unit} survived this session. What fell, and why, is below.</p>`}
</section>`;

  const betsList = model.bets ?? [];
  const lab = Boolean(model.session.kind) && model.session.kind !== 'council';
  const bets = betsList.length ? `<section class="b-part"><h2>${lab ? `Bets the ${labelOf(model).toLowerCase()} could not prove` : 'Bold ideas the council could not prove'}</h2>
<p class="lead">Each reaches beyond what the business does today. A bet often falls for want of evidence that only trying it would give.</p>
${betsList.map((idea) => {
    const b = betText.get(idea.id);
    // What would make an undecided bet worth trying already says what would decide it; the judge's line is the fallback.
    const fate = idea.verdict === 'killed' ? killedRows(idea, dead.get(idea.id), plain, { bet: Boolean(b) }) : b ? '' : row('What would decide it', `<p>${rich(plain(idea.ruling.wouldDecide))}</p>`);
    return `<article class="b-idea b-other">
${head(idea)}
${b ? `<p class="b-lede">${rich(b.sentence)}</p>` : ''}
<dl class="decide b-facts">${b ? row('Worth trying if', `<p>${rich(b.worthIt)}</p>`) : ''}${fate}</dl>
</article>`;
  }).join('\n')}
</section>` : '';

  const undecided = model.undecided.filter((i) => !betsList.includes(i));
  const open = undecided.length ? `<section class="b-part"><h2>${lab ? 'Not now' : 'Undecided'}</h2>
<p class="lead">The debate could not settle these: each turns on something nobody present could know.</p>
${undecided.map((idea) => `<article class="b-idea b-other">
${head(idea)}
<p class="b-lede">${rich(plain(idea.hypothesis.change))}</p>
<dl class="decide b-facts">${row('What would decide it', `<p>${rich(plain(idea.ruling.wouldDecide))}</p>`)}</dl>
</article>`).join('\n')}
</section>` : '';

  const killed = model.killed.filter((i) => !betsList.includes(i));
  const graves = killed.length ? `<section class="b-part"><h2>Killed</h2>
<p class="lead">Every other ${unit} the ${model.session.kind === 'lab' ? 'lab' : model.session.kind === 'venture' ? 'venture board' : 'council'} looked at and turned down, with the best that could be said for it.</p>
${killed.map((idea) => `<article class="b-idea b-other">
${head(idea)}
<dl class="decide b-facts">${killedRows(idea, dead.get(idea.id), plain)}</dl>
</article>`).join('\n')}
</section>` : '';

  const questions = suggestions.questions ?? [];
  const asks = questions.length ? `<section class="b-part" id="questions"><h2>Questions only you can answer</h2>
<p class="lead">Nobody in the session could answer these. An answer lets the next session take the idea up again.</p>
<ol class="questions">${questions.map((q) => `<li>${rich(q.text)}</li>`).join('')}</ol></section>` : '';
  return [glance, survivors, bets, open, graves, asks, more].filter(Boolean).join('\n');
}

// ---- The brief as printed: a short report of ideas ----
// For someone who makes many decisions a day and will not read twenty pages: each idea that survived as its title,
// one sentence on what it is and what it could give the business if it works. The bold ideas that could not be proven
// get a sentence each; everything else the council turned down is named in one line. The case for each idea, how to
// test it and why the others fell are in the main document and on the session's pages.
export function shortBriefSections({ model, suggestions }) {
  const plain = namer(model);
  const unit = unitOf(model);
  const written = new Map((suggestions.survivors ?? []).map((s) => [s.idea, s]));
  const betText = new Map((suggestions.bets ?? []).map((b) => [b.idea, b]));
  const mainFile = { venture: 'bets.pdf', lab: 'inventions.pdf' }[model.session.kind] ?? 'suggestions.pdf';

  const glance = `<section class="glance b-glance">
<p class="eyebrow">The goal</p>
<p class="goal">${esc(model.session.goal)}</p>
<p class="verdict">${rich(suggestions.summary)}</p>
${countChips(model)}
</section>`;

  const n = model.survivors.length;
  const heading = { venture: 'The bets worth a first step', lab: 'The inventions that survived' }[model.session.kind] ?? 'The ideas that survived';
  const survivors = `<section class="b-part"><h2>${heading}</h2>
${n ? `<p class="lead">What each ${unit} is and what it could give you if it works. None is ranked above another; each is a test to run, not a result.</p>
<ol class="r-list">
${model.survivors.map((idea, i) => {
    const s = written.get(idea.id) ?? {};
    const gain = s.upside ?? s.expected;
    return `<li class="r-idea" id="b-${esc(idea.id)}">
<p class="b-head"><span class="b-no">${i + 1}</span><span class="b-title"><b>${esc(plain(idea.title))}</b> ${stamp(idea.verdict)}</span></p>
${s.sentence ? `<p class="r-what">${rich(s.sentence)}</p>` : ''}
${gain ? `<p class="r-gain"><span class="r-label">What it could give you</span> ${rich(gain)}</p>` : ''}
</li>`;
  }).join('\n')}
</ol>` : `<p class="lead">No ${unit} survived this session.</p>`}
</section>`;

  const lab = Boolean(model.session.kind) && model.session.kind !== 'council';
  const betsList = model.bets ?? [];
  const bets = betsList.length ? `<section class="b-part"><h2>${lab ? `Bets the ${labelOf(model).toLowerCase()} could not prove` : 'Bold ideas the council could not prove'}</h2>
<p class="lead">Each reaches beyond what the business does today and could not be proven from where it stands.</p>
<ul class="r-list r-bets">
${betsList.map((idea) => {
    const b = betText.get(idea.id);
    return `<li><b>${esc(plain(idea.title))}</b>${b ? `: ${rich(b.sentence)}` : ''}</li>`;
  }).join('\n')}
</ul>
</section>` : '';

  const rest = [...model.undecided, ...model.killed].filter((i) => !betsList.includes(i));
  const others = rest.length ? `<section class="b-part r-rest"><h2>Also looked at</h2>
<p>${rest.length === 1 ? `One other ${unit} was` : `${rest.length} other ${unit}s were`} turned down or left open: ${rest.map((idea) => `<span class="r-other">${esc(plain(idea.title))}</span>`).join('; ')}. Why each fell is in <b>${mainFile}</b>.</p>
</section>` : '';

  const questions = suggestions.questions ?? [];
  const asks = questions.length ? `<section class="b-part" id="questions"><h2>Questions only you can answer</h2>
<ol class="questions">${questions.map((q) => `<li>${rich(q.text)}</li>`).join('')}</ol></section>` : '';

  const more = `<p class="r-more">The full case for each ${unit} (why it should work, how to test it, what it needs from you) is in <b>${mainFile}</b>${model.session.kind === 'venture' ? '' : ', the debate in <b>discussion.pdf</b>'}, and all of it as linked pages in <b>site/index.html</b>.</p>`;
  return [glance, survivors, bets, others, asks, more].filter(Boolean).join('\n');
}

export function buildBriefHtml({ model, suggestions }) {
  return page({ title: `${labelOf(model)} · Decision brief`, kind: 'decision-brief', model, body: shortBriefSections({ model, suggestions }) });
}
