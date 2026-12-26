// "After hours": the night desk scene with a rainy window, glowing monitor,
// a neon Persian sign and a small cat keeping watch.
import { P, FONT, esc, f, seeded, starfield, MOTION_CSS, svgDoc, bgRect, sparkle } from './lib.mjs';

export function renderNightDesk(config) {
  const W = 900, H = 272;
  const rnd = seeded(317);
  const defs = `<clipPath id="ahClip"><rect x="24" y="6" width="852" height="260" rx="18"/></clipPath>
  <clipPath id="winClip"><rect x="50" y="28" width="400" height="188" rx="8"/></clipPath>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1020"/><stop offset=".6" stop-color="#070c18"/><stop offset="1" stop-color="#050812"/></linearGradient>
  <linearGradient id="winSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040818"/><stop offset=".55" stop-color="#08142f"/><stop offset="1" stop-color="#1a2352"/></linearGradient>
  <radialGradient id="winMoonHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c7d9ff" stop-opacity=".35"/><stop offset="1" stop-color="#c7d9ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="cityGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1a3a"/><stop offset="1" stop-color="#030711"/></linearGradient>
  <linearGradient id="deskTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2b4c"/><stop offset="1" stop-color="#0d172e"/></linearGradient>
  <linearGradient id="screenBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06162c"/><stop offset=".55" stop-color="#0b1030"/><stop offset="1" stop-color="#170e2d"/></linearGradient>
  <radialGradient id="monGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4b7cff" stop-opacity=".28"/><stop offset=".55" stop-color="#5b4bff" stop-opacity=".1"/><stop offset="1" stop-color="#5b4bff" stop-opacity="0"/></radialGradient>
  <radialGradient id="neonAura" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff7eb6" stop-opacity=".2"/><stop offset="1" stop-color="#ff7eb6" stop-opacity="0"/></radialGradient>
  <radialGradient id="winWarm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8b6cff" stop-opacity=".34"/><stop offset="1" stop-color="#8b6cff" stop-opacity="0"/></radialGradient>
  <filter id="neonBlur" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="soft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="12"/></filter>`;

  // --- rainy window: sky, stars, moon, skyline, lit windows, rain
  const winStars = starfield({ x: 54, y: 32, w: 392, h: 112, count: 32, seed: 808, exclude: [[392, 62, 15]] });
  const buildings = [
    [50, 156, 30, 60], [82, 138, 26, 78], [110, 162, 34, 54], [146, 146, 24, 70],
    [172, 168, 28, 48], [202, 130, 34, 86], [238, 152, 26, 64], [266, 160, 38, 56],
    [306, 142, 28, 74], [336, 170, 30, 46], [368, 154, 28, 62], [398, 136, 26, 80], [426, 162, 26, 54]
  ];
  let city = '';
  let cityWindows = '';
  const winColors = ['#f6c177', '#5fd8ff', '#ff7eb6', '#b9d4ff', '#f6c177'];
  for (const [bx, by, bw, bh] of buildings) {
    city += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#cityGrad)"/>`;
    city += `<rect x="${bx}" y="${by}" width="${bw}" height="1" fill="#2b4478" opacity=".5"/>`;
    for (let wy = by + 7; wy < 212; wy += 8.5) {
      for (let wx = bx + 4; wx < bx + bw - 4; wx += 6) {
        if (rnd() < 0.33) {
          const col = winColors[Math.floor(rnd() * winColors.length)];
          cityWindows += `<rect x="${f(wx)}" y="${f(wy)}" width="2.4" height="3.2" rx=".5" fill="${col}" opacity="${f(0.35 + rnd() * 0.5)}"/>`;
        }
      }
    }
  }
  let rain = '';
  for (let i = 0; i < 22; i++) {
    const x = 54 + rnd() * 392;
    const y = 30 + rnd() * 165;
    const cls = i % 3 === 0 ? 'rain' : i % 3 === 1 ? 'rain rain2' : 'rain rain3';
    rain += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 6)}" y2="${f(y + 18)}" stroke="#b6d3ff" stroke-width=".8" stroke-linecap="round" opacity=".2" class="${cls}" style="animation-delay:${f(-rnd() * 2.4)}s"/>`;
  }
  const windowScene = `<g clip-path="url(#winClip)">
<rect x="50" y="28" width="400" height="188" fill="url(#winSky)"/>
${winStars}
<circle cx="392" cy="62" r="36" fill="url(#winMoonHalo)"/>
<circle cx="392" cy="62" r="12" fill="#e9f0ff"/><circle cx="397" cy="58.5" r="11.4" fill="#08142f"/>
<ellipse cx="250" cy="214" rx="230" ry="32" fill="url(#winWarm)"/>
${city}${cityWindows}
<path d="M95,138 V124" stroke="#31497a" stroke-width="1.1"/><circle cx="95" cy="122.5" r="2" fill="#ff7eb6" class="blinkSoft"/>
<path d="M220,130 V118" stroke="#31497a" stroke-width="1"/><circle cx="220" cy="116.5" r="1.6" fill="#5fd8ff" class="tw0"/>
${rain}
<path d="M50,204 H450" stroke="#1c3160" stroke-opacity=".35"/>
</g>`;

  // --- monitor code rows
  const rows = [
    [0, [[22, '#8b7cf6', 0.9], [4, '#5fd8ff', 0.65], [44, '#dbe6ff', 0.7], [6, '#5fd8ff', 0.6], [28, '#f6c177', 0.75]]],
    [8, [[28, '#5fd8ff', 0.85], [26, '#dbe6ff', 0.55], [12, '#ff7eb6', 0.75]]],
    [16, [[34, '#5eead4', 0.8], [22, '#dbe6ff', 0.5], [30, '#8b7cf6', 0.75]]],
    [16, [[20, '#f6c177', 0.8], [48, '#dbe6ff', 0.6]]],
    [8, [[16, '#ff7eb6', 0.85], [24, '#5fd8ff', 0.8], [40, '#dbe6ff', 0.5]]],
    [8, [[34, '#8b7cf6', 0.8], [14, '#dbe6ff', 0.6], [24, '#5eead4', 0.7]]],
    [0, [[14, '#5fd8ff', 0.8]]]
  ];
  let code = '';
  rows.forEach(([indent, segs], i) => {
    const base = 134 + i * 8.4;
    code += `<text x="560" y="${f(base + 1)}" font-family="${FONT.mono}" font-size="5.8" fill="#405372">${i + 1}</text>`;
    let x = 576 + indent;
    for (const [w, color, op] of segs) {
      code += `<rect x="${f(x)}" y="${f(base - 3.2)}" width="${w}" height="3.2" rx="1.6" fill="${color}" opacity="${op}"/>`;
      x += w + 3.2;
    }
    if (i === 6) code += `<rect x="${f(x - 1)}" y="${f(base - 4.2)}" width="4" height="5.2" rx="1" fill="#5fd8ff" class="blink"/>`;
  });

  // --- keyboard keys
  let keys = '';
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 13; c++) {
      if (r === 1 && c >= 5 && c <= 8) continue;
      const keyColor = (r + c) % 5 === 0 ? '#2a3c6b' : (r + c) % 7 === 0 ? '#3a2a63' : '#19284a';
      keys += `<rect x="${558 + c * 11.2}" y="${217.4 + r * 5.3}" width="8.4" height="3.6" rx="1.1" fill="${keyColor}"/>`;
    }
    if (r === 1) keys += `<rect x="${558 + 5 * 11.2}" y="222.7" width="42" height="3.6" rx="1.1" fill="#1f3158"/>`;
  }

  // --- steam
  const steam = `<g fill="none" stroke="#b9cdf0" stroke-width="1.3" stroke-linecap="round">
<path d="M485,194 C481,188 488,184 484,177" class="steam" opacity=".35"/>
<path d="M493,193 C489,186 497,181 492,173" class="steam steam2" opacity=".3"/>
<path d="M501,194 C497,188 504,184 500,178" class="steam steam3" opacity=".28"/>
</g>`;

  const body = `${bgRect(W, H)}
<g clip-path="url(#ahClip)">
<rect x="24" y="6" width="852" height="260" fill="url(#wall)"/>
<path d="M470,6 V230 M820,6 V230" stroke="#0f1930" stroke-width="1" opacity=".55"/>
<ellipse cx="688" cy="56" rx="130" ry="56" fill="url(#neonAura)"/>

<!-- window -->
<rect x="46" y="24" width="408" height="196" rx="12" fill="#030712" stroke="#1b2a49" stroke-width="1.5"/>
${windowScene}
<rect x="247" y="24" width="6" height="196" fill="#0e1932" stroke="#1c2d4f" stroke-width=".8"/>
<rect x="46" y="124" width="408" height="5" fill="#0e1932" stroke="#1c2d4f" stroke-width=".8"/>
<rect x="46" y="24" width="408" height="196" rx="12" fill="none" stroke="#2a426d" stroke-width="1.2"/>
<rect x="38" y="218" width="424" height="8" rx="3" fill="#101a31" stroke="#2a4068" stroke-width=".8"/>
<rect x="38" y="218" width="424" height="2.2" rx="1.1" fill="#ffffff" opacity=".07"/>

<!-- neon sign -->
<g class="neonPulse">
<text x="688" y="64" text-anchor="middle" direction="rtl" font-family="${FONT.fa}" font-weight="bold" font-size="25" fill="none" stroke="#ff7eb6" stroke-width="4" opacity=".75" filter="url(#neonBlur)">${esc(config.persian.stillAwake)}</text>
<text x="688" y="64" text-anchor="middle" direction="rtl" font-family="${FONT.fa}" font-weight="bold" font-size="25" fill="#ffe3f1" stroke="#ffb6d6" stroke-width=".35">${esc(config.persian.stillAwake)}</text>
<path d="M634,75 Q688,81 742,74" fill="none" stroke="#ff7eb6" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>
${sparkle(610, 44, 0.62, '#ff7eb6', 'opacity=".8" class="tw1"')}${sparkle(766, 62, 0.5, '#5fd8ff', 'opacity=".7" class="tw2"')}
</g>

<!-- desk -->
<ellipse cx="670" cy="231" rx="220" ry="20" fill="#5b8cff" opacity=".12" filter="url(#soft)"/>
<ellipse cx="500" cy="226" rx="80" ry="14" fill="#f6c177" opacity=".08" filter="url(#soft)"/>
<rect x="38" y="226" width="824" height="8" rx="3" fill="url(#deskTop)" stroke="#2c436c" stroke-width=".8"/>
<rect x="48" y="234" width="804" height="32" fill="#060a15"/>
<path d="M56,238 H844" stroke="#0f1a33" stroke-width="1"/>

<!-- books -->
<rect x="58" y="214" width="84" height="12" rx="2" fill="#121b33" stroke="#293c63"/>
<rect x="64" y="203" width="68" height="11" rx="2" fill="#1b1733" stroke="#3a2d58"/>
<rect x="96" y="203" width="4" height="15" rx="1" fill="#f6c177" opacity=".8"/>
<path d="M68,209.5 H82 M68,219.5 H88" stroke="#4b6391" stroke-width=".8" opacity=".6"/>

<!-- monitor -->
<ellipse cx="670" cy="154" rx="186" ry="102" fill="url(#monGlow)" class="screenPulse"/>
<rect x="656" y="196" width="28" height="30" fill="#0d162b" stroke="#233659" stroke-width=".8"/>
<rect x="622" y="220" width="96" height="7" rx="3.5" fill="#0e1830" stroke="#263b63" stroke-width=".8"/>
<rect x="544" y="98" width="252" height="102" rx="10" fill="#0b1221" stroke="#2a3e68" stroke-width="1.7"/>
<rect x="552" y="106" width="236" height="86" rx="5" fill="url(#screenBg)"/>
<path d="M552,107 H788" stroke="#ffffff" stroke-opacity=".07"/>
<rect x="552" y="106" width="236" height="10" rx="4" fill="#0a142a" opacity=".9"/>
<circle cx="559.5" cy="111" r="1.2" fill="#ff7eb6"/><circle cx="563.7" cy="111" r="1.2" fill="#f6c177"/><circle cx="567.9" cy="111" r="1.2" fill="#5eead4"/>
<text x="575" y="113.4" font-family="${FONT.mono}" font-size="5.5" letter-spacing=".7" fill="#7085ab">OPENCODE — night-session.ts</text>
<text x="783" y="113.4" text-anchor="end" font-family="${FONT.mono}" font-size="5.4" letter-spacing=".6" fill="#5eead4">● LIVE</text>
${code}
<rect x="552" y="106" width="236" height="86" rx="5" fill="none" stroke="#243a64" stroke-opacity=".6"/>
<circle cx="670" cy="100.6" r="1.1" fill="#314a79"/>

<!-- keyboard + mouse -->
<rect x="552" y="214" width="160" height="15" rx="4" fill="#0b1428" stroke="#2b416c" stroke-width=".9"/>
${keys}
<rect x="722" y="215" width="16" height="13" rx="6.5" fill="#0b1428" stroke="#2b416c" stroke-width=".9"/>
<path d="M730,218 V223" stroke="#3d5887" stroke-width=".8" stroke-linecap="round"/>

<!-- mug -->
${steam}
<path d="M507,208 C519,208 519,221 507,221" fill="none" stroke="#334a75" stroke-width="3" stroke-linecap="round"/>
<rect x="477" y="199" width="31" height="27" rx="6" fill="#141d35" stroke="#364e7c" stroke-width=".9"/>
<ellipse cx="492.5" cy="199.5" rx="15.5" ry="4" fill="#221a1c" stroke="#40547c" stroke-width=".9"/>
<path d="M483,204 V220" stroke="#ffffff" stroke-opacity=".1" stroke-width="1.2" stroke-linecap="round"/>

<!-- midnight cat -->
<g>
<path d="M844,215 C858,214 859,226 846,227" fill="none" stroke="#24365b" stroke-width="5" stroke-linecap="round"/><path d="M844,215 C858,214 859,226 846,227" fill="none" stroke="#070c17" stroke-width="3.2" stroke-linecap="round"/>
<ellipse cx="824" cy="214" rx="23" ry="10" fill="#070c17" stroke="#24365b" stroke-width=".9"/>
<path d="M797,203 L796,194 L804,200 Z M804,200 L810,193 L812,203 Z" fill="#070c17" stroke="#24365b" stroke-width=".9" stroke-linejoin="round"/>
<circle cx="804" cy="208" r="8.5" fill="#070c17" stroke="#24365b" stroke-width=".9"/>
<path d="M799,207.5 q1.6,1.6 3.2,0 M805.2,207.5 q1.6,1.6 3.2,0" fill="none" stroke="#6b8fc4" stroke-width=".85" stroke-linecap="round"/>
<path d="M807.5,214.5 q-3.5,2.2 -8,1" fill="none" stroke="#ff7eb6" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
<circle cx="807" cy="216" r="1.2" fill="#f6c177"/>
</g>

<!-- caption on the desk front -->
<circle cx="57" cy="249.5" r="1.6" fill="#8b7cf6"/><circle cx="63" cy="249.5" r="1.2" fill="#5fd8ff" opacity=".7"/>
<text x="72" y="252" font-family="${FONT.mono}" font-size="7.6" letter-spacing="2.2" fill="#6f82a6">THE NIGHT SHIFT</text>
<text x="838" y="252" text-anchor="end" font-family="${FONT.mono}" font-size="7.6" letter-spacing="2.2" fill="#6f82a6">STILL AWAKE · ALWAYS BUILDING</text>
</g>
<rect x="24.5" y="6.5" width="851" height="259" rx="17.5" fill="none" stroke="#1b2947"/>
<path d="M46,7 H854" stroke="#ffffff" stroke-opacity=".06"/>`;

  return svgDoc(W, H, `Night desk: rain over a glowing city skyline, a monitor full of code, steam rising from a mug, a sleeping cat, and a pink neon sign reading "${config.persian.stillAwake}" (I am still awake)`, defs, MOTION_CSS, body);
}
