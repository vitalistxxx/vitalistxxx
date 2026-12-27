// Renders assets/*.svg and README.md from data/profile.json, data/stats.json, data/photos/,
// data/glyphs.json, data/wolf.json and data/portrait-strokes.json.
//
// Every piece is drawn for GitHub's dark canvas only: wide (900px) and narrow (420px, shown
// under 600px through <picture>). Assets carry no background, so the panels sit on the page.
//
// Usage:
//   node scripts/render-profile.mjs                 render assets + README (keeps current pin)
//   node scripts/render-profile.mjs --assets-only   render assets only
//   node scripts/render-profile.mjs --pin           re-point README at HEAD after assets are committed
//   PROFILE_NOW=2026-07-01T20:00:00Z ...            preview another moment
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  SERIF, SCRIPT, C, esc, r1, thousands, typePath, typeWidth, typeBounds, set, sys, fit, wrap,
  sprite, motion, ENTER, enter, twinkle, breath, sparkle, spline, rng, grainDefs, grainOverlay,
} from './lib.mjs';
import { WOLF, wolfFrames, constellation, ridge } from './scene.mjs';

const root = new URL('..', import.meta.url);
const readJson = async (p) => JSON.parse(await readFile(new URL(p, root), 'utf8'));
const cfg = await readJson('data/profile.json');
const stats = await readJson('data/stats.json');
const strokes = await readJson('data/portrait-strokes.json').catch(() => null);

const t = {
  text: C.ink, sub: C.sub, muted: C.muted, dim: C.dim, line: C.line, hair: C.hair,
  accent: C.accent, accentDim: C.accentDim, steel: C.steel, bg: C.page,
};
const th = t; // theme argument used by shared pieces

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9_.-]/g, '-');
const isMine = (repo) => repo.split('/')[0].toLowerCase() === cfg.user.toLowerCase();
const DAY = 864e5;
const utc = (day) => Date.parse(`${String(day).slice(0, 10)}T00:00:00Z`);

// ---------- the moment being drawn ----------
// The page is re-rendered a few times a day, so it follows the real sky: the moon's phase,
// the season, and whether it is the small hours where the author lives.
const NOW = process.env.PROFILE_NOW ? new Date(process.env.PROFILE_NOW) : new Date();
const here = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
  timeZone: cfg.timezone || 'UTC', hour12: false, year: 'numeric', month: 'numeric', hour: 'numeric',
}).formatToParts(NOW).map((part) => [part.type, Number(part.value)]));
const hour = here.hour % 24;
const asleep = hour < 6 || hour >= 23;
const season = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][here.month - 1];
// 0 = new moon, 0.5 = full; counted from the new moon of 6 January 2000.
const moonPhase = ((((NOW - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853) % 1) + 1) % 1;
const dateText = (ms, options) => new Date(ms).toLocaleString('en-US', { timeZone: 'UTC', ...options });

// ---------- the real data, flattened ----------
const days = stats.contributions.weeks.flat().map((d) => d.c);
const firstDay = utc(stats.contributions.weeks.flat()[0].d);
const ownWorks = cfg.works.filter((item) => isMine(item.repo));
const numbers = {
  repos: thousands(stats.profile.publicRepos),
  contributions: thousands(days.reduce((sum, v) => sum + v, 0)),
  commits: thousands(stats.contributions.commits),
  issues: thousands(stats.contributions.issues),
  activeDays: thousands(days.filter((v) => v > 0).length),
  year: here.year,
};
const fill = (sentence) => String(sentence).replace(/\{(\w+)\}/g, (all, key) => numbers[key] ?? all);

const repoInfo = (full) => {
  const name = full.split('/')[1].toLowerCase();
  return stats.repositories.find((r) => r.name.toLowerCase() === name) || {};
};

// What I'm on lately: the configured line, or else the repo pushed to most recently
// (the profile repo itself doesn't count).
const lately = (() => {
  if (cfg.now?.text) return cfg.now.text;
  const latest = stats.repositories
    .filter((r) => r.name.toLowerCase() !== cfg.user.toLowerCase())
    .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt))[0];
  return latest ? (cfg.now?.auto || 'Lately: working on {repo}.').replace('{repo}', latest.name) : '';
})();

const langColor = (name) => (cfg.chips || []).find((c) => c.label.toLowerCase() === String(name).toLowerCase())?.color || t.muted;

// ---------- small shared pieces ----------
// Every panel ends under the same film grain, so the art reads as one printed sheet.
const svg = (w, h, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" font-family="${SERIF}"><title>${esc(title)}</title>${body}${grainDefs()}${grainOverlay(w, h)}</svg>\n`;

const hairline = (x, y, w) => `<rect x="${r1(x)}" y="${y}" width="${r1(w)}" height="1" fill="${t.hair}"/>`;

// A four-point sparkle that twinkles; `low` is how dim it gets.
const twinkleRule = (low) => `@keyframes tw{0%,100%{opacity:${low}}50%{opacity:1}}.tw{animation:tw 3.6s ease-in-out infinite}`;

// Reflections on the horizon: short strokes, fainter with distance, slowly breathing.
const RIPPLE = '@keyframes rp{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.78)}}.rp{transform-box:fill-box;transform-origin:center;animation:rp 5s ease-in-out infinite}';
const ripples = (cx, y, widths) => widths.map((w, i) =>
  `<rect class="rp" style="animation-delay:${-i * 0.9}s" x="${r1(cx - w / 2)}" y="${y + i * 7}" width="${w}" height="1.5" rx="0.75" fill="${t.accent}" opacity="${[0.5, 0.34, 0.22, 0.12][i] || 0.12}"/>`).join('');

// The blood moon at tonight's phase: a dark disc, the lit part in crimson over it, a slow red
// ring and a soft bloom in the cold air.
function moon(cx, cy, radius) {
  const c = Math.cos(2 * Math.PI * moonPhase), waxing = moonPhase < 0.5;
  // The lit limb is on the right while waxing; the terminator bulges toward the limb for a
  // crescent and away from it for a gibbous moon.
  const limb = waxing ? 1 : 0, terminator = (c > 0) === waxing ? 0 : 1;
  const lit = `M${cx} ${cy - radius}A${radius} ${radius} 0 0 ${limb} ${cx} ${cy + radius}A${r1(Math.max(0.1, Math.abs(c) * radius))} ${radius} 0 0 ${terminator} ${cx} ${cy - radius}Z`;
  return `<clipPath id="mlit"><path d="${lit}"/></clipPath>` +
    `<circle cx="${cx}" cy="${cy}" r="${r1(radius * 4.6)}" fill="url(#mglow)"/>` +
    `<circle class="ha" cx="${cx}" cy="${cy}" r="${r1(radius * 1.65)}" fill="none" stroke="${t.accent}" stroke-width="1"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#19070b" opacity="0.92"/>` +
    `<path d="${lit}" fill="url(#blood)" opacity="0.96"/>` +
    `<g clip-path="url(#mlit)">` +
      `<rect x="${r1(cx - radius)}" y="${r1(cy - radius)}" width="${r1(radius * 2)}" height="${r1(radius * 2)}" fill="url(#mshade)"/>` +
      `<g fill="#420a11" opacity="0.4">` +
        `<ellipse cx="${r1(cx - radius * 0.32)}" cy="${r1(cy - radius * 0.22)}" rx="${r1(radius * 0.36)}" ry="${r1(radius * 0.28)}"/>` +
        `<ellipse cx="${r1(cx + radius * 0.28)}" cy="${r1(cy + radius * 0.12)}" rx="${r1(radius * 0.3)}" ry="${r1(radius * 0.34)}"/>` +
        `<ellipse cx="${r1(cx - radius * 0.08)}" cy="${r1(cy + radius * 0.42)}" rx="${r1(radius * 0.24)}" ry="${r1(radius * 0.16)}"/>` +
        `<ellipse cx="${r1(cx + radius * 0.36)}" cy="${r1(cy - radius * 0.38)}" rx="${r1(radius * 0.18)}" ry="${r1(radius * 0.14)}"/>` +
      `</g>` +
    `</g>`;
}

// What falls through the sky this season: snow in winter, rain otherwise.
function weather({ x0, x1, y0, y1, count }) {
  const random = rng(19);
  const winter = season === 'winter';
  const span = y1 - y0 + 14;
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = Math.round(x0 + random() * (x1 - x0));
    const delay = random() * 18, sway = random() * 6;
    const dur = winter ? 12 + random() * 9 : 3.6 + random() * 2.8;
    if (winter) {
      const s = 1.5 + random() * 1.4;
      out += `<g transform="translate(${x} ${y0})"><g class="fall" style="animation-duration:${r1(dur)}s;animation-delay:${-r1(delay)}s"><g class="sway" style="animation-delay:${-r1(sway)}s"><rect width="${r1(s)}" height="${r1(s)}" fill="${t.steelHi}" opacity="0.78"/></g></g></g>`;
    } else {
      out += `<g transform="translate(${x} ${y0})"><g class="fall" style="animation-duration:${r1(dur)}s;animation-delay:${-r1(delay)}s"><rect width="1" height="11" transform="skewX(-11)" fill="${t.steel}" opacity="0.4"/></g></g>`;
    }
  }
  return { out, css: `@keyframes fall{0%{transform:translateY(-12px);opacity:0}8%{opacity:1}86%{opacity:1}100%{transform:translateY(${Math.round(span)}px);opacity:0}}.fall{animation:fall 14s linear infinite}` +
    '@keyframes sway{0%,100%{transform:translateX(-6px)}50%{transform:translateX(6px)}}.sway{animation:sway 5s ease-in-out infinite}' };
}

// ---------- the opening photograph ----------
// The banner, mounted like a print: a hairline frame a little way off the picture, drawn once,
// and a caption under its corner. Nothing is set on the photograph itself.
const embed = async (file) => `data:image/jpeg;base64,${(await readFile(new URL(`data/photos/${file}`, root))).toString('base64')}`;
const portraitData = cfg.portrait ? { ...cfg.portrait, uri: await embed(cfg.portrait.file) } : null;

function portrait(mode = 'wide') {
  const narrow = mode === 'narrow';
  const W = narrow ? 420 : 900, pad = narrow ? 10 : 0, p = portraitData, site = cfg.site?.label, mat = 6;
  const frameW = narrow ? 400 : 500, frameX = narrow ? 10 : W - frameW;
  const picW = frameW - mat * 2, picH = (picW * p.h) / p.w, frameH = picH + mat * 2;
  const frameY = narrow ? 162 : 16;
  const nameY = narrow ? 58 : Math.round(frameY + frameH / 2 - 18), nameSize = narrow ? 54 : 84;
  const nameW = typeWidth(cfg.name, { size: nameSize, font: 'italic' });
  const tagSize = narrow ? 15.5 : 21;
  const noteSize = narrow ? 13 : 16.5, siteSize = narrow ? 13.5 : 16.5;
  const lines = narrow ? { tag: 38, note: 61, site: 84 } : { tag: 52, note: 79, site: 105 };
  const ruleDrop = narrow ? 13 : 19;
  const dotBox = typeBounds('.', { size: nameSize, font: 'italic' });
  const dotX = pad + nameW + 1 + (dotBox.minX + dotBox.maxX) / 2;
  const dotY = nameY + (dotBox.minY + dotBox.maxY) / 2;
  const pic = `x="${r1(frameX + mat)}" y="${r1(frameY + mat)}" width="${r1(picW)}" height="${r1(picH)}"`;
  const capY = Math.round(frameY + frameH) + 21;
  const midX = frameX + frameW / 2, midY = frameY + frameH / 2;

  // The photograph arrives the way a painting is laid in: broad washes first, then finer passes
  // down to small touches where the picture has an edge (data/portrait-strokes.json). The passes
  // overlap, so the image sharpens by degrees; then the paint gives way to the photograph
  // out of focus, and that to the photograph.
  const START = [0.3, 0.7, 1.3, 2.0, 2.8], SPAN = [0.7, 1.0, 1.2, 1.4, 1.7], STEPS = [9, 15, 20, 26, 36];
  let paint = '', painted = 0.3;
  if (strokes) {
    const k = picW / strokes.w, edge = 24;
    const region = `filterUnits="userSpaceOnUse" x="${-edge}" y="${-edge}" width="${strokes.w + edge * 2}" height="${strokes.h + edge * 2}"`;
    const oil = `<filter id="oil" ${region} color-interpolation-filters="sRGB">` +
      '<feTurbulence type="fractalNoise" baseFrequency="0.03 0.05" numOctaves="1" seed="7" result="wob"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="wob" scale="5" xChannelSelector="R" yChannelSelector="G" result="pt"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.016 0.3" numOctaves="2" seed="3" result="grain"/>' +
      '<feColorMatrix in="grain" type="luminanceToAlpha" result="grainH"/>' +
      '<feColorMatrix in="pt" type="luminanceToAlpha" result="ptH"/>' +
      '<feComposite in="ptH" in2="grainH" operator="arithmetic" k1="0" k2="0.78" k3="0.22" k4="0" result="h0"/>' +
      '<feGaussianBlur in="h0" stdDeviation="1.3" result="h"/>' +
      '<feDiffuseLighting in="h" surfaceScale="3.6" diffuseConstant="1.17" lighting-color="#fff" result="shade"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting>' +
      '<feSpecularLighting in="h" surfaceScale="4" specularConstant="0.3" specularExponent="24" lighting-color="#fff6ec" result="shine"><feDistantLight azimuth="225" elevation="50"/></feSpecularLighting>' +
      '<feComposite in="pt" in2="shade" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="lit"/>' +
      '<feComposite in="shine" in2="lit" operator="arithmetic" k1="0" k2="0.55" k3="1" k4="0" result="wet"/>' +
      '<feComposite in="wet" in2="pt" operator="in"/></filter>';
    paint = oil + strokes.passes.map((pass, i) => (pass.soft ? `<filter id="ws${i}" ${region}><feGaussianBlur stdDeviation="${pass.soft}"/></filter>` : '')).join('') +
      `<g transform="translate(${r1(frameX + mat)} ${r1(frameY + mat)}) scale(${Math.round(k * 1e4) / 1e4})"><g filter="url(#oil)" fill="none" stroke-linecap="round">` +
      (strokes.ground ? `<rect class="gd" x="${-edge}" y="${-edge}" width="${strokes.w + edge * 2}" height="${strokes.h + edge * 2}" fill="#${strokes.ground}"/>` : '');
    strokes.passes.forEach((pass, i) => {
      const last = START.length - 1, start = START[Math.min(i, last)], span = SPAN[Math.min(i, last)], steps = STEPS[Math.min(i, last)];
      const list = pass.strokes, per = Math.ceil(list.length / steps);
      if (pass.soft) paint += `<g filter="url(#ws${i})">`;
      for (let s = 0; s * per < list.length; s++) {
        const width = Math.round(pass.width * (0.82 + 0.36 * ((s * 7) % 10) / 9) * 10) / 10;
        paint += `<g class="bs" stroke-width="${width}" style="animation-delay:${Math.round((start + (span * s) / steps) * 100) / 100}s${pass.width > 10 ? ';animation-duration:.6s' : ''}">` +
          list.slice(s * per, (s + 1) * per).map(([x, y, dx, dy, c]) => `<path d="M${x} ${y}l${dx} ${dy}" stroke="#${c}"/>`).join('') + '</g>';
      }
      if (pass.soft) paint += '</g>';
      painted = Math.max(painted, start + span);
    });
    paint += '</g></g>';
  }
  const css = motion(
    '@keyframes dr{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.dr{animation:dr 1.6s .5s ease-out both}' +
    '@keyframes fm{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.fm{animation:fm 6.4s .4s cubic-bezier(.4,.1,.2,1) both}' +
    ENTER + breath('dot', 0.4, 4.8) + breath('dg', 0.45, 4.8) +
    `@keyframes on{from{opacity:0}to{opacity:1}}.bs{animation:on .3s ease-out both}.gd{animation:on 1s .25s ease-out both}.b1{animation:on .8s ${r1(painted + 0.5)}s ease-in-out both}.b2{animation:on 1.2s ${r1(painted + 1.1)}s ease-in-out both}`,
    '.dr,.fm,.in,.dot,.dg,.bs,.gd,.b1,.b2');
  const body = [
    `<style>${css}</style>`,
    enter(0, `<circle class="dg" cx="${r1(dotX)}" cy="${r1(dotY)}" r="${r1(nameSize * 0.25)}" fill="url(#dglow)"/>` +
      set(pad, nameY, cfg.name, { size: nameSize, font: 'italic', fill: t.text }) +
      `<g class="dot">${set(pad + nameW + 1, nameY, '.', { size: nameSize, fill: t.accentGlow })}</g>`),
    // A pen stroke under the name that draws itself once: a soft bleed, then the ink.
    `<path class="dr" pathLength="1" d="M${pad} ${nameY + ruleDrop}c${r1(nameW * 0.19)} -7 ${r1(nameW * 0.38)} 5 ${r1(nameW * 0.58)} -2s${r1(nameW * 0.28)} -5 ${r1(nameW * 0.44)} 1" fill="none" stroke="${t.accent}" stroke-width="${narrow ? 5 : 6}" stroke-linecap="round" stroke-dasharray="1 1.2" opacity="0.14"/>` +
      `<path class="dr" pathLength="1" d="M${pad} ${nameY + ruleDrop}c${r1(nameW * 0.19)} -7 ${r1(nameW * 0.38)} 5 ${r1(nameW * 0.58)} -2s${r1(nameW * 0.28)} -5 ${r1(nameW * 0.44)} 1" fill="none" stroke="${t.accent}" stroke-width="${narrow ? 1.6 : 1.8}" stroke-linecap="round" stroke-dasharray="1 1.2" opacity="0.95"/>`,
    enter(0.3, set(pad + 1, nameY + lines.tag, cfg.tagline, { size: tagSize, fill: t.text, spacing: 0.2 })),
    enter(0.5, set(pad + 1, nameY + lines.note, cfg.taglineNote, { size: noteSize, font: 'italic', fill: t.muted })),
    site ? enter(0.65, set(pad + 1, nameY + lines.site, site, { size: siteSize, font: 'italic', fill: t.accent }) +
      `<path transform="translate(${r1(pad + 1 + typeWidth(site, { size: siteSize, font: 'italic' }) + 6)} ${nameY + lines.site - 2})" d="M0 0L6 -6M1.6 -6H6V-1.6" fill="none" stroke="${t.accent}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`) : '',
    `<clipPath id="pc"><rect ${pic} rx="2"/></clipPath>` +
      `<defs><radialGradient id="dglow"><stop offset="0" stop-color="${t.accentGlow}" stop-opacity="0.7"/><stop offset="0.45" stop-color="${t.accent}" stop-opacity="0.34"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient><image id="ph" href="${p.uri}" ${pic} preserveAspectRatio="none"/><filter id="bl" filterUnits="userSpaceOnUse" x="${r1(frameX - 40)}" y="${r1(frameY - 40)}" width="${r1(frameW + 80)}" height="${r1(frameH + 80)}"><feGaussianBlur stdDeviation="6"/></filter></defs>` +
      `<g clip-path="url(#pc)">${paint}<use href="#ph" class="b1" filter="url(#bl)" transform="translate(${r1(midX)} ${r1(midY)}) scale(1.22) translate(${r1(-midX)} ${r1(-midY)})"/><use href="#ph" class="b2"/></g>`,
    // The frame, starting from its top left corner and going round.
    `<path class="fm" pathLength="1" d="M${r1(frameX + 0.5)} ${r1(frameY + 0.5)}h${r1(frameW - 1)}v${r1(frameH - 1)}h${r1(1 - frameW)}z" fill="none" stroke="${t.steel}" stroke-width="1" stroke-dasharray="1 1.2" opacity="0.55"/>`,
    p.caption ? enter(1.4, set(W - pad, capY, p.caption, { size: 13, font: 'italic', fill: t.muted, anchor: 'end' })) : '',
  ];
  const height = Math.max(capY + 10, nameY + lines.site + 16);
  return svg(W, height, `${cfg.name} — ${cfg.tagline} ${cfg.taglineNote}${site ? ` ${site}` : ''}`, body.join(''));
}

// ---------- the cover strip ----------
// Below the photograph: the lone wolf on the horizon under tonight's moon and the Lupus
// constellation; on the left the motto, what I'm on lately, and the public repository count.
function hero(mode) {
  const narrow = mode === 'narrow';
  const W = narrow ? 420 : 900, pad = narrow ? 10 : 0, horizon = narrow ? 146 : 184;
  const g = narrow
    ? { wolf: 2.2, moon: [70, 44, 14],
        stars: [[16, 24, 2], [34, 106, 2], [150, 122, 2], [298, 34, 2], [256, 108, 2], [112, 20, 2], [392, 26, 2]],
        lupus: [126, 14, 104, 68], shoot: [300, 18, -90, 36], sky: { x0: 0, x1: 420, y0: 0, count: 9 },
        ripple: [46, 30, 16] }
    : { wolf: 2.7, moon: [548, 62, 18],
        stars: [[604, 22, 2], [628, 92, 2], [672, 52, 3], [706, 16, 2], [588, 120, 2], [650, 118, 2], [436, 26, 2], [762, 28, 2], [492, 118, 2], [378, 138, 2]],
        lupus: [398, 12, 116, 86], shoot: [560, 8, -120, 48], sky: { x0: 300, x1: 900, y0: 0, count: 12 },
        ripple: [64, 44, 26, 14] };
  const frames = wolfFrames(asleep);
  const ws = g.wolf, rows = frames[0].rows.length, cols = frames[0].rows[0].length;
  const wolfW = cols * ws, wolfH = rows * ws;
  const wolfX = W - (narrow ? 8 : 12) - wolfW, wolfY = horizon - wolfH;
  const wolf = sprite(WOLF, frames, { x: wolfX, y: wolfY, s: ws, id: 'w' });
  // The eye is the one red thing in the scene: a bloom that breathes over the open eye.
  const eyeCells = [];
  frames[0].rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'e') eyeCells.push([i + 0.5, j + 0.5]); }));
  const eye = eyeCells.length
    ? [wolfX + (eyeCells.reduce((a, c) => a + c[0], 0) / eyeCells.length) * ws, wolfY + (eyeCells.reduce((a, c) => a + c[1], 0) / eyeCells.length) * ws]
    : null;
  const eyeGlow = eye
    ? `<circle class="eg" cx="${r1(eye[0])}" cy="${r1(eye[1])}" r="${r1(ws * 7.2)}" fill="url(#eglow)"/>` +
      `<circle cx="${r1(eye[0])}" cy="${r1(eye[1])}" r="${r1(ws * 0.6)}" fill="#ffe1e3" opacity="0.55"/>`
    : '';
  const sky = { ...g.sky, y1: horizon };
  const wx = weather(sky);

  const css = motion(
    RIPPLE + twinkleRule(0.25) + wx.css +
    '@keyframes st{0%,100%{opacity:.2}50%{opacity:.95}}.st{animation:st 4.2s ease-in-out infinite}' +
    '@keyframes ha{0%,100%{opacity:.12}50%{opacity:.42}}.ha{animation:ha 6s ease-in-out infinite}' +
    '@keyframes eg{0%,100%{opacity:.42}50%{opacity:.95}}.eg{animation:eg 3.8s ease-in-out infinite}' +
    `@keyframes sh{0%{opacity:0;transform:translate(0,0)}2%{opacity:1}9%,100%{opacity:0;transform:translate(${g.shoot[2]}px,${g.shoot[3]}px)}}.sh{opacity:0;animation:sh 11s ease-in 3s infinite}` +
    '@keyframes dr{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.dr{animation:dr 1.6s .5s ease-out both}' +
    ENTER + breath('dot', 0.4, 4.8) +
    '@keyframes hz{from{transform:scaleX(0)}to{transform:scaleX(1)}}.hz{transform-origin:0 0;animation:hz 1.5s .2s cubic-bezier(.3,.7,.2,1) both}' +
    `@keyframes gl{0%{transform:translateX(-90px);opacity:0}6%{opacity:1}40%{opacity:1}48%,100%{transform:translateX(${W}px);opacity:0}}.gl{animation:gl 13s ease-in-out 2s infinite both}` +
    '@keyframes gw{0%,100%{opacity:.04}50%{opacity:.2}}.gw{animation:gw 7s ease-in-out infinite}' +
    '@keyframes cn{0%,100%{opacity:.08}50%{opacity:.3}}.cn{animation:cn 9s ease-in-out infinite}',
    '.rp,.tw,.fall,.sway,.st,.ha,.eg,.sh,.dr,.in,.dot,.hz,.gl,.gw,.cn');

  const scene = [
    `<circle cx="${g.moon[0]}" cy="${g.moon[1]}" r="${narrow ? 150 : 240}" fill="url(#bglow)"/>`,
    `<rect x="0" y="${horizon - 86}" width="${W}" height="86" fill="url(#mist)"/>`,
    moon(...g.moon),
    constellation(wh, ...g.lupus),
    g.stars.map(([x, y, s], i) => `<rect class="st" style="animation-delay:${-i * 0.7}s" x="${x}" y="${y}" width="${s}" height="${s}" fill="${t.steelHi}"/>`).join(''),
    `<path class="sh" d="M${g.shoot[0]} ${g.shoot[1]}l-30 12" fill="none" stroke="${t.steelHi}" stroke-width="1.5" stroke-linecap="round"/>`,
  ].join('');

  // Left sky above the horizon when wide; under the horizon when narrow.
  const mottoSize = narrow ? 23 : 27;
  const mottoW = typeWidth(cfg.motto.text, { size: mottoSize, font: 'italic' });
  const reps = numbers.repos;
  let words;
  const statRow = (x, baseY, size, iconR, iconY) =>
    sparkle(x + iconR, iconY, iconR, 0.6, t.accent) +
    set(x + iconR * 2 + 5, baseY, reps, { size, fill: t.text }) +
    set(x + iconR * 2 + 5 + typeWidth(reps, { size }) + 7, baseY, cfg.stats.caption, { size: narrow ? 13 : 13.5, font: 'italic', fill: t.muted });

  if (!narrow) {
    const y0 = 62;
    words = [
      enter(1.2, set(0, y0, cfg.motto.text, { size: mottoSize, font: 'italic', fill: t.text }) +
        `<path class="tw" transform="translate(${r1(mottoW + 14)} ${r1(y0 - mottoSize * 0.27)}) rotate(45)" d="M-2.3 -2.3h4.6v4.6h-4.6z" fill="${t.accent}"/>` +
        set(mottoW + 28, y0, cfg.motto.note, { size: 18, fill: t.sub })),
      lately ? enter(1.35, sys(1, y0 + 32, esc(lately), { size: 15, fill: t.sub })) : '',
      enter(1.5, statRow(0, y0 + 88, 24, 6.5, y0 + 73)),
    ];
  } else {
    const y0 = horizon + 46;
    words = [
      enter(1.2, set(pad, y0, cfg.motto.text, { size: mottoSize, font: 'italic', fill: t.text }) +
        `<path class="tw" transform="translate(${r1(pad + mottoW + 12)} ${r1(y0 - mottoSize * 0.27)}) rotate(45)" d="M-2 -2h4v4h-4z" fill="${t.accent}"/>` +
        set(pad + mottoW + 24, y0, cfg.motto.note, { size: 15, fill: t.sub })),
      lately ? enter(1.35, sys(pad + 1, y0 + 31, esc(lately), { size: 14.5, fill: t.sub })) : '',
      enter(1.5, statRow(pad + 1, y0 + 67, 22, 5.5, y0 + 54)),
    ];
  }

  const body = [
    `<style>${wolf.css}${css}</style>`,
    `<clipPath id="above"><rect x="0" y="0" width="${W}" height="${horizon}"/></clipPath>` +
      `<defs>` +
      `<linearGradient id="glint"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset="0.5" stop-color="${t.accentGlow}" stop-opacity="0.95"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.steel}" stop-opacity="0"/><stop offset="1" stop-color="${t.steel}" stop-opacity="0.16"/></linearGradient>` +
      `<radialGradient id="bglow"><stop offset="0" stop-color="${t.steel}" stop-opacity="0.34"/><stop offset="0.5" stop-color="${t.steel}" stop-opacity="0.12"/><stop offset="1" stop-color="${t.steel}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="mglow"><stop offset="0" stop-color="${t.accentGlow}" stop-opacity="0.52"/><stop offset="0.42" stop-color="${t.accent}" stop-opacity="0.2"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="blood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff676e"/><stop offset="0.55" stop-color="${t.accent}"/><stop offset="1" stop-color="#8c1a24"/></linearGradient>` +
      `<radialGradient id="mshade" cx="0.32" cy="0.28" r="0.86"><stop offset="0" stop-color="#ff9297" stop-opacity="0.34"/><stop offset="0.45" stop-color="${t.accent}" stop-opacity="0"/><stop offset="1" stop-color="#2a0408" stop-opacity="0.64"/></radialGradient>` +
      `<radialGradient id="eglow"><stop offset="0" stop-color="#ff2d3a" stop-opacity="0.6"/><stop offset="0.42" stop-color="#c81e2b" stop-opacity="0.22"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>` +
      `</defs>`,
    enter(0.9, scene),
    enter(0.7, wolf.svg + eyeGlow),
    `<g clip-path="url(#above)">${wx.out}</g>`,
    `<g class="hz"><rect x="${pad}" y="${horizon}" width="${W - pad * 2}" height="1" fill="${t.steel}" opacity="0.42"/></g>`,
    `<rect class="gl" x="0" y="${horizon - 0.5}" width="90" height="2" fill="url(#glint)"/>`,
    enter(1.1, ripples(wolfX + wolfW / 2, horizon + 9, g.ripple)),
    ...words,
  ];
  const height = narrow ? horizon + 148 : horizon + 46;
  return svg(W, height, `${cfg.name} — ${cfg.motto.text} ${cfg.motto.note}. ${lately} ${reps} ${cfg.stats.caption}`, body.join(''));
}
// The theme argument shared by the scene helpers.
const wh = th;

// ---------- section title ----------
// Two voices: a serif title and an italic gloss; an accent line runs off to the right like a
// distant ridge and ends in three sparkles, small, large, small.
function label(mode, title, sub) {
  const narrow = mode === 'narrow';
  const W = narrow ? 420 : 900, pad = narrow ? 10 : 0;
  const titleSize = narrow ? 23 : 30, subSize = narrow ? 14.5 : 16.5;
  const y = narrow ? 40 : 54, big = narrow ? 5.5 : 7;
  const titleW = typeWidth(title, { size: titleSize });
  const subX = pad + titleW + 14;
  const subW = typeWidth(sub, { size: subSize, font: 'italic' });
  const lineX = subX + subW + 16, lineEnd = W - pad - 40;
  // The ridge line: a shallow zigzag drawn once, with a slow glint after it.
  let d = `M${r1(lineX)} ${r1(y - 6)}`;
  const step = 22;
  for (let x = lineX + step, i = 0; x < lineEnd; x += step, i++) {
    const y1 = y - 6 + [2.2, -1.6, 1.2, -2.4, 0.8, -1.2][i % 6] * (narrow ? 0.8 : 1);
    d += `L${r1(Math.min(x, lineEnd))} ${r1(y1)}`;
  }
  const tail = sparkle(W - pad - 30, y - 3, 2.6, 1.2, t.accent) + sparkle(W - pad - 17, y - 7, big, 0, t.accent) + sparkle(W - pad - 4, y - 2, 3.2, 2.4, t.accent);
  const body = [
    `<style>${motion('@keyframes dr{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.dr{animation:dr 2.2s .3s cubic-bezier(.4,.5,.3,1) both}' + twinkleRule(0.2) + ENTER, '.dr,.tw,.in')}</style>`,
    enter(0, set(pad, y, title, { size: titleSize, fill: t.text, spacing: 0.2 })),
    enter(0.15, set(subX, y, sub, { size: subSize, font: 'italic', fill: t.muted })),
    enter(0.3, lineEnd - lineX > 24 ? `<path class="dr" pathLength="1" d="${d}" fill="none" stroke="${t.accent}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1 1.2" opacity="0.55"/>` : ''),
    enter(0.5, tail),
  ];
  return svg(W, narrow ? 62 : 76, `${title} — ${sub}`, body.join(''));
}

// ---------- one entry of the list of works ----------
// Set like a table of contents: numeral, name, a dotted leader drifting toward the language;
// the description and a note below it, and the part I played at the right.
const NUMERALS = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
function work(mode, item, index) {
  const narrow = mode === 'narrow';
  const W = narrow ? 420 : 900, pad = narrow ? 10 : 0;
  const [owner, name] = item.repo.split('/');
  const mine = isMine(item.repo);
  const info = repoInfo(item.repo);
  const role = (mine ? cfg.roles.author : cfg.roles.contributor || 'contributor') +
    (info.forks > 0 ? ` · ${info.forks} fork${info.forks > 1 ? 's' : ''}` : '');
  const lang = info.language || '';
  const left = pad + (narrow ? 28 : 46), titleY = narrow ? 28 : 32;
  const nameSize = narrow ? 21 : 24, langSize = narrow ? 15 : 16.5;
  const prefix = mine ? '' : `${owner} / `;
  const prefixW = prefix ? typeWidth(prefix, { size: narrow ? 14.5 : 17, font: 'italic' }) : 0;
  const langW = lang ? typeWidth(lang, { size: langSize }) : 0;
  const langRight = W - pad - 2;
  const langX = langRight - langW;
  const leaderFrom = left + prefixW + typeWidth(name, { size: nameSize }) + 14;
  const leaderTo = lang ? langX - 20 : langRight;
  const css = motion('@keyframes ld{to{stroke-dashoffset:-8.1}}.ld{animation:ld 2.6s linear infinite}' + twinkleRule(0.45) + ENTER, '.ld,.tw,.in');
  const arrive = (parts) => `<style>${css}</style>${enter(r1(0.1 + index * 0.09), parts.join(''))}`;
  const head = [
    set(pad, titleY, `${NUMERALS[index] || index + 1}.`, { size: narrow ? 16.5 : 18.5, font: 'italic', fill: t.accent }),
    prefix ? set(left, titleY, prefix, { size: narrow ? 14.5 : 17, font: 'italic', fill: t.muted }) : '',
    set(left + prefixW, titleY, name, { size: nameSize, fill: t.text }),
    leaderTo - leaderFrom > 20
      ? `<line class="ld" x1="${r1(leaderFrom)}" y1="${titleY - 6}" x2="${r1(leaderTo)}" y2="${titleY - 6}" stroke="${t.muted}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0.1 8" opacity="0.7"/>`
      : '',
    lang ? `<circle cx="${r1(langX - 10)}" cy="${titleY - 6}" r="3" fill="${langColor(lang)}"/>` + set(langX, titleY, lang, { size: langSize, fill: t.sub }) : '',
  ];
  const title = `${item.repo}: ${item.desc}`;
  if (narrow) {
    const maxW = W - left - pad;
    const lines = wrap(item.desc || '', { size: 14.5, maxW, maxLines: 3 });
    const noteLines = item.note ? wrap(item.note, { size: 13, font: 'italic', maxW, maxLines: 2 }) : [];
    const noteTop = 54 + lines.length * 20 + 4;
    const roleY = noteTop + noteLines.length * 18 + 16;
    const body = [
      ...head,
      ...lines.map((line, i) => set(left, 54 + i * 20, line, { size: 14.5, fill: t.sub })),
      ...noteLines.map((line, i) => set(left, noteTop + i * 18, line, { size: 13, font: 'italic', fill: t.muted })),
      set(left, roleY, role, { size: 13, font: 'italic', fill: t.muted }),
    ];
    return svg(W, roleY + 14, title, arrive(body));
  }
  const roleW = 150;
  const body = [
    ...head,
    set(left, 62, fit(item.desc || '', { size: 17, maxW: W - left - roleW }), { size: 17, fill: t.sub }),
    item.note ? set(left, 86, fit(item.note, { size: 13.5, font: 'italic', maxW: W - left - roleW }), { size: 13.5, font: 'italic', fill: t.muted }) : '',
    set(W, 86, role, { size: 13.5, font: 'italic', fill: t.muted, anchor: 'end' }),
  ];
  return svg(W, 108, title, arrive(body));
}

// ---------- the past year, as a swell ----------
// Contributions per day, smoothed into a swell, with fainter contour lines that sway. Calm
// stretches keep a slight ripple; the day the repos went public is marked on the surface; today
// is a dot that pulses at the right edge.
function year(mode) {
  const narrow = mode === 'narrow';
  const W = narrow ? 420 : 900, pad = narrow ? 10 : 0;
  const n = days.length, base = narrow ? 150 : 172, height = narrow ? 86 : 118, width = W - pad * 2 - 9;
  const x = (i) => pad + (i / (n - 1)) * width;
  const smooth = (reach) => days.map((_, i) => {
    const from = Math.max(0, i - reach), to = Math.min(n - 1, i + reach);
    let sum = 0;
    for (let k = from; k <= to; k++) sum += days[k];
    return sum / (to - from + 1);
  });
  const top = Math.max(...smooth(3), 1);
  const curve = (reach, scale, phase) => {
    const values = smooth(reach);
    const point = (i) => [x(i), base - Math.sqrt(Math.min(values[i] / top, 1)) * height * scale - 1.3 * Math.sin(i / 3.2 + phase) - 2];
    const pts = [];
    for (let i = 0; i < n - 1; i += 3) pts.push(point(i));
    pts.push(point(n - 1));
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
    }
    return { d, end: pts.at(-1), y: (i) => point(i)[1] };
  };
  const surface = curve(3, 1, 0);

  const months = [];
  days.forEach((_, i) => {
    const date = new Date(firstDay + i * DAY);
    if (date.getUTCDate() === 1 || i === 0) months.push({ x: x(i), name: dateText(date, { month: 'short' }) });
  });
  if (months.length > 1 && months[1].x - months[0].x < 44) months.shift();
  const monthGap = narrow ? 2 : 1;

  // Mark the day the first repo went public, if it falls inside the chart.
  const noteSize = narrow ? 11.5 : 12.5;
  const firstRepo = ownWorks
    .map((item) => ({ name: item.repo.split('/')[1], createdAt: repoInfo(item.repo).createdAt }))
    .filter((x) => x.createdAt)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  const notes = [];
  if (firstRepo) {
    const i = Math.round((utc(firstRepo.createdAt) - firstDay) / DAY);
    if (i > 0 && i < n - 1) {
      const text = String(cfg.milestone).replace('{name}', firstRepo.name);
      notes.push({ text, i, x: x(i), y: surface.y(i), w: typeWidth(text, { size: noteSize, font: 'italic' }) });
    }
  }
  const crest = (xa, xb) => {
    const at = (px) => Math.min(n - 1, Math.max(0, Math.round(((px - pad) / width) * (n - 1))));
    let y = Infinity;
    for (let i = at(xa); i <= at(xb); i++) y = Math.min(y, surface.y(i));
    return y;
  };
  const placed = [];
  for (const note of notes) {
    const leftCrest = note.x - note.w - 6 < pad ? -Infinity : crest(note.x - note.w - 6, note.x);
    const rightCrest = note.x + note.w + 6 > W - pad ? -Infinity : crest(note.x, note.x + note.w + 6);
    const onLeft = leftCrest >= rightCrest;
    let textY = Math.max(noteSize + 2, Math.max(leftCrest, rightCrest) - 10);
    while (placed.some((p) => Math.abs(p.textY - textY) < noteSize + 3 && Math.abs(p.x - note.x) < note.w + p.w)) textY -= noteSize + 4;
    placed.push({ ...note, onLeft, textY: Math.max(noteSize + 2, textY) });
  }
  const marks = placed.map((note) =>
    `<line x1="${r1(note.x)}" y1="${r1(note.y - 4)}" x2="${r1(note.x)}" y2="${r1(note.textY - noteSize * 0.35)}" stroke="${t.muted}" stroke-width="1" stroke-dasharray="1 3" opacity="0.8"/>` +
    `<circle cx="${r1(note.x)}" cy="${r1(note.y)}" r="2.6" fill="${t.bg}" stroke="${t.accent}" stroke-width="1.4"/>` +
    set(note.x + (note.onLeft ? -6 : 6), r1(note.textY), note.text, { size: noteSize, font: 'italic', fill: t.sub, anchor: note.onLeft ? 'end' : 'start' })).join('');

  // Glints on the highest crests, well apart from each other.
  const crests = [];
  for (let i = 2; i < n - 2; i++) {
    const y = surface.y(i);
    if (y < surface.y(i - 2) && y <= surface.y(i + 2) && y < base - height * 0.3) crests.push({ x: x(i), y });
  }
  const glints = [];
  for (const c of crests.sort((a, b) => a.y - b.y)) {
    if (glints.length < 3 && glints.every((g) => Math.abs(g.x - c.x) > (narrow ? 34 : 70))) glints.push(c);
  }

  const css = motion(
    '@keyframes sy{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}.sy{animation:sy 6s ease-in-out infinite}' +
    '@keyframes pg{0%{transform:scale(1);opacity:.8}70%,100%{transform:scale(3);opacity:0}}.pg{transform-box:fill-box;transform-origin:center;animation:pg 2.6s ease-out infinite}' +
    ENTER + twinkleRule(0) + breath('se', 0.7, 8) +
    '@keyframes dw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.dw{animation:dw 2.6s .2s cubic-bezier(.4,.5,.3,1) both}',
    '.sy,.pg,.in,.tw,.se,.dw');
  const [nowX, nowY] = surface.end.map(r1);
  const titleLine = fill(cfg.year.title), subLine = fill(cfg.year.sub);
  const body = [
    `<style>${css}</style>`,
    `<defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.steel}" stop-opacity="0.3"/><stop offset="1" stop-color="${t.steel}" stop-opacity="0.02"/></linearGradient></defs>`,
    enter(1.3, `<path class="se" d="${surface.d}L${r1(pad + width)} ${base + 6}L${pad} ${base + 6}Z" fill="url(#sea)"/>`),
    enter(1.7, `<path class="sy" style="animation-delay:-2s;animation-duration:8s" d="${curve(7, 0.36, 2.1).d}" fill="none" stroke="${t.steel}" stroke-width="1" opacity="0.36"/>` +
      `<path class="sy" d="${curve(5, 0.68, 1.1).d}" fill="none" stroke="${t.accent}" stroke-width="1" opacity="0.4"/>`),
    `<path class="dw" pathLength="1" d="${surface.d}" fill="none" stroke="${t.accent}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 1.2" opacity="0.14"/>` +
      `<path class="dw" pathLength="1" d="${surface.d}" fill="none" stroke="${t.accent}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 1.2" opacity="0.3"/>` +
      `<path class="dw" pathLength="1" d="${surface.d}" fill="none" stroke="${t.accentGlow}" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="1 1.2"/>`,
    enter(2.2, marks + glints.map((g, i) => sparkle(r1(g.x), r1(g.y - 9), 3.4, i * 1.3, t.accent)).join('')),
    enter(2.7, `<circle class="pg" cx="${nowX}" cy="${nowY}" r="3" fill="none" stroke="${t.accentGlow}" stroke-width="1.2"/>` +
      `<circle cx="${nowX}" cy="${nowY}" r="3" fill="${t.accentGlow}"/>`),
    enter(0, set(pad + 1, narrow ? 24 : 30, titleLine, { size: narrow ? 17 : 20, fill: t.text })),
    enter(0.15, set(pad + 1, narrow ? 44 : 54, subLine, { size: narrow ? 12.5 : 13.5, font: 'italic', fill: t.muted })),
    enter(2.4, months.filter((m, i) => i % monthGap === 0 && m.x < W - pad - 24).map((m) => set(m.x, base + 30, m.name, { size: 12, font: 'italic', fill: t.muted })).join('')),
  ];
  return svg(W, base + 42, `${titleLine} ${subLine}`, body.join(''));
}

// ---------- photographs ----------
// Embedded (an SVG in an <img> cannot load anything from outside itself) and never cropped: each
// row is justified like a contact sheet, every frame keeps its own proportions, and each row
// runs the full width.
const photoData = await Promise.all((cfg.photos?.items ?? []).map(async (p) => ({ ...p, uri: await embed(p.file) })));

function photos(mode) {
  const narrow = mode === 'narrow';
  const W = narrow ? 420 : 900, pad = narrow ? 10 : 0, gap = narrow ? 8 : 10, inner = W - pad * 2;
  const rows = cfg.photos.rows?.[narrow ? 'narrow' : 'wide'] ?? [photoData.map((_, i) => i)];
  let top = 0, seen = 0;
  const frames = [];
  for (const row of rows) {
    const h = (inner - gap * (row.length - 1)) / row.reduce((sum, i) => sum + photoData[i].w / photoData[i].h, 0);
    let x = pad;
    for (const i of row) {
      const p = photoData[i], w = (h * p.w) / p.h;
      const frame = `x="${r1(x)}" y="${r1(top)}" width="${r1(w)}" height="${r1(h)}"`;
      frames.push(enter(0.12 * seen++, `<clipPath id="ph${i}"><rect ${frame} rx="5"/></clipPath>` +
        `<image href="${p.uri}" ${frame} preserveAspectRatio="none" clip-path="url(#ph${i})"/>` +
        `<rect ${frame} rx="5" fill="none" stroke="${t.line}" opacity="0.8"/>`));
      x += w + gap;
    }
    top += h + gap;
  }
  const bottom = top - gap;
  const capY = Math.round(bottom) + (narrow ? 25 : 28), moreSize = narrow ? 14 : 15.5;
  const moreY = narrow && cfg.photos.more ? capY + 23 : capY;
  const body = [
    `<style>${motion(ENTER, '.in')}</style>`,
    ...frames,
    enter(0.6, set(pad, capY, cfg.photos.caption, { size: narrow ? 13.5 : 15, fill: t.sub, spacing: 0.3 }) +
      (cfg.photos.more
        ? set(W - pad - 12, moreY, cfg.photos.more, { size: moreSize, font: 'italic', fill: t.accent, anchor: 'end' }) +
          `<path transform="translate(${W - pad - 7} ${moreY - 2})" d="M0 0L6 -6M1.6 -6H6V-1.6" fill="none" stroke="${t.accent}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`
        : '')),
  ];
  return svg(W, moreY + 14, photoData.map((p) => p.alt).filter(Boolean).join(' · ') || cfg.photos.caption, body.join(''));
}

// ---------- closing panel ----------
// The wolf again, small, on a patch of horizon; a closing line between two sparkles; then the
// signature, written out and fading, over a line of small capitals and the night ridge.
function footer(mode) {
  const narrow = mode === 'narrow';
  const W = narrow ? 420 : 900;
  const frames = wolfFrames(asleep);
  const s = narrow ? 1.3 : 1.5, w = frames[0].rows[0].length * s, h = frames[0].rows.length * s, top = 16;
  const mark = sprite(WOLF, frames, { x: (W - w) / 2, y: top, s, id: 'c' });
  const eyeCells = [];
  frames[0].rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'e') eyeCells.push([i + 0.5, j + 0.5]); }));
  const eye = eyeCells.length
    ? [(W - w) / 2 + (eyeCells.reduce((a, c) => a + c[0], 0) / eyeCells.length) * s, top + (eyeCells.reduce((a, c) => a + c[1], 0) / eyeCells.length) * s]
    : null;
  const eyeGlow = eye
    ? `<circle class="eg" cx="${r1(eye[0])}" cy="${r1(eye[1])}" r="${r1(s * 8.5)}" fill="url(#eglow)"/>` +
      `<circle cx="${r1(eye[0])}" cy="${r1(eye[1])}" r="${r1(s * 0.6)}" fill="#ffe1e3" opacity="0.55"/>`
    : '';

  // Closing line, centred, with a small sparkle either side.
  const quoteSize = narrow ? 18.5 : 21, quote = cfg.footer.quote;
  const quoteW = typeWidth(quote, { size: quoteSize, spacing: 0.4 });
  const quoteY = top + h + 56;

  // Signature: outline of the script word, scaled to a fixed width, written left to right by a
  // clip that opens across the ink box; after a beat it fades and starts again.
  const signW = narrow ? 190 : 230;
  const sig = typeBounds('vitalist', { size: 100, font: 'script' });
  const sigPath = typePath(0, 0, 'vitalist', { size: 100, font: 'script' });
  const k = signW / sig.width, signH = sig.height * k;
  const signX = (W - signW) / 2, signTop = quoteY + 34;
  const tx = signX - sig.minX * k, ty = signTop - sig.minY * k;
  const caption = fill(cfg.footer.caption);
  const capY = Math.round(signTop + signH + 28);
  const bandY = Math.round(capY + 22), bandH = narrow ? 106 : 132;

  const css = motion(
    RIPPLE +
    '@keyframes sw{0%,6%{transform:scaleX(0)}34%,88%{transform:scaleX(1)}100%{transform:scaleX(0)}}' +
    `.sw{transform-box:fill-box;transform-origin:left center;animation:sw 14s cubic-bezier(.45,.1,.3,1) infinite}` +
    '@keyframes sg{0%,82%{opacity:1}93%,100%{opacity:0}}.sg{animation:sg 14s linear infinite}' +
    '@keyframes dr{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.dr{animation:dr 2.6s 3.4s cubic-bezier(.4,.5,.3,1) both}' +
    twinkleRule(0.25) + '@keyframes st{0%,100%{opacity:.25}50%{opacity:.95}}.st{animation:st 4.2s ease-in-out infinite}' +
    '@keyframes ha{0%,100%{opacity:.12}50%{opacity:.5}}.ha{animation:ha 6s ease-in-out infinite}' +
    '@keyframes eg{0%,100%{opacity:.45}50%{opacity:.95}}.eg{animation:eg 3.8s ease-in-out infinite}' +
    ENTER,
    '.rp,.sw,.sg,.dr,.tw,.st,.ha,.eg,.in');
  const spark = (x, y, r, delay) => sparkle(x, y, r, delay, t.accent);
  const body = [
    `<style>${mark.css}${css}</style>`,
    mark.svg + eyeGlow,
    ripples(W / 2, top + h + 2, narrow ? [40, 22, 10] : [46, 26, 12]),
    spark(W / 2 - quoteW / 2 - 15, quoteY - quoteSize * 0.3, 3.4, 0),
    spark(W / 2 + quoteW / 2 + 15, quoteY - quoteSize * 0.3, 3.4, 1.8),
    set(W / 2, quoteY, quote, { size: quoteSize, fill: t.sub, anchor: 'middle', spacing: 0.4 }),
    `<defs><radialGradient id="eglow"><stop offset="0" stop-color="${t.accentGlow}" stop-opacity="0.66"/><stop offset="0.45" stop-color="${t.accent}" stop-opacity="0.24"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient><clipPath id="sclip"><rect class="sw" x="${r1(signX - 12)}" y="${r1(signTop - 12)}" width="${r1(signW + 24)}" height="${r1(signH + 24)}"/></clipPath></defs>`,
    `<g class="sg"><g clip-path="url(#sclip)"><g transform="translate(${r1(tx)} ${r1(ty)}) scale(${Math.round(k * 1e4) / 1e4})"><path fill="${t.text}" d="${sigPath.d}"/></g></g></g>`,
    // A small swash under the signature, drawn once the word has been written: a soft bleed, then the ink.
    `<path class="dr" pathLength="1" d="M${r1(signX + signW * 0.08)} ${r1(capY - 16)}c${r1(signW * 0.24)} 4 ${r1(signW * 0.5)} -4 ${r1(signW * 0.78)} 1" fill="none" stroke="${t.accent}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 1.2" opacity="0.14"/>` +
      `<path class="dr" pathLength="1" d="M${r1(signX + signW * 0.08)} ${r1(capY - 16)}c${r1(signW * 0.24)} 4 ${r1(signW * 0.5)} -4 ${r1(signW * 0.78)} 1" fill="none" stroke="${t.accent}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1 1.2" opacity="0.9"/>`,
    enter(0.6, set(W / 2, capY, caption, { size: narrow ? 8.5 : 9, fill: t.muted, spacing: 1.4, anchor: 'middle' })),
    // The band fades out at both ends rather than stopping at the edge.
    `<defs><linearGradient id="fade"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.07" stop-color="#fff"/><stop offset="0.93" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="edge" maskUnits="userSpaceOnUse" x="0" y="${bandY}" width="${W}" height="${bandH}"><rect x="0" y="${bandY}" width="${W}" height="${bandH}" fill="url(#fade)"/></mask></defs>`,
    enter(0.4, `<g mask="url(#edge)"><g transform="translate(0 ${bandY})">${ridge(wh, { w: W, h: bandH, narrow, moonPhase })}</g></g>`),
  ];
  return svg(W, bandY + bandH, `${quote} — ${cfg.name}`, body.join(''));
}

// ---------- the toolkit line ----------
// Each chip is its own small image so each can be its own link; `plain` is the lead-in word.
function chip(text, { plain = false, color } = {}) {
  const size = 15, font = plain ? 'regular' : 'italic';
  const textW = typeWidth(text, { size, font });
  const dot = !plain && color;
  const w = Math.ceil(textW + (dot ? 35 : 24)), h = 26;
  const body = (plain ? '' : `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${(h - 1) / 2}" fill="#080c13" stroke="${t.line}"/>`) +
    (dot ? `<circle cx="13" cy="13" r="2.6" fill="${color}"/>` : '') +
    set(plain ? 0 : dot ? 23 : 12, 18, text, { size, font, fill: plain ? t.muted : t.sub });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(text)}"><title>${esc(text)}</title>${body}</svg>\n`;
}

// ---------- write assets ----------
const GH = 'https://github.com';
const args = process.argv.slice(2);
const pinOnly = args.includes('--pin');
const assetsOnly = args.includes('--assets-only');
const assets = new URL('assets/', root);

const workNames = ownWorks.map((item) => `work-${slug(item.repo.split('/')[1])}`);
// Panels that come in a wide and a narrow cut, in a fixed order so the digest is stable.
const panelNames = ['portrait', 'hero', 'label-works', ...workNames, 'label-year', 'year', 'label-photos', 'photos', 'footer'];
const chipNames = ['chip--toolkit', ...(cfg.chips || []).map((c) => `chip-${slug(c.slug)}`)];
const drawFor = (name) => {
  if (name === 'portrait') return portrait;
  if (name === 'hero') return hero;
  if (name === 'label-works') return (mode) => label(mode, cfg.labels.works.title, cfg.labels.works.sub);
  if (name.startsWith('work-')) {
    const item = ownWorks.find((w) => `work-${slug(w.repo.split('/')[1])}` === name);
    return (mode) => work(mode, item, ownWorks.indexOf(item));
  }
  if (name === 'label-year') return (mode) => label(mode, cfg.labels.year.title, cfg.labels.year.sub);
  if (name === 'year') return year;
  if (name === 'label-photos') return (mode) => label(mode, cfg.labels.photos.title, cfg.labels.photos.sub);
  if (name === 'photos') return photos;
  if (name === 'footer') return footer;
  return null;
};

// One digest over every image, always read back from disk in the same order, so a plain render
// and `--pin` agree on whether the art changed.
async function digestAssets() {
  const hash = createHash('sha1');
  const feed = async (name) => {
    const content = await readFile(new URL(`${name}.svg`, assets), 'utf8');
    hash.update(`${name}\n${content}`);
  };
  for (const name of panelNames) {
    await feed(name);
    await feed(`${name}-narrow`);
  }
  for (const name of chipNames) await feed(name);
  return hash.digest('hex').slice(0, 16);
}

let files = 0;
const chips = [
  ['chip--toolkit', chip(cfg.labels.toolkit, { plain: true })],
  ...(cfg.chips || []).map((c) => [`chip-${slug(c.slug)}`, chip(c.label, { color: c.color })]),
];

if (!pinOnly) {
  await rm(assets, { recursive: true, force: true });
  await mkdir(assets, { recursive: true });
  for (const name of panelNames) {
    const draw = drawFor(name);
    if (!draw) continue;
    for (const mode of ['wide', 'narrow']) {
      const file = `${name}${mode === 'narrow' ? '-narrow' : ''}`;
      await writeFile(new URL(`${file}.svg`, assets), draw(mode));
      files++;
    }
  }
  for (const [name, content] of chips) {
    await writeFile(new URL(`${name}.svg`, assets), content);
    files++;
  }
  console.log(`rendered ${files} SVGs — ${season}, ${asleep ? 'asleep' : 'awake'}, moon ${Math.round(moonPhase * 100)}%`);
}
if (assetsOnly) process.exit(0);

// ---------- write README.md ----------
// The README addresses the images by commit, not by branch: a branch's raw copy can lag for
// minutes after a push, while a commit's files never change. A plain render keeps the commit the
// README already names; `--pin`, run once the images are committed, moves it to HEAD if the
// digest below no longer matches.
const readmePath = new URL('README.md', root);
const before = await readFile(readmePath, 'utf8').catch(() => '');
const digest = await digestAssets();
let ref = (before.match(/\/([0-9a-f]{40})\/assets\//) || [])[1] || 'main';
let pinnedFor = (before.match(/<!-- images: ([0-9a-f]+) -->/) || [])[1] || '';
if (pinOnly && pinnedFor !== digest) {
  ref = execSync('git rev-parse HEAD', { cwd: fileURLToPath(root), encoding: 'utf8' }).trim();
  pinnedFor = digest;
} else if (!pinOnly) {
  pinnedFor = digest;
}
const RAW = `https://raw.githubusercontent.com/${cfg.user}/${cfg.user}/${ref}/assets`;
const url = (file) => `${RAW}/${file}.svg`;
const pic = (name, alt) =>
  `<picture><source media="(max-width: 600px)" srcset="${url(`${name}-narrow`)}"><img src="${url(name)}" alt="${esc(alt)}" width="100%"></picture>`;
const link = (href, inner) => `<a href="${href}">${inner}</a>`;
const home = (inner) => (cfg.site?.url ? link(cfg.site.url, inner) : inner);
const reposUrl = `${GH}/${cfg.user}?tab=repositories`;
const chipHref = (c) => (c.query ? `${GH}/search?q=${encodeURIComponent(`user:${cfg.user} ${c.query}`)}&type=repositories` : reposUrl);

const also = [
  chip(`toolkit`, { plain: true }).length ? `<img src="${url('chip--toolkit')}" alt="${esc(cfg.labels.toolkit)}" height="26">` : '',
  ...(cfg.chips || []).map((c) => link(chipHref(c), `<img src="${url(`chip-${slug(c.slug)}`)}" alt="${esc(c.label)}" height="26">`)),
].filter(Boolean).join('\n  ');

const readme = `<!-- Generated by scripts/render-profile.mjs from data/profile.json. Edit the config, not this file. -->
<!-- images: ${pinnedFor} -->

<p>
  ${home(pic('portrait', `${cfg.name} — ${portraitData.alt || cfg.tagline}`))}
  ${home(pic('hero', `${cfg.name} — ${cfg.motto.text} ${cfg.motto.note}. ${lately} ${numbers.repos} ${cfg.stats.caption}`))}
</p>

<p>
  ${pic('label-works', `${cfg.labels.works.title} — ${cfg.labels.works.sub}`)}
${ownWorks.map((p, i) => `  ${link(`${GH}/${p.repo}`, pic(workNames[i], `${p.repo}: ${p.desc}`))}`).join('\n')}
</p>

<p>
  ${also}
</p>

<p>
  ${pic('label-year', `${cfg.labels.year.title} — ${cfg.labels.year.sub}`)}
  ${pic('year', `${fill(cfg.year.title)} ${fill(cfg.year.sub)}`)}
</p>

<p>
  ${pic('label-photos', `${cfg.labels.photos.title} — ${cfg.labels.photos.sub}`)}
  ${link(reposUrl, pic('photos', photoData.map((p) => p.alt).filter(Boolean).join(' · ') || cfg.photos.caption))}
</p>

<p>
  ${home(pic('footer', `${cfg.footer.quote} — ${cfg.name}`))}
</p>
`;
await writeFile(readmePath, readme);
console.log(pinOnly
  ? `README ${readme === before ? 'already points at the current images' : `now points at ${ref.slice(0, 7)}`}`
  : `README pinned for ${digest}`);
