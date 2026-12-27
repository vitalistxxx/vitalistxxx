// Shared helpers: palette, type set in EB Garamond outlines, text fitting, pixel sprites.
import { readFileSync } from 'node:fs';

// One dark palette for every panel. The outer colour matches GitHub's dark canvas so the
// rounded cards sit on the page without visible seams; everything inside is darker still.
// Black canvas, blood red for the glowing eye, cold steel blue for everything the moon touches.
export const C = {
  page: '#0d1117',
  cardTop: '#090b11',
  cardBottom: '#030407',
  line: '#253149',
  hair: '#1b2536',
  ink: '#eef2f9',
  sub: '#aab6cb',
  muted: '#70809a',
  dim: '#4c5a72',
  accent: '#e02f3b',
  accentGlow: '#ff4b56',
  accentDim: '#7d1a23',
  night0: '#020305',
  night1: '#070b12',
  night2: '#0c1421',
  night3: '#14233a',
  steel: '#7fa3d6',
  steelHi: '#bed5f2',
  blueDeep: '#122036',
  red: '#b83a44',
};

// Film grain: a 128px tile of icy specks laid over every panel (data/grain.png).
export const GRAIN = `data:image/png;base64,${readFileSync(new URL('../data/grain.png', import.meta.url)).toString('base64')}`;
export const grainDefs = (id = 'grain') =>
  `<defs><pattern id="${id}" width="128" height="128" patternUnits="userSpaceOnUse" patternTransform="rotate(11)"><image href="${GRAIN}" width="128" height="128"/></pattern></defs>`;
export const grainOverlay = (w, h, opacity = 0.55, id = 'grain') =>
  `<rect width="${w}" height="${h}" fill="url(#${id})" opacity="${opacity}"/>`;

export const SERIF = `'EB Garamond',Georgia,'Times New Roman',serif`;
export const SCRIPT = `'Herr Von Muellerhoff','EB Garamond',Georgia,serif`;

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const r1 = (n) => Math.round(n * 10) / 10;
export const r2 = (n) => Math.round(n * 100) / 100;
export const compact = (n) => (n >= 1e6 ? `${r1(n / 1e6)}m` : n >= 1e3 ? `${r1(n / 1e3)}k` : String(n));
export const thousands = (n) => Number(n).toLocaleString('en-US');

// ---------- type set in the page's own fonts ----------
// data/glyphs.json holds outlines for EB Garamond (regular + italic) and the signature face.
const FONTS = JSON.parse(readFileSync(new URL('../data/glyphs.json', import.meta.url), 'utf8'));
const parsed = new Map();
function glyph(font, ch) {
  const key = font + '\u0000' + ch;
  if (!parsed.has(key)) {
    const entry = FONTS[font]?.glyphs[ch];
    parsed.set(key, entry && entry[1] ? {
      advance: entry[0] / FONTS[font].upm,
      scale: 1 / FONTS[font].upm,
      commands: [...entry[1].matchAll(/([MLQCZ])([^MLQCZ]*)/g)].map(([, type, args]) => [type, ...(args ? args.split(' ').map(Number) : [])]),
    } : null);
  }
  return parsed.get(key);
}
function resolve(str, font) {
  const out = [];
  for (const ch of String(str)) {
    const g = glyph(font, ch);
    if (!g) return null;
    out.push(g);
  }
  return out;
}

const approxMeasure = (str, size, spacing = 0) =>
  [...String(str)].reduce((w, ch) => w + (/[mwMW@]/.test(ch) ? 0.82 : /[A-Z]/.test(ch) ? 0.64 : /[il.,:;'|! ]/.test(ch) ? 0.27 : /[fjrt()\[\]]/.test(ch) ? 0.38 : 0.52) * size + spacing, 0);

/** Width of a run, or an estimate when the cache lacks a character. */
export function typeWidth(str, { size, font = 'regular', spacing = 0 } = {}) {
  const glyphs = resolve(str, font);
  if (!glyphs) return approxMeasure(str, size, spacing);
  return glyphs.reduce((w, g) => w + g.advance * size + spacing, 0) - (glyphs.length ? spacing : 0);
}

const short = (v) => {
  const s = String(Math.round(v * 10) / 10);
  return s.startsWith('0.') ? s.slice(1) : s.startsWith('-0.') ? `-${s.slice(2)}` : s;
};
const pack = (values) => values.reduce((acc, v) => { const s = short(v); return acc + (acc && !s.startsWith('-') ? ' ' : '') + s; }, '');

/**
 * Outline of a run as path data. x is the run's start, middle or end (anchor), y the baseline.
 * Coordinates are written relative to the previous point, which keeps the files small.
 */
export function typePath(x, y, str, { size, font = 'regular', spacing = 0, anchor = 'start' } = {}) {
  const glyphs = resolve(str, font);
  if (!glyphs) return null;
  const width = glyphs.reduce((w, g) => w + g.advance * size + spacing, 0) - (glyphs.length ? spacing : 0);
  let pen = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x;
  const round = (v) => Math.round(v * 10) / 10;
  let d = '', at = [0, 0], start = [0, 0];
  for (const g of glyphs) {
    const k = g.scale * size;
    for (const [type, ...n] of g.commands) {
      if (type === 'Z') { d += 'z'; at = start; continue; }
      const pts = [];
      for (let i = 0; i < n.length; i += 2) pts.push([round(pen + n[i] * k), round(y + n[i + 1] * k)]);
      if (type === 'L' && pts[0][0] === at[0] && pts[0][1] === at[1]) continue;
      d += type.toLowerCase() + pack(pts.flatMap(([px, py]) => [px - at[0], py - at[1]]));
      at = pts.at(-1);
      if (type === 'M') start = at;
    }
    pen += g.advance * size + spacing;
  }
  return { d, width };
}

/** Bounding box of a run at the given size, with the baseline at y = 0. */
export function typeBounds(str, { size = 1, font = 'regular', spacing = 0 } = {}) {
  const glyphs = resolve(str, font);
  if (!glyphs) return null;
  let x = 0, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const g of glyphs) {
    const k = g.scale * size;
    for (const [type, ...n] of g.commands) {
      if (type === 'Z') continue;
      for (let i = 0; i < n.length; i += 2) {
        const px = x + n[i] * k, py = n[i + 1] * k;
        minX = Math.min(minX, px); maxX = Math.max(maxX, px);
        minY = Math.min(minY, py); maxY = Math.max(maxY, py);
      }
    }
    x += g.advance * size + spacing;
  }
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}

/** Text in the reader's own fonts; only used when a character is missing from the cache. */
export function sys(x, y, str, { size, fill = C.ink, anchor, spacing, italic, family } = {}) {
  const attrs = [
    `x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${fill}"`,
    italic ? 'font-style="italic"' : '',
    family ? `font-family="${family}"` : '',
    anchor ? `text-anchor="${anchor}"` : '',
    spacing ? `letter-spacing="${spacing}"` : '',
  ].filter(Boolean).join(' ');
  return `<text ${attrs}>${esc(str)}</text>`;
}

/** A run of text drawn as outlines in the page's fonts. */
export function set(x, y, str, { size, font = 'regular', fill = C.ink, spacing = 0, anchor = 'start', opacity } = {}) {
  const outline = typePath(x, y, str, { size, font, spacing, anchor });
  if (!outline) {
    return sys(x, y, str, { size, fill, anchor, spacing, italic: font === 'italic' || font === 'script', family: font === 'script' ? SCRIPT : SERIF });
  }
  return `<path fill="${fill}"${opacity !== undefined ? ` opacity="${opacity}"` : ''} d="${outline.d}"/>`;
}

/** Cuts text to one line of at most maxW, ending in an ellipsis when it had to cut. */
export function fit(text, { size, maxW, font = 'regular', spacing = 0 }) {
  const str = String(text);
  if (typeWidth(str, { size, font, spacing }) <= maxW) return str;
  const chars = [...str];
  while (chars.length && typeWidth(`${chars.join('').trimEnd()}…`, { size, font, spacing }) > maxW) chars.pop();
  return `${chars.join('').trimEnd().replace(/[\s,.;:—–-]+$/, '')}…`;
}

/** Greedy wrap for short blocks of English copy. */
export function wrap(text, { size, maxW, font = 'regular', spacing = 0, maxLines = 2 }) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (!line || typeWidth(next, { size, font, spacing }) <= maxW) { line = next; continue; }
    lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  return [...lines.slice(0, maxLines - 1), fit(lines.slice(maxLines - 1).join(' '), { size, maxW, font, spacing })];
}

// ---------- pixel sprites ----------
/**
 * Animated pixel sprite built from character rows. The first frame is the base; every other
 * distinct frame paints only the pixels that differ, switched by a stepped CSS animation.
 * Returns { css, svg, w, h } with w and h in output units.
 */
export function sprite(palette, frames, { x = 0, y = 0, s = 1, id = 'sp' } = {}) {
  const distinct = [...new Map(frames.map((f) => [f.rows.join('\n'), f.rows])).values()];
  const indexOf = new Map(distinct.map((rows, i) => [rows.join('\n'), i]));
  const base = distinct[0];
  const h = base.length;
  const w = Math.max(...distinct.map((r) => r[0].length));
  const at = (rows, i, j) => (rows[j] && rows[j][i]) || '.';
  const cleared = base.map((row, j) => [...row].map((ch, i) => ch !== '.' && distinct.some((rows) => at(rows, i, j) === '.')));

  const draw = (rows, keep) => {
    const byColor = new Map();
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w;) {
        const ch = at(rows, i, j);
        if (ch === '.' || !keep(i, j)) { i++; continue; }
        let n = 1;
        while (i + n < w && at(rows, i + n, j) === ch && keep(i + n, j)) n++;
        byColor.set(ch, `${byColor.get(ch) || ''}M${i} ${j}h${n}v1h-${n}`);
        i += n;
      }
    }
    return [...byColor].map(([ch, d]) => `<path fill="${palette[ch] || '#fff'}" d="${d}"/>`).join('');
  };

  const total = frames.reduce((sum, f) => sum + f.dur, 0);
  const pct = (ms) => `${Math.round((ms / total) * 1e5) / 1e3}%`;
  let css = `.${id}{opacity:0;animation:${id} ${total}ms step-end infinite}.${id}0{opacity:1}`;
  let layers = '';
  distinct.forEach((rows, k) => {
    const stops = [];
    let t = 0;
    for (const f of frames) {
      const on = indexOf.get(f.rows.join('\n')) === k ? 1 : 0;
      if (!stops.length || stops.at(-1)[1] !== on) stops.push([t, on]);
      t += f.dur;
    }
    css += `@keyframes ${id}${k}{${stops.map(([ms, on]) => `${pct(ms)}{opacity:${on}}`).join('')}100%{opacity:${stops[0][1]}}}`;
    css += `.${id}${k}{animation-name:${id}${k}}`;
    layers += `<g class="${id} ${id}${k}">${draw(rows, (i, j) => cleared[j][i] || at(rows, i, j) !== at(base, i, j))}</g>`;
  });
  css += `@media (prefers-reduced-motion:reduce){.${id}{animation:none}}`;
  const svg = `<g transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(s * 1e3) / 1000})" shape-rendering="crispEdges">${draw(base, (i, j) => !cleared[j][i])}${layers}</g>`;
  return { css, svg, w: w * s, h: h * s };
}

// ---------- motion helpers ----------
export const ENTER = '@keyframes in{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}.in{animation:in .9s cubic-bezier(.2,.7,.2,1) both}';
export const enter = (delay, inner) => (inner ? `<g class="in" style="animation-delay:${delay}s">${inner}</g>` : '');
export const motion = (rules, classes) => `${rules}@media (prefers-reduced-motion:reduce){${classes}{animation:none}}`;
export const breath = (name, low, seconds) => `@keyframes ${name}{0%,100%{opacity:1}50%{opacity:${low}}}.${name}{animation:${name} ${seconds}s ease-in-out infinite}`;
export const twinkle = (low) => `@keyframes tw{0%,100%{opacity:${low}}50%{opacity:1}}.tw{animation:tw 3.8s ease-in-out infinite}`;
export const sparkle = (x, y, r, delay = 0, fill = C.accent) =>
  `<path class="tw" style="animation-delay:${-delay}s" transform="translate(${r1(x)} ${r1(y)})" d="M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}Z" fill="${fill}"/>`;

/** Catmull-Rom spline through points, written as cubic Béziers. */
export function spline(points, tension = 1) {
  if (!points.length) return '';
  let d = `M${r1(points[0][0])} ${r1(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    const k = tension / 6;
    d += `C${r1(p1[0] + (p2[0] - p0[0]) * k)} ${r1(p1[1] + (p2[1] - p0[1]) * k)} ${r1(p2[0] - (p3[0] - p1[0]) * k)} ${r1(p2[1] - (p3[1] - p1[1]) * k)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}

/** Deterministic pseudo-random generator so every render scatters the same way. */
export function rng(seed = 7) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
