// Cover scenes: the night-coast portrait and the name/hero block.
import { P, FONT, esc, f, seeded, starfield, MOTION_CSS, svgDoc, sparkle } from './lib.mjs';

export function renderPortrait(stats) {
  const W = 900, H = 310;
  const rnd = seeded(150965924);
  const clip = `<clipPath id="ptClip"><path d="M18,0 H882 Q900,0 900,18 V310 H0 V18 Q0,0 18,0 Z"/></clipPath>`;
  const defs = `${clip}
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04060f"/><stop offset=".45" stop-color="#050a1c"/><stop offset=".8" stop-color="#08132d"/><stop offset="1" stop-color="#0b1a3d"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1430"/><stop offset=".35" stop-color="#061026"/><stop offset="1" stop-color="#02040b"/></linearGradient>
  <linearGradient id="auroraA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4cd7ff" stop-opacity="0"/><stop offset=".25" stop-color="#4cd7ff" stop-opacity=".8"/><stop offset=".62" stop-color="#8b7cf6" stop-opacity=".85"/><stop offset="1" stop-color="#ff7eb6" stop-opacity="0"/></linearGradient>
  <linearGradient id="auroraB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8b7cf6" stop-opacity="0"/><stop offset=".4" stop-color="#7c6cff" stop-opacity=".8"/><stop offset=".8" stop-color="#4cd7ff" stop-opacity=".6"/><stop offset="1" stop-color="#4cd7ff" stop-opacity="0"/></linearGradient>
  <radialGradient id="moonHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c7d9ff" stop-opacity=".34"/><stop offset=".42" stop-color="#9fb9ff" stop-opacity=".12"/><stop offset="1" stop-color="#9fb9ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="lampHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe1a6" stop-opacity=".65"/><stop offset=".45" stop-color="#f6c177" stop-opacity=".2"/><stop offset="1" stop-color="#f6c177" stop-opacity="0"/></radialGradient>
  <linearGradient id="beam" x1="93" y1="96" x2="580" y2="96" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".52"/><stop offset=".28" stop-color="#f6c177" stop-opacity=".2"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></linearGradient>
  <linearGradient id="towerGrad" x1="82" y1="0" x2="105" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050a17"/><stop offset=".55" stop-color="#0b142a"/><stop offset="1" stop-color="#2a426f"/></linearGradient>
  <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#123b5c"/><stop offset=".55" stop-color="#13204a"/><stop offset="1" stop-color="#3a1d63"/></linearGradient>
  <radialGradient id="devGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4cd7ff" stop-opacity=".4"/><stop offset=".42" stop-color="#5b6cff" stop-opacity=".18"/><stop offset="1" stop-color="#5b6cff" stop-opacity="0"/></radialGradient>
  <radialGradient id="horizonGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7c6cff" stop-opacity=".22"/><stop offset="1" stop-color="#7c6cff" stop-opacity="0"/></radialGradient>
  <linearGradient id="bottomFade" x1="0" y1="250" x2="0" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#04060f" stop-opacity="0"/><stop offset="1" stop-color="#04060f" stop-opacity=".98"/></linearGradient>
  <filter id="blurXL" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="15"/></filter>
  <filter id="blurL" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="glowS" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

  const stars = starfield({ x: 8, y: 8, w: 884, h: 150, count: 104, seed: 20231115, exclude: [[741, 62, 25]], keep: (x, y) => y < 166 });

  let moonTrail = '';
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const w = 12 + t * 42 + rnd() * 12;
    const x = 741 - w / 2 + (rnd() - 0.5) * 14;
    const y = 192 + i * 6.1;
    moonTrail += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(1.4 + rnd() * 1.2)}" rx=".7" fill="#a9c0ff" opacity="${f(0.32 * (1 - t * 0.7))}"/>`;
  }

  let glints = '';
  for (let i = 0; i < 46; i++) {
    const x = 30 + rnd() * 840;
    const y = 192 + rnd() * 105;
    const w = 7 + rnd() * 38;
    const c = rnd() > 0.72 ? '#5fd8ff' : rnd() > 0.6 ? '#8b7cf6' : rnd() > 0.52 ? '#f6c177' : '#7f9cff';
    glints += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="1.1" rx=".55" fill="${c}" opacity="${f(0.05 + rnd() * 0.16)}"/>`;
  }

  let waves = '';
  for (let i = 0; i < 5; i++) {
    const y = 205 + i * 17;
    waves += `<path d="M${40 + rnd() * 80},${y} q60,-4 120,0 t120,0 t120,0" fill="none" stroke="#1b3562" stroke-width=".8" opacity=".3"/>`;
  }

  let cliffLights = '';
  for (const [x, y, rr, c] of [[26, 165, 1.1, '#f6c177'], [44, 172, 0.9, '#ff7eb6'], [63, 171, 1.1, '#f6c177'], [160, 169, 1, '#f6c177'], [178, 177, 0.9, '#5fd8ff']]) {
    cliffLights += `<circle cx="${x}" cy="${y}" r="${f(rr * 2.8)}" fill="${c}" opacity=".12"/><circle cx="${x}" cy="${y}" r="${rr}" fill="${c}" opacity=".86"/>`;
  }

  const screenLines = [
    [642, 234, 660, 236, '#5fd8ff', ''],
    [641, 239, 668, 242, '#c4b5fd', ''],
    [637, 243, 654, 245, '#ff9ecb', ''],
    [647, 247, 667, 250, '#e6f8ff', 'blink']
  ]
    .map(([x1, y1, x2, y2, c, cls]) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${c}" stroke-width="1.45" stroke-linecap="round" opacity="${cls ? 0.7 : 0.9}" class="${cls}"/>`)
    .join('');

  let reeds = '';
  for (const [x, h, bend, c] of [[12, 54, 9, '#0a1428'], [24, 42, -7, '#0c1930'], [36, 36, 5, '#081120'], [878, 50, -8, '#0a1428'], [890, 40, 6, '#0c1930'], [902, 32, -5, '#081120']]) {
    reeds += `<path d="M${x},312 C${x + bend * 0.3},${312 - h * 0.45} ${x + bend},${312 - h * 0.8} ${x + bend * 1.2},${312 - h}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`;
  }

  const body = `<g clip-path="url(#ptClip)">
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${stars}
${sparkle(590, 34, 0.75, '#dfe8ff', 'opacity=".8" class="tw1"')}
${sparkle(186, 46, 0.6, '#b9adff', 'opacity=".75" class="tw2"')}
<ellipse cx="450" cy="192" rx="440" ry="86" fill="url(#horizonGlow)"/>
<g fill="none" stroke-linecap="round" filter="url(#blurXL)" opacity=".56"><path d="M-30,126 C130,38 270,150 450,82 C600,24 735,98 940,58" stroke="url(#auroraA)" stroke-width="46"/></g>
<g fill="none" stroke-linecap="round" filter="url(#blurL)" opacity=".46"><path d="M-40,92 C150,22 300,126 520,64 C650,28 790,72 930,46" stroke="url(#auroraB)" stroke-width="20"/></g>
<path d="M-20,116 C150,42 290,128 470,72 C610,28 760,82 920,58" fill="none" stroke="#b6d9ff" stroke-width=".8" opacity=".16"/>

<circle cx="741" cy="62" r="76" fill="url(#moonHalo)"/>
<circle cx="741" cy="62" r="17" fill="#e9f0ff" filter="url(#glowS)"/>
<circle cx="747.4" cy="58.2" r="16.3" fill="#050a1b"/>

<g class="beamPulse"><polygon points="93,96 590,52 590,138" fill="url(#beam)"/><polygon points="93,96 0,74 0,120" fill="url(#beam)" opacity=".45"/></g>

<rect x="0" y="186" width="${W}" height="${H - 186}" fill="url(#sea)"/>
${moonTrail}${glints}${waves}
<rect x="0" y="186" width="${W}" height="1" fill="#355089" opacity=".55"/>

<path d="M0,190 V154 L26,148 L55,160 L82,144 L111,150 L141,166 L183,176 L232,184 L286,190 Z" fill="#030711"/>
<path d="M0,190 V169 L30,164 L61,176 L98,170 L132,181 L174,190 Z" fill="#060c1a"/>
${cliffLights}
<circle cx="93" cy="95" r="30" fill="url(#lampHalo)"/>
<path d="M82,150 L86,107 H100 L104,150 Z" fill="url(#towerGrad)"/>
<rect x="85.5" y="118" width="15" height="4" fill="#243c68" opacity=".65"/><rect x="84" y="132" width="18" height="4" fill="#243c68" opacity=".55"/>
<rect x="82.5" y="102" width="21" height="4.2" rx="1.5" fill="#101b36"/>
<path d="M86,91 H100 V102 H86 Z" fill="#ffe2a8" filter="url(#glowS)"/>
<path d="M85,91 L93,79 L101,91 Z" fill="#0d1730"/><path d="M93,79 V73" stroke="#2b426e" stroke-width="1.2" stroke-linecap="round"/>
<path d="M84,144 L86.5,113 M96,110 V142" stroke="#5e7db5" stroke-width=".7" opacity=".35"/>

<g opacity=".92">
  <path d="M298,189 Q313,196 334,189 L329,184 H305 Z" fill="#02050d"/>
  <path d="M316,184 V157" stroke="#0b1630" stroke-width="1.4"/>
  <path d="M317,160 L336,182 H317 Z" fill="#0d1934" opacity=".95"/>
  <circle cx="316" cy="156" r="5" fill="#f6c177" opacity=".14"/><circle cx="316" cy="156" r="1.3" fill="#ffd79a"/>
  <rect x="303" y="196" width="25" height="1.2" rx=".6" fill="#7f9cff" opacity=".18"/>
</g>

<path d="M508,310 C540,282 566,266 604,259 C642,251 681,246 720,247 C772,248 820,260 900,276 V310 Z" fill="#02040c"/>
<path d="M508,310 C540,282 566,266 604,259 C642,251 681,246 720,247 C772,248 820,260 900,276" fill="none" stroke="#233960" stroke-width="1" opacity=".5"/>

<ellipse cx="654" cy="238" rx="132" ry="62" fill="url(#devGlow)" class="screenPulse"/>
<rect x="612" y="250" width="58" height="2.5" rx="1.2" fill="#5fd8ff" opacity=".16"/>

<path d="M704,252 C690,246 678,249 670,255 L657,266 C653,270 657,275 663,272 L687,260 C702,259 716,259 728,256 Z" fill="#03060f"/>
<path d="M694,205 C707,201 721,209 728,223 C734,236 738,246 736,252 L704,252 C707,239 703,227 692,217 Z" fill="#030711"/>
<path d="M689,207 C679,201 677,187 683,177 C690,167 705,164 715,172 C723,179 724,190 719,199 C714,207 705,211 697,210 Z" fill="#030711"/>
<path d="M684,181 C680,186 680,192 683,197 C686,201 690,204 695,205" fill="none" stroke="#33507f" stroke-width="1" opacity=".65"/>
<path d="M688,170 C699,165 711,169 718,177" fill="none" stroke="#6b8fd9" stroke-width="1.1" opacity=".32"/>
<path d="M708,213 C715,224 721,238 723,250" fill="none" stroke="#101b33" stroke-width="1" opacity=".8"/>

<path d="M730,244 C712,243 693,246 681,251 C676,255 677,263 681,278 L686,291 L695,290 L692,267 C697,261 712,260 730,259 Z" fill="#02050d"/>
<path d="M725,244 C708,244 693,247 682,252" fill="none" stroke="#31507f" stroke-width="1" opacity=".5"/>

<path d="M703,214 C693,219 683,228 675,234 C670,237 667,239 665,241" fill="none" stroke="#030711" stroke-width="11" stroke-linecap="round"/>
<path d="M698,211 C688,217 679,225 672,231" fill="none" stroke="#4a7fb8" stroke-width="1.1" stroke-linecap="round" opacity=".45"/>

<path d="M629,247 L683,255 L689,252" fill="none" stroke="#27416b" stroke-width="2.2" stroke-linecap="round"/>
<path d="M636,224 L679,231 L673,254 L630,247 Z" fill="#071226" stroke="#5fd8ff" stroke-width="1.35" stroke-linejoin="round"/>
<path d="M640,228 L675,233 L670,250 L635,245 Z" fill="url(#screenGrad)"/>
${screenLines}
<ellipse cx="654" cy="240" rx="66" ry="30" fill="#4cd7ff" opacity=".09"/>

${reeds}
<rect y="250" width="${W}" height="60" fill="url(#bottomFade)"/>
<circle cx="32" cy="291" r="2.2" fill="#8b7cf6" class="tw0"/>
<text x="42" y="294" font-family="${FONT.mono}" font-size="8.6" letter-spacing="2.7" fill="#9fb0d3">THE QUIET HOURS</text>
<text x="870" y="294" text-anchor="end" font-family="${FONT.mono}" font-size="8.2" letter-spacing="2.2" fill="#6f80a4">AFTER DARK · EST. ${new Date(stats.profile.createdAt).getFullYear()}</text>
</g>`;

  return svgDoc(W, H, 'Night coast with a crescent moon, aurora, a lighthouse beam, and a coder working by the glow of a laptop — the quiet hours', defs, MOTION_CSS, body);
}

function heroMeta(stats) {
  const total = stats.contributions.total;
  const originals = stats.repositories.filter((r) => !r.isFork && r.name !== stats.profile.login).length;
  return [
    `EST. ${new Date(stats.profile.createdAt).getUTCFullYear()}`,
    `${stats.profile.publicRepos} PUBLIC REPOS`,
    `${originals} ORIGINAL BUILDS`,
    `${total} CONTRIBUTIONS IN THE LAST YEAR`
  ];
}

export function renderHero(stats, config, narrow = false) {
  const meta = heroMeta(stats);
  if (narrow) {
    const W = 520, H = 316;
    const clip = `<clipPath id="hnClip"><path d="M0,0 H520 V298 Q520,316 502,316 H18 Q0,316 0,298 Z"/></clipPath>`;
    const defs = `${clip}<radialGradient id="hnGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4b3fd6" stop-opacity=".3"/><stop offset="1" stop-color="#4b3fd6" stop-opacity="0"/></radialGradient>`;
    const typ = `<style>${MOTION_CSS}
.type{opacity:0;animation:typeCycle 20s steps(1,end) infinite}.t0{animation-delay:0s}.t1{animation-delay:5s}.t2{animation-delay:10s}.t3{animation-delay:15s}
@keyframes typeCycle{0%,19.9%{opacity:1}20%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.type{animation:none;opacity:0}.t0{opacity:1}}</style>`;
    const stars = starfield({ x: 14, y: 10, w: 492, h: 200, count: 34, seed: 44, exclude: [[260, 86, 150]] });
    const typeLines = config.typing
      .map((t, i) => `<text class="type t${i}" x="260" y="202" text-anchor="middle" font-family="${FONT.mono}" font-size="11.8" fill="#d5dff7"><tspan fill="#5fd8ff">❯ </tspan>${esc(t)}</text>`)
      .join('\n');
    const body = `<g clip-path="url(#hnClip)">
<rect width="${W}" height="${H}" fill="${P.bg}"/>
<ellipse cx="260" cy="110" rx="250" ry="105" fill="url(#hnGlow)"/>
${stars}
<text x="260" y="103" text-anchor="middle" font-family="${FONT.serif}" font-style="italic" font-size="68" font-weight="500" letter-spacing="-1.5" fill="#f5f8ff">${esc(config.displayName)}<tspan font-family="${FONT.mono}" font-style="normal" font-size="22" font-weight="600" letter-spacing="-0.4" dx="3" fill="#a493ff">${esc(config.suffix)}</tspan></text>
<path d="M206,122 H252 M268,122 H314" stroke="#2c3d61" stroke-width=".8"/><rect x="257" y="119" width="6" height="6" rx="1" transform="rotate(45 260 122)" fill="#8b7cf6"/>
<text x="260" y="145" text-anchor="middle" font-family="${FONT.mono}" font-size="8.9" letter-spacing="2.2" fill="#b7c4e2">${esc(config.roles.slice(0, 2).join(' · ').toUpperCase())}</text>
<text x="260" y="162" text-anchor="middle" font-family="${FONT.mono}" font-size="8.9" letter-spacing="2.2" fill="#b7c4e2">${esc(config.roles.slice(2).join(' · ').toUpperCase())}</text>
${typeLines}
<path d="M64,236 H456" stroke="#1b2947" stroke-width=".8"/>
<text x="260" y="262" text-anchor="middle" font-family="${FONT.mono}" font-size="8.1" letter-spacing="1.7" fill="#8b9cbd"><tspan fill="#c4b5fd">${esc(meta[0])}</tspan><tspan fill="#42527a">  ·  </tspan>${esc(meta[1])}<tspan fill="#42527a">  ·  </tspan>${esc(meta[2])}</text>
<text x="260" y="280" text-anchor="middle" font-family="${FONT.mono}" font-size="8.1" letter-spacing="1.7" fill="#7f90b4">${esc(meta[3])}</text>
</g>`;
    return svgDoc(W, H, `${config.displayName}${config.suffix} — ${config.roles.join(' · ')}`, defs, typ, body);
  }

  const W = 900, H = 252;
  const clip = `<clipPath id="hClip"><path d="M0,0 H900 V234 Q900,252 882,252 H18 Q0,252 0,234 Z"/></clipPath>`;
  const defs = `${clip}<radialGradient id="hGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4b3fd6" stop-opacity=".28"/><stop offset="1" stop-color="#4b3fd6" stop-opacity="0"/></radialGradient>`;
  const typ = `<style>${MOTION_CSS}
.type{opacity:0;animation:typeCycle 20s steps(1,end) infinite}.t0{animation-delay:0s}.t1{animation-delay:5s}.t2{animation-delay:10s}.t3{animation-delay:15s}
@keyframes typeCycle{0%,19.9%{opacity:1}20%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.type{animation:none;opacity:0}.t0{opacity:1}}</style>`;
  const stars = starfield({ x: 20, y: 10, w: 860, h: 186, count: 44, seed: 77, exclude: [[450, 92, 230]] });
  const typeLines = config.typing
    .map((t, i) => `<text class="type t${i}" x="450" y="186" text-anchor="middle" font-family="${FONT.mono}" font-size="13.2" fill="#d8e1f8"><tspan fill="#5fd8ff">❯ </tspan>${esc(t)}</text>`)
    .join('\n');
  const body = `<g clip-path="url(#hClip)">
<rect width="${W}" height="${H}" fill="${P.bg}"/>
<ellipse cx="450" cy="112" rx="390" ry="112" fill="url(#hGlow)"/>
${stars}
<g stroke="#2e3f66" stroke-width=".9" opacity=".7"><path d="M30,20 V32 M24,26 H36"/><path d="M870,20 V32 M864,26 H876"/><path d="M30,222 V234 M24,228 H36"/><path d="M870,222 V234 M864,228 H876"/></g>
<text transform="translate(30 205) rotate(-90)" font-family="${FONT.mono}" font-size="7.4" letter-spacing="2.5" fill="#5d6f94" opacity=".75">OPEN SOURCE · AFTER DARK</text>
<text transform="translate(872 110) rotate(90)" font-family="${FONT.mono}" font-size="7.4" letter-spacing="2.5" fill="#5d6f94" opacity=".75">VITALISTXXX · EST. ${new Date(stats.profile.createdAt).getUTCFullYear()}</text>

<text x="450" y="106" text-anchor="middle" font-family="${FONT.serif}" font-style="italic" font-size="86" font-weight="500" letter-spacing="-2" fill="#f6f8ff">${esc(config.displayName)}<tspan font-family="${FONT.mono}" font-style="normal" font-size="27" font-weight="600" letter-spacing="-0.6" dx="5" fill="#a493ff">${esc(config.suffix)}</tspan></text>
<path d="M314,131 H438 M462,131 H586" stroke="#2c3d61" stroke-width=".9"/><rect x="446" y="127" width="8" height="8" rx="1.2" transform="rotate(45 450 131)" fill="#8b7cf6"/>
<text x="450" y="154" text-anchor="middle" font-family="${FONT.mono}" font-size="10.2" letter-spacing="3.3" fill="#b9c6e4">${esc(config.roles.join(' · ').toUpperCase())}</text>
${typeLines}
<path d="M150,212 H750" stroke="#18243e" stroke-width=".8"/>
<text x="450" y="234" text-anchor="middle" font-family="${FONT.mono}" font-size="9" letter-spacing="1.9" fill="#8495b8"><tspan fill="#c4b5fd">${esc(meta[0])}</tspan><tspan fill="#42527a">  ·  </tspan>${esc(meta[1])}<tspan fill="#42527a">  ·  </tspan>${esc(meta[2])}<tspan fill="#42527a">  ·  </tspan>${esc(meta[3])}</text>
</g>`;
  return svgDoc(W, H, `${config.displayName}${config.suffix} — ${config.roles.join(' · ')}. ${config.typing.join('; ')}`, defs, typ, body);
}
