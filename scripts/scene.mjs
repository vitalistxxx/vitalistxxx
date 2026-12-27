// Night scene pieces: the wolf constellation, the animated wolf frames, and the closing ridge.
import { readFileSync } from 'node:fs';
import { r1, rng, esc } from './lib.mjs';

const WOLF_DATA = JSON.parse(readFileSync(new URL('../data/wolf.json', import.meta.url), 'utf8'));
export const WOLF = WOLF_DATA.palette;

/**
 * The wolf's frame loop. `asleep` swaps the red eye for a closed lid and slows the tail.
 * Each frame is { rows, dur } ready for sprite().
 */
export function wolfFrames(asleep = false) {
  const f = WOLF_DATA.frames;
  if (asleep) {
    return [
      { rows: f.blink, dur: 4200 }, { rows: f.tailBlink, dur: 520 },
      { rows: f.blink, dur: 900 }, { rows: f.tailBlink, dur: 520 },
      { rows: f.blink, dur: 4600 },
    ];
  }
  return [
    { rows: f.base, dur: 2300 }, { rows: f.tail, dur: 380 },
    { rows: f.base, dur: 320 }, { rows: f.tail, dur: 380 },
    { rows: f.base, dur: 1700 }, { rows: f.blink, dur: 140 }, { rows: f.base, dur: 200 },
    { rows: f.tail, dur: 380 }, { rows: f.base, dur: 320 }, { rows: f.tail, dur: 380 },
    { rows: f.base, dur: 2300 }, { rows: f.tail, dur: 380 }, { rows: f.base, dur: 320 },
    { rows: f.blink, dur: 140 }, { rows: f.base, dur: 180 },
    { rows: f.tail, dur: 380 }, { rows: f.base, dur: 320 }, { rows: f.tail, dur: 380 },
    { rows: f.base, dur: 2500 },
  ];
}

// Lupus, the wolf, as a faint constellation: stars in a unit box, hairlines index into them.
export const LUPUS = {
  stars: [
    [0.17, 0.40], [0.29, 0.29], [0.42, 0.22], [0.56, 0.28], [0.66, 0.42],
    [0.78, 0.50], [0.72, 0.64], [0.60, 0.60], [0.48, 0.66], [0.35, 0.72],
    [0.20, 0.64], [0.45, 0.84], [0.30, 0.88],
  ],
  lines: [[0, 1, 2, 3, 4, 5], [5, 6, 7, 4], [7, 8, 9, 10, 0], [9, 11, 12, 10], [8, 11]],
};

export function constellation(t, x, y, w, h) {
  const at = ([u, v]) => [r1(x + u * w), r1(y + v * h)];
  const lines = LUPUS.lines.map((line) => `M${line.map((i) => at(LUPUS.stars[i]).join(' ')).join('L')}`).join('');
  return `<path class="cn" d="${lines}" fill="none" stroke="${t.steel}" stroke-width="0.7"/>` +
    LUPUS.stars.map((star, i) => {
      const [sx, sy] = at(star);
      const big = i === 2 || i === 5;
      return `<rect class="st" style="animation-delay:${-i * 0.5}s" x="${sx - (big ? 1.4 : 1)}" y="${sy - (big ? 1.4 : 1)}" width="${big ? 2.8 : 2}" height="${big ? 2.8 : 2}" fill="${t.steelHi}"/>`;
    }).join('');
}

// A jagged ridge line across [x0, x1], returned as an open path (top edge only).
function crest(seed, x0, x1, baseY, amp, step) {
  const random = rng(seed);
  let d = '';
  for (let x = x0; x <= x1 + step; x += step) {
    const n = (random() - 0.5) * 2;
    const peak = random() > 0.78 ? random() * amp * 0.9 : 0;
    const y = baseY - amp * 0.35 - n * amp * 0.45 - peak;
    d += `${d ? 'L' : 'M'}${r1(x)} ${r1(y)}`;
  }
  return d;
}

function pine(x, baseY, h, fill) {
  const w = h * 0.42;
  return `<path fill="${fill}" d="M${r1(x)} ${r1(baseY - h)}L${r1(x + w)} ${r1(baseY)}H${r1(x - w)}Z` +
    `M${r1(x)} ${r1(baseY - h * 0.78)}L${r1(x + w * 1.15)} ${r1(baseY - h * 0.3)}H${r1(x - w * 1.15)}Z` +
    `M${r1(x)} ${r1(baseY - h * 0.45)}L${r1(x + w * 1.35)} ${r1(baseY)}H${r1(x - w * 1.35)}Z"/>`;
}

/**
 * The closing band: layered blue-black night ridges, pines, a blood moon at tonight's phase and
 * one lit red window. Drawn in the piece's own coordinates, already sized for wide or narrow.
 */
export function ridge(t, { w: W, h: H, narrow = false, moonPhase = 0.5 }) {
  const random = rng(narrow ? 31 : 17);
  // Stars above the first ridge.
  let stars = '';
  const count = narrow ? 16 : 30;
  for (let i = 0; i < count; i++) {
    const x = Math.round(random() * W);
    const y = Math.round(random() * H * 0.46);
    const s = random() > 0.85 ? 2 : 1.3;
    stars += `<rect class="st" style="animation-delay:${-r1(random() * 4)}s" x="${x}" y="${y}" width="${s}" height="${s}" fill="${t.steelHi}"/>`;
  }
  // A blood moon at tonight's phase, small, in the upper right, with a crimson bloom in blue air.
  const mx = Math.round(W * (narrow ? 0.8 : 0.74)), my = Math.round(H * (narrow ? 0.33 : 0.32)), mr = narrow ? 6.5 : 8;
  const c = Math.cos(2 * Math.PI * moonPhase), waxing = moonPhase < 0.5;
  const limb = waxing ? 1 : 0, terminator = (c > 0) === waxing ? 0 : 1;
  const lit = `M${mx} ${my - mr}A${mr} ${mr} 0 0 ${limb} ${mx} ${my + mr}A${r1(Math.max(0.1, Math.abs(c) * mr))} ${mr} 0 0 ${terminator} ${mx} ${my - mr}Z`;
  const moon = `<circle cx="${mx}" cy="${my}" r="${r1(mr * 4.2)}" fill="url(#rmglow)"/>` +
    `<circle class="ha" cx="${mx}" cy="${my}" r="${r1(mr * 2.1)}" fill="none" stroke="${t.accent}" stroke-width="1"/>` +
    `<circle cx="${mx}" cy="${my}" r="${mr}" fill="#1a080c" opacity="0.9"/>` +
    `<path d="${lit}" fill="url(#blood)" opacity="0.95"/>` +
    `<g clip-path="url(#rmlit)" fill="#3f090f" opacity="0.42"><ellipse cx="${r1(mx - mr * 0.25)}" cy="${r1(my - mr * 0.15)}" rx="${r1(mr * 0.4)}" ry="${r1(mr * 0.32)}"/><ellipse cx="${r1(mx + mr * 0.3)}" cy="${r1(my + mr * 0.32)}" rx="${r1(mr * 0.32)}" ry="${r1(mr * 0.26)}"/></g>`;

  const farBase = H * 0.56, midBase = H * 0.74, nearBase = H * 0.98;
  const far = crest(11, -30, W + 30, farBase, H * 0.28, narrow ? 34 : 42);
  const mid = crest(23, -30, W + 30, midBase, H * 0.26, narrow ? 30 : 38);
  const near = crest(37, -30, W + 30, nearBase, H * 0.20, narrow ? 26 : 34);
  const close = (line) => `${line}L${r1(W + 30)} ${H}L-30 ${H}Z`;

  // Pines along the middle ridge: two loose stands, never in the centre where the window sits.
  const pines = narrow
    ? [[46, midBase - 2, 26], [64, midBase + 2, 34], [84, midBase + 5, 22], [352, midBase, 26], [376, midBase + 4, 34]]
    : [[120, midBase - 2, 34], [150, midBase + 3, 46], [184, midBase + 7, 30], [640, midBase, 32], [676, midBase + 5, 46], [714, midBase + 8, 28], [742, midBase + 2, 22]];
  const pineSvg = pines.map(([x, y, h]) => pine(x, y, h, '#04070d')).join('');

  // One small window still lit on the far ridge.
  const wx = Math.round(W * (narrow ? 0.3 : 0.33)), wy = Math.round(farBase - H * 0.1) + 6;
  const window = `<g class="tw" style="animation-delay:-1.2s"><circle cx="${wx}" cy="${wy}" r="7" fill="${t.accent}" opacity="0.22"/>` +
    `<rect x="${r1(wx - 1.3)}" y="${r1(wy - 1.6)}" width="2.6" height="3.2" fill="${t.accentGlow}"/></g>`;

  return [
    `<defs>` +
      `<clipPath id="rmlit"><path d="${lit}"/></clipPath>` +
      `<radialGradient id="rmglow"><stop offset="0" stop-color="${t.accentGlow}" stop-opacity="0.5"/><stop offset="0.42" stop-color="${t.accent}" stop-opacity="0.2"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="rmsky"><stop offset="0" stop-color="${t.steel}" stop-opacity="0.26"/><stop offset="0.55" stop-color="${t.steel}" stop-opacity="0.09"/><stop offset="1" stop-color="${t.steel}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="blood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff646b"/><stop offset="0.55" stop-color="${t.accent}"/><stop offset="1" stop-color="#8c1a24"/></linearGradient>` +
      `</defs>`,
    `<circle cx="${Math.round(W * (narrow ? 0.8 : 0.74))}" cy="${Math.round(H * (narrow ? 0.33 : 0.32))}" r="${narrow ? 28 : 36}" fill="url(#rmsky)"/>`,
    stars, moon,
    `<path d="${close(far)}" fill="#0a1322"/><path d="${far}" fill="none" stroke="${t.steel}" stroke-width="1" opacity="0.34"/>`,
    window,
    `<rect x="0" y="${r1(H * 0.62)}" width="${W}" height="1" fill="${t.steel}" opacity="0.1"/>`,
    `<path d="${close(mid)}" fill="#060c16"/>`,
    pineSvg,
    `<rect x="0" y="${r1(H * 0.8)}" width="${W}" height="1" fill="${t.steelHi}" opacity="0.05"/>`,
    `<path d="${close(near)}" fill="#020408"/>`,
  ].join('');
}
