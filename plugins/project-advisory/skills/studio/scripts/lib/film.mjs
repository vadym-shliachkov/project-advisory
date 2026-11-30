#!/usr/bin/env node
// Films a page the way a visitor meets it, so nobody judges motion from a still: the first screen at several moments
// after it loads, then the page scrolled by real scroll gestures (a frame while it is still moving and one when it has
// settled), on a desktop and on a true 390-pixel phone, and once more for a visitor who asked for less motion. At every
// stop it checks what a visitor would trip over: a page that scrolls sideways, a link or heading covered by something
// else, text over text, text cut off, script errors. It also counts the frames that took too long while scrolling.
//
// The browser is driven through the DevTools protocol (Node 22 has WebSocket built in), so nothing is installed.
// Rendering is software in a headless browser: frame times say where a page stalls badly, not how fast a phone runs it.
//
//   node film.mjs --page <path to index.html> --out <folder> [--mode full|sketch]
//
// Prints JSON: { ok, film: <film.json path>, views, blocking, errors }.
import fs from 'node:fs';
import os from 'node:os';
import zlib from 'node:zlib';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

export const VIEWS = {
  desktop: { width: 1440, height: 900, mobile: false },
  phone: { width: 390, height: 844, mobile: true },
};

// How much of a page is filmed: the whole page, or a sketch's first screen and its first scroll.
export const MODES = {
  full: { times: [200, 900, 1800, 3500], steps: 24, moving: 4, phoneTimes: [400, 2500], phoneSteps: 24, phoneMoving: 2, long: true },
  sketch: { times: [300, 1300, 3200], steps: 3, moving: 2, phoneTimes: [1500], phoneSteps: 2, phoneMoving: 0, long: false, screens: true },
};

// What makes a page not ready, whatever anyone thinks of its design.
export const BLOCKING = ['overflow', 'covered', 'unreadable', 'collision', 'blank', 'tiny'];

// The checks run in the page at each stop. An element (or an ancestor) marked data-film-ok is left out: the builder
// marks a layering that is meant (a word set over another on purpose), and says so.
const QA = `(() => {
  const W = innerWidth, H = innerHeight;
  const out = [];
  const okd = (el) => !!(el.closest && el.closest('[data-film-ok]'));
  const shown = (el) => {
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const st = getComputedStyle(p);
      if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity < 0.2) return false;
    }
    return true;
  };
  const words = (el) => String(el.innerText || el.getAttribute('aria-label') || el.getAttribute('alt') || el.value || '').replace(/\\s+/g, ' ').trim();
  const name = (el) => {
    if (!el || !el.tagName) return 'something';
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls;
  };
  const pinned = (el) => { for (let p = el; p && p !== document.documentElement; p = p.parentElement) { const pos = getComputedStyle(p).position; if (pos === 'fixed' || pos === 'sticky') return true; } return false; };
  const inView = (r) => r.width > 3 && r.height > 3 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W;

  // The page scrolls sideways.
  const sw = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
  if (sw > W + 2) {
    let wide = null;
    for (const el of document.body.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.right > W + 2 && r.width > 0 && getComputedStyle(el).position !== 'fixed' && (!wide || r.right > wide.r)) wide = { el, r: r.right }; }
    out.push({ kind: 'overflow', what: 'The page is ' + sw + ' px wide in a ' + W + ' px window, so it scrolls sideways' + (wide ? ' (widest: ' + name(wide.el) + ')' : '') + '.' });
  }

  // The part of an element a visitor can see: its box cut by every ancestor that clips (a scrolled panel, a frame), and
  // whether an ancestor other than the page itself does the cutting.
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    let L = r.left, T = r.top, R = r.right, B = r.bottom, inner = false;
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const st = getComputedStyle(p);
      if (st.overflowX === 'visible' && st.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect();
      L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom);
      if (p !== document.body) inner = true;
    }
    L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, W); B = Math.min(B, H);
    return { left: L, top: T, right: R, bottom: B, width: Math.max(0, R - L), height: Math.max(0, B - T), inner, box: r };
  };
  // Whether the element itself is what a visitor sees at a point (not something drawn over it).
  const onTop = (el, x, y) => { const top = document.elementFromPoint(x, y); return !!top && (top === el || el.contains(top) || top.contains(el)); };

  // What a visitor presses, covered by something that takes the click.
  const targets = [...document.querySelectorAll('a, button, input, textarea, select, label, [role=button]')]
    .filter((el) => !okd(el) && !el.closest('svg') && words(el) && shown(el) && inView(visible(el)));
  for (const el of targets) {
    const v = visible(el);
    const y = v.top + Math.min(v.height / 2, 14);
    const xs = [v.left + Math.min(10, v.width / 4), v.left + v.width / 2, v.right - Math.min(10, v.width / 4)];
    let hits = 0, by = null;
    for (const x of xs) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const top = document.elementFromPoint(x, y);
      if (!top || top === el || el.contains(top) || top.contains(el) || okd(top)) continue;
      // Content passing under a pinned header while the page scrolls is meant.
      if (pinned(top) && !pinned(el)) continue;
      hits++; by = top;
    }
    if (hits >= 2) out.push({ kind: 'covered', what: '"' + words(el).slice(0, 60) + '" (' + name(el) + ') is covered by ' + name(by) + ', which takes its clicks.' });
  }

  // Text a visitor can see: cut off by its box, running off the screen, too small.
  const leaves = [];
  const skipped = { hidden: 0, under: 0 };
  for (const el of document.body.querySelectorAll('*')) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|CANVAS)$/i.test(el.tagName) || el.closest('svg') || okd(el)) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (!own || !shown(el)) continue;
    const v = visible(el);
    if (!inView(v)) { skipped.hidden++; continue; }
    // Text hidden under something opaque is not seen; text in a clipped panel is seen only where the panel shows it.
    if (!onTop(el, v.left + v.width / 2, v.top + Math.min(v.height / 2, 12))) { skipped.under++; continue; }
    const st = getComputedStyle(el);
    const size = parseFloat(st.fontSize) || 16;
    leaves.push({ el, r: v, size });
    if (/hidden|clip/.test(st.overflow + st.overflowX) && el.scrollWidth > el.clientWidth + 2 && st.textOverflow !== 'ellipsis') out.push({ kind: 'clipped', what: '"' + words(el).slice(0, 60) + '" (' + name(el) + ') is cut off by its box.' });
    if (!pinned(el) && !v.inner && (v.box.left < -2 || v.box.right > W + 2)) out.push({ kind: 'clipped', what: '"' + words(el).slice(0, 60) + '" (' + name(el) + ') runs off the screen.' });
    if (size < 12) out.push({ kind: 'tiny', what: '"' + words(el).slice(0, 40) + '" (' + name(el) + ') is set at ' + size + ' px.' });
  }

  // Two readable texts on top of each other.
  const solid = leaves.filter((l) => l.size >= 13 && +getComputedStyle(l.el).opacity >= 0.6).slice(0, 400);
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = solid[i], b = solid[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
    const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w <= 0 || h <= 0) continue;
    const share = (w * h) / Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
    if (share > 0.3) out.push({ kind: 'collision', what: '"' + words(a.el).slice(0, 40) + '" (' + name(a.el) + ') and "' + words(b.el).slice(0, 40) + '" (' + name(b.el) + ') are drawn over each other.' });
  }

  // The lines of readable text on screen, with their colour, for the check of the ground behind them.
  const texts = [];
  // Under a blend mode the colour drawn is not the colour set: such text is left to the eye.
  const blended = (el) => { for (let p = el; p && p !== document.documentElement; p = p.parentElement) if (getComputedStyle(p).mixBlendMode !== 'normal') return true; return false; };
  for (const l of leaves) {
    if (texts.length >= 250) break;
    if (blended(l.el)) continue;
    const st = getComputedStyle(l.el);
    const fill = st.webkitTextFillColor && st.webkitTextFillColor !== st.color ? st.webkitTextFillColor : st.color;
    const m = fill.match(/rgba?\\(([\\d.]+),\\s*([\\d.]+),\\s*([\\d.]+)(?:,\\s*([\\d.]+))?/);
    if (!m || (m[4] !== undefined && +m[4] < 0.5)) continue;
    const range = document.createRange();
    range.selectNodeContents(l.el);
    // Each line of the text, cut to the part a visitor can see.
    const c = l.r;
    const rects = [...range.getClientRects()].slice(0, 6)
      .map((r) => { const x0 = Math.max(r.left, c.left), y0 = Math.max(r.top, c.top), x1 = Math.min(r.right, c.right), y1 = Math.min(r.bottom, c.bottom); return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) }; })
      .filter((r) => r.w > 4 && r.h > 4).slice(0, 4);
    if (rects.length) texts.push({ words: words(l.el).slice(0, 60), name: name(l.el), size: l.size, color: [+m[1], +m[2], +m[3]], rects });
  }

  // Where the page scrolls: the window, or the one inner box that holds the page.
  let scroller = null;
  if (document.documentElement.scrollHeight <= H + 2) {
    for (const el of document.body.querySelectorAll('*')) { const st = getComputedStyle(el); if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 50 && el.clientHeight > H * 0.6 && (!scroller || el.scrollHeight > scroller.scrollHeight)) scroller = el; }
  }
  window.__filmScroller = scroller;
  const pos = scroller ? scroller.scrollTop : scrollY;
  const text = (document.body ? document.body.innerText : '').trim().length;
  // How much of the window the largest section of the page fills. Under three quarters, the frame is caught at a seam
  // between two sections, a moment no visitor stops on. The sections are the children of the body, or of the one box
  // that holds nearly all of the page (a main, a wrapper); what is fixed to the window is not a section.
  const total = scroller ? scroller.scrollHeight : document.documentElement.scrollHeight;
  const blocks = (p) => [...p.children].filter((el) => { const st = getComputedStyle(el); return st.position !== 'fixed' && st.display !== 'none' && el.getBoundingClientRect().height > 0; });
  let level = scroller || document.body;
  for (let i = 0; level && i < 6; i++) {
    const main = blocks(level).find((el) => el.getBoundingClientRect().height >= total * 0.8);
    if (!main) break;
    level = main;
  }
  const seen = level ? blocks(level).map((el) => { const b = el.getBoundingClientRect(); return Math.min(b.bottom, H) - Math.max(b.top, 0); }) : [];
  const fill = Math.round((Math.max(0, ...seen) / H) * 100) / 100;
  return { issues: out, texts, leaves: leaves.length, skipped, scrollY: Math.round(pos), docHeight: total, fill, text, canvases: document.querySelectorAll('canvas').length };
})()`;

// Text made invisible for one picture, so the picture shows the ground behind it. Animations are held meanwhile.
// Only the glyphs are made invisible (their fill), never the colour: backgrounds and borders drawn in currentColor stay.
const HIDE_TEXT = `(() => { const s = document.createElement('style'); s.id = '__film_hide'; s.textContent = '*, *::before, *::after { -webkit-text-fill-color: transparent !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; text-decoration-color: transparent !important; caret-color: transparent !important; transition: none !important; }'; document.head.appendChild(s); window.__filmAnims = document.getAnimations ? document.getAnimations().filter((a) => a.playState === 'running') : []; window.__filmAnims.forEach((a) => a.pause()); return true; })()`;
const SHOW_TEXT = `(() => { const s = document.getElementById('__film_hide'); if (s) s.remove(); (window.__filmAnims || []).forEach((a) => { try { a.play(); } catch (e) {} }); return true; })()`;

// ---- Reading the picture of the ground ----

// Decodes a PNG the browser wrote (8 bits a channel, RGB or RGBA, not interlaced) to { width, height, at(x, y) }.
export function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let p = 8, width = 0, height = 0, type = 0, depth = 0, interlace = 0;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p);
    const kind = buf.toString('latin1', p + 4, p + 8);
    const data = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); depth = data[8]; type = data[9]; interlace = data[12]; }
    else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    p += 12 + len;
  }
  if (depth !== 8 || interlace || ![2, 6].includes(type)) throw new Error('a PNG of a kind this reader does not handle');
  const bpp = type === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const out = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[out + x - bpp] : 0;
      const b = y ? px[out - stride + x] : 0;
      const c = x >= bpp && y ? px[out - stride + x - bpp] : 0;
      const v = raw[src + x];
      let r;
      if (f === 0) r = v;
      else if (f === 1) r = v + a;
      else if (f === 2) r = v + b;
      else if (f === 3) r = v + ((a + b) >> 1);
      else { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[out + x] = r & 255;
    }
  }
  return { width, height, at: (x, y) => { const i = y * stride + x * bpp; return [px[i], px[i + 1], px[i + 2]]; } };
}

const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// For each line of text, the share of the ground behind it that is too close to the text's own colour to read on.
// A line whose ground is mostly fine but crosses an edge into a ground like itself is what this finds.
export function unreadable(texts, ground, { below = 2, share = 0.3 } = {}) {
  const out = [];
  for (const t of texts) {
    let n = 0, bad = 0;
    for (const r of t.rects) {
      const step = Math.max(1, Math.floor(Math.min(r.w, r.h) / 8));
      for (let y = r.y; y < Math.min(r.y + r.h, ground.height); y += step) for (let x = r.x; x < Math.min(r.x + r.w, ground.width); x += step) { n++; if (contrast(t.color, ground.at(x, y)) < below) bad++; }
    }
    if (n >= 20 && bad / n >= share) out.push({ kind: 'unreadable', what: `"${t.words}" (${t.name}) is hard to read: ${Math.round((100 * bad) / n)}% of the ground behind it is nearly its own colour.` });
  }
  return out;
}

// Frame times, recorded from the first moment the page exists.
const FRAMES = `(() => { const f = []; let last = performance.now(); const tick = (now) => { f.push(Math.round(now - last)); last = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick); window.__filmFrames = f; })();`;

class Cdp {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.listeners = [];
    ws.addEventListener('message', (m) => {
      const msg = JSON.parse(typeof m.data === 'string' ? m.data : Buffer.from(m.data).toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, fail } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) fail(new Error(msg.error.message)); else ok(msg.result);
      } else if (msg.method) for (const l of this.listeners) if (l.method === msg.method && l.sessionId === msg.sessionId) l.fn(msg.params);
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((ok, fail) => this.pending.set(id, { ok, fail }));
  }
  on(method, sessionId, fn) { const l = { method, sessionId, fn }; this.listeners.push(l); return () => { this.listeners = this.listeners.filter((x) => x !== l); }; }
  once(method, sessionId, ms) {
    return Promise.race([new Promise((ok) => { const off = this.on(method, sessionId, (p) => { off(); ok(p); }); }), wait(ms).then(() => null)]);
  }
}

async function devtoolsUrl(profileDir, child, ms = 20000) {
  const file = path.join(profileDir, 'DevToolsActivePort');
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (child.exitCode !== null) throw new Error(`The browser stopped before it could be driven (exit ${child.exitCode})`);
    if (fs.existsSync(file)) {
      const [port, rest] = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      if (port && rest) return `ws://127.0.0.1:${port}${rest}`;
    }
    await wait(100);
  }
  throw new Error('The browser did not open its DevTools port in time');
}

const median = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

async function filmView(cdp, url, out, view, mode) {
  const v = VIEWS[view];
  const plan = MODES[mode];
  const times = view === 'phone' ? plan.phoneTimes : plan.times;
  const steps = view === 'phone' ? plan.phoneSteps : plan.steps;
  const movingMax = view === 'phone' ? plan.phoneMoving : plan.moving;
  const res = { frames: [], issues: [], errors: [], checked: [], long: null, frameMs: null, longFrames: null };
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  try {
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => cdp.send(m, p, sessionId);
    await Promise.all([s('Page.enable'), s('Runtime.enable'), s('Log.enable')]);
    cdp.on('Runtime.exceptionThrown', sessionId, (p) => res.errors.push({ kind: 'exception', what: String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? 'a script error').split('\n')[0].slice(0, 240) }));
    cdp.on('Runtime.consoleAPICalled', sessionId, (p) => { if (p.type === 'error') res.errors.push({ kind: 'console', what: (p.args ?? []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 240) }); });
    cdp.on('Log.entryAdded', sessionId, (p) => { if (p.entry?.level === 'error') res.errors.push({ kind: p.entry.source === 'network' ? 'load' : 'console', what: String(p.entry.text ?? '').slice(0, 240) }); });
    await s('Emulation.setDeviceMetricsOverride', { width: v.width, height: v.height, deviceScaleFactor: 1, mobile: v.mobile });
    if (v.mobile) await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await s('Page.addScriptToEvaluateOnNewDocument', { source: FRAMES });
    const evaluate = async (expression) => { const r = await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const shot = async (name, extra) => {
      const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      const file = path.join(out, `${view}-${name}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      res.frames.push({ file: path.basename(file), ...extra });
      return file;
    };
    const seen = new Set();
    const qa = async () => {
      const r = await evaluate(QA);
      const found = [...r.issues];
      // The ground behind the text: one picture with the text made invisible.
      if (r.texts.length) {
        try {
          await evaluate(HIDE_TEXT);
          await wait(60);
          const { data } = await s('Page.captureScreenshot', { format: 'png' });
          found.push(...unreadable(r.texts, decodePng(Buffer.from(data, 'base64'))));
        } catch (err) { res.errors.push({ kind: 'check', what: `The ground behind the text could not be read: ${err.message}` }); }
        finally { await evaluate(SHOW_TEXT).catch(() => {}); }
      }
      for (const i of found) { const key = `${i.kind}|${i.what}`; if (!seen.has(key)) { seen.add(key); res.issues.push({ ...i, scrollY: r.scrollY }); } }
      res.checked.push({ scrollY: r.scrollY, lines: r.texts.length, seen: r.leaves, skipped: r.skipped });
      return r;
    };
    const scrollBy = (px) => evaluate(`(window.__filmScroller ? window.__filmScroller.scrollBy(0, ${px}) : window.scrollBy(0, ${px})), true`);
    // Straight to a position, past any smooth-scroll library: it is told too when the page has one.
    const scrollTo = (y) => evaluate(`(() => { const y = ${Math.round(y)}; if (window.lenis && window.lenis.scrollTo) { try { window.lenis.scrollTo(y, { immediate: true, force: true }); } catch (e) {} } const t = window.__filmScroller; if (t) t.scrollTo({ top: y, behavior: 'instant' }); else window.scrollTo({ top: y, behavior: 'instant' }); return true; })()`);

    // The first screen, at moments after it loads.
    const loaded = cdp.once('Page.loadEventFired', sessionId, 45000);
    await s('Page.navigate', { url });
    const t0 = Date.now();
    if (!(await loaded)) res.errors.push({ kind: 'load', what: 'The page took over 45 seconds to load.' });
    for (const [i, ms] of times.entries()) {
      const left = ms - (Date.now() - t0);
      if (left > 0) await wait(left);
      await shot(`t${i + 1}`, { kind: 'time', ms: Date.now() - t0 });
    }
    let r = await qa();
    if (r.text < 20 && !r.canvases) res.issues.push({ kind: 'blank', what: 'The first screen shows almost no text and no canvas: the page may not have rendered.', scrollY: 0 });
    await evaluate('window.__filmFrames && (window.__filmFrames.length = 0), true');

    // Down the page with real scroll gestures: one frame while it still moves, one when it has settled.
    // Each step is most of a screen, so nothing is skipped; on a page too long for the steps allowed, a share of it. A
    // sketch is filmed only for its first screens.
    const step = plan.screens ? Math.round(v.height * 0.8) : Math.max(Math.round(v.height * 0.8), Math.ceil((r.docHeight - v.height) / steps));
    let moving = 0;
    // How much the page multiplies a gesture (smooth-scroll libraries do), learnt from each step, so the next gesture
    // moves the page about one step and no stretch of it is skipped.
    let gain = 1;
    for (let i = 1; i <= steps; i++) {
      const before = r.scrollY;
      const distance = Math.max(80, Math.round(step / gain));
      const gesture = s('Input.synthesizeScrollGesture', { x: Math.round(v.width / 2), y: Math.round(v.height / 2), yDistance: -distance, speed: 1600, gestureSourceType: 'mouse', repeatCount: 1 }).catch(() => scrollBy(step));
      if (moving < movingMax) { await wait(220); await shot(`s${i}-moving`, { kind: 'moving', step: i }); moving++; }
      await gesture;
      await wait(750);
      r = await evaluate(QA);
      // A gesture the page swallowed (a page that scrolls inside a box): scroll it directly.
      if (r.scrollY <= before + 2) { await scrollTo(before + step); await wait(750); r = await evaluate(QA); }
      else gain = Math.min(6, Math.max(0.3, (r.scrollY - before) / distance));
      if (r.scrollY <= before + 2) break;
      r = await qa();
      await shot(`s${i}`, { kind: 'settled', step: i, scrollY: r.scrollY, fill: r.fill });
    }
    const frames = (await evaluate('window.__filmFrames || []')).slice(2);
    if (frames.length) { res.frameMs = median(frames); res.longFrames = frames.filter((f) => f > 50).length; res.frameCount = frames.length; }

    // The whole length, scrolled back to the top after everything that appears on scroll has appeared.
    if (plan.long && view === 'desktop') {
      await evaluate('(window.__filmScroller ? window.__filmScroller.scrollTo(0, 0) : window.scrollTo(0, 0)), true');
      await wait(900);
      const height = Math.min(await evaluate('document.documentElement.scrollHeight'), 9000);
      const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality: 70, captureBeyondViewport: true, clip: { x: 0, y: 0, width: v.width, height, scale: 1 } });
      fs.writeFileSync(path.join(out, `${view}-long.jpg`), Buffer.from(data, 'base64'));
      res.long = `${view}-long.jpg`;
    }

    // For a visitor who asked for less motion.
    await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const reloaded = cdp.once('Page.loadEventFired', sessionId, 45000);
    await s('Page.reload', { ignoreCache: false });
    await reloaded;
    await wait(1500);
    await shot('reduced', { kind: 'reduced' });
    const still = await evaluate(QA);
    if (still.text < 20 && !still.canvases) res.issues.push({ kind: 'blank', what: 'With reduced motion asked for, the first screen shows almost nothing: content waits for an animation that never runs.', scrollY: 0 });
  } finally {
    await cdp.send('Target.closeTarget', { targetId }).catch(() => {});
  }
  return res;
}

// What stops a page from being ready: the issues of the blocking kinds, and script errors.
export function blockingOf(film) {
  const out = [];
  for (const [view, v] of Object.entries(film?.views ?? {})) {
    for (const i of v.issues ?? []) if (BLOCKING.includes(i.kind)) out.push(`${view}: ${i.what}`);
    for (const e of v.errors ?? []) if (e.kind === 'exception') out.push(`${view}: a script error: ${e.what}`);
  }
  return [...new Set(out)];
}

export async function filmPage(browser, page, out, mode = 'full') {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-film-'));
  const child = spawn(browser, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, 'about:blank'], { stdio: 'ignore' });
  const film = { at: new Date().toISOString(), page, mode, views: {}, errors: [], note: 'Frames are JPEG pictures in this folder. Rendering is software in a headless browser: frame times show where a page stalls badly, not how fast a phone runs it.' };
  let ws;
  try {
    ws = new WebSocket(await devtoolsUrl(profileDir, child));
    await new Promise((ok, fail) => { ws.addEventListener('open', ok, { once: true }); ws.addEventListener('error', () => fail(new Error('Could not connect to the browser')), { once: true }); });
    const cdp = new Cdp(ws);
    const url = pathToFileURL(page).href;
    for (const view of Object.keys(VIEWS)) {
      try { film.views[view] = await filmView(cdp, url, out, view, mode); } catch (err) { film.errors.push(`${view}: ${err.message}`); }
    }
  } catch (err) {
    film.errors.push(err.message);
  } finally {
    try { ws?.close(); } catch { /* already closed */ }
    child.kill();
    await wait(300);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* the browser may still hold files on Windows */ }
  }
  film.blocking = blockingOf(film);
  fs.writeFileSync(path.join(out, 'film.json'), `${JSON.stringify(film, null, 2)}\n`);
  return film;
}

// ---- Entry ----

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const get = (k) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : undefined; };
  const browser = get('browser');
  const page = get('page');
  const out = get('out');
  const mode = MODES[get('mode')] ? get('mode') : 'full';
  if (!browser || !page || !out) { console.log(JSON.stringify({ ok: false, errors: ['Usage: film.mjs --browser <path> --page <index.html> --out <folder> [--mode full|sketch]'] })); process.exit(1); }
  filmPage(browser, path.resolve(page), path.resolve(out), mode).then((film) => {
    console.log(JSON.stringify({ ok: !film.errors.length, film: path.join(path.resolve(out), 'film.json'), frames: Object.values(film.views).reduce((n, v) => n + v.frames.length, 0), blocking: film.blocking, errors: film.errors }));
  }).catch((err) => { console.log(JSON.stringify({ ok: false, errors: [err.message] })); process.exit(1); });
}
