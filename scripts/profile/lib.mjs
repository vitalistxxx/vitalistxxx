// Shared palette, tiny helpers and SVG primitives for the profile art.
export const P = {
  bg: '#04060f',
  bgDeep: '#02030a',
  panel: '#080e1c',
  panelHi: '#0c1427',
  border: '#1b2947',
  borderHi: '#2b3f68',
  text: '#f3f6ff',
  sub: '#b4c1e0',
  muted: '#7f90b4',
  dim: '#56678c',
  faint: '#33425f',
  violet: '#8b7cf6',
  violetSoft: '#c4b5fd',
  blue: '#5b8cff',
  cyan: '#5fd8ff',
  cyanDeep: '#38bdf8',
  pink: '#ff7eb6',
  amber: '#f6c177',
  mint: '#5eead4',
  green: '#5fa04e',
  gold: '#f7df1e'
};

export const FONT = {
  serif: "'Cormorant Garamond','Palatino Linotype','Book Antiqua','Iowan Old Style',Georgia,'Times New Roman',serif",
  mono: "'JetBrains Mono','Cascadia Code','SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace",
  sans: "'Segoe UI',Inter,'Helvetica Neue',Helvetica,Arial,sans-serif",
  fa: "Tahoma,'Segoe UI','Noto Sans Arabic',sans-serif"
};

export const ACCENTS = {
  violet: { hex: P.violet, soft: P.violetSoft, glow: '#5b4bff', second: P.cyan },
  amber: { hex: P.amber, soft: '#ffe0b2', glow: '#ff9e5e', second: P.pink },
  cyan: { hex: P.cyan, soft: '#a6eaff', glow: '#2c8fff', second: P.violet }
};

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const f = (n) => (Math.round(n * 100) / 100).toString();

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function starfield({ x = 0, y = 0, w = 900, h = 160, count = 70, seed = 1, exclude = [], keep = null }) {
  const rnd = seeded(seed);
  const colors = ['#dfe8ff', '#a9bcff', '#8ea6ff', '#ffffff', '#7fdcff', '#c7b6ff', '#ffe4f1'];
  let out = '';
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 8) {
    guard++;
    const sx = x + rnd() * w;
    const sy = y + Math.pow(rnd(), 1.22) * h;
    if (exclude.some(([cx, cy, rr]) => (sx - cx) ** 2 + (sy - cy) ** 2 < rr * rr)) continue;
    if (keep && !keep(sx, sy)) continue;
    placed++;
    const big = rnd() > 0.92;
    const rad = big ? 1.25 + rnd() * 0.7 : 0.35 + rnd() * 0.85;
    const col = colors[Math.floor(rnd() * colors.length)];
    const op = 0.22 + rnd() * 0.62;
    const tw = rnd() > 0.64 ? ` class="tw${Math.floor(rnd() * 3)}"` : '';
    out += `<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(rad)}" fill="${col}" opacity="${f(op)}"${tw}/>`;
    if (big) {
      out += `<path d="M${f(sx - 4.5)},${f(sy)} H${f(sx + 4.5)} M${f(sx)},${f(sy - 4.5)} V${f(sy + 4.5)}" stroke="${col}" stroke-width=".6" opacity="${f(op * 0.55)}"/>`;
    }
  }
  return out;
}

export const MOTION_CSS = `
.tw0{animation:tw 3.8s ease-in-out infinite}
.tw1{animation:tw 5.4s ease-in-out -1.8s infinite}
.tw2{animation:tw 7.2s ease-in-out -3.6s infinite}
@keyframes tw{0%,100%{opacity:.22}50%{opacity:1}}
.blink{animation:blink 1.15s step-end infinite}
@keyframes blink{0%,55%{opacity:1}56%,100%{opacity:0}}
.blinkSoft{animation:blinkSoft 3.2s ease-in-out infinite}
@keyframes blinkSoft{0%,100%{opacity:.35}50%{opacity:1}}
.steam{animation:steam 4.2s ease-in-out infinite}
.steam2{animation-delay:-1.4s}
.steam3{animation-delay:-2.7s}
@keyframes steam{0%{opacity:0;transform:translateY(3px)}35%{opacity:.48}100%{opacity:0;transform:translateY(-9px)}}
.rain{animation:rain 1.9s linear infinite}
.rain2{animation-duration:2.5s;animation-delay:-.8s}
.rain3{animation-duration:3.1s;animation-delay:-1.6s}
@keyframes rain{0%{opacity:0;transform:translate(0,-8px)}18%{opacity:.34}100%{opacity:0;transform:translate(-9px,28px)}}
.beamPulse{animation:beamPulse 8s ease-in-out infinite}
@keyframes beamPulse{0%,100%{opacity:.74}48%{opacity:1}}
.screenPulse{animation:screenPulse 5.5s ease-in-out infinite}
@keyframes screenPulse{0%,100%{opacity:.82}50%{opacity:1}}
.neonPulse{animation:neonPulse 5s ease-in-out infinite}
@keyframes neonPulse{0%,100%{opacity:.86}45%{opacity:1}52%{opacity:.78}60%{opacity:1}}
@media (prefers-reduced-motion:reduce){*{animation:none !important}}
`;

export function svgDoc(w, h, label, defs, css, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
${defs ? `<defs>${defs}</defs>` : ''}${css ? `<style>${css}</style>` : ''}
${body}
</svg>
`;
}

export const bgRect = (w, h, fill = P.bg) => `<rect width="${w}" height="${h}" fill="${fill}"/>`;

// Word-wrap for small SVG captions. `pxPerChar` is an average width estimate.
export function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function pillBody(chip) {
  const len = chip.label.length;
  const w = Math.ceil(40 + len * 6.85);
  return {
    width: w,
    body: `<rect x=".5" y=".5" width="${w - 1}" height="25" rx="12.5" fill="#08101f" stroke="#1f2e4e"/>
<path d="M13,4.5 H${w - 13}" stroke="#ffffff" stroke-opacity=".07" stroke-linecap="round"/>
<circle cx="15.5" cy="13" r="5" fill="${chip.color}" opacity=".14"/>
<circle cx="15.5" cy="13" r="2.1" fill="${chip.color}"/>
<text x="24" y="16.6" font-family="${FONT.mono}" font-size="9.3" letter-spacing="1.15" fill="#d2dcf2">${esc(chip.label.toUpperCase())}</text>`
  };
}

// Small pill used in the toolkit strip. Returns { svg, width }.
export function pillSvg(chip) {
  const { body, width: w } = pillBody(chip);
  const label = `${chip.label} — toolkit`;
  return { svg: svgDoc(w, 26, label, '', '', bgRect(w, 26) + body), width: w };
}

// Four-point pixel-ish sparkle used as a motif in several scenes.
export const sparkle = (x, y, s = 1, fill = P.amber, extra = '') =>
  `<path d="M${f(x)},${f(y - 7 * s)} L${f(x + 2 * s)},${f(y - 2 * s)} L${f(x + 7 * s)},${f(y)} L${f(x + 2 * s)},${f(y + 2 * s)} L${f(x)},${f(y + 7 * s)} L${f(x - 2 * s)},${f(y + 2 * s)} L${f(x - 7 * s)},${f(y)} L${f(x - 2 * s)},${f(y - 2 * s)} Z" fill="${fill}" ${extra}/>`;
