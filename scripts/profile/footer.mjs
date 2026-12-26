// Night-sea footer: moon, lighthouse, little boat, a bilingual motto and CTA.
import { P, FONT, esc, f, seeded, starfield, MOTION_CSS, svgDoc, bgRect } from './lib.mjs';

function footerArt({ W, H, narrow, config }) {
  const rnd = seeded(narrow ? 520 : 900);
  const year = new Date().getUTCFullYear();
  const seaY = narrow ? 236 : 214;
  const moon = narrow ? { x: 432, y: 54, r: 10 } : { x: 132, y: 58, r: 11.5 };
  const cx = W / 2;

  const defs = `<clipPath id="ftClip"><path d="M0,0 H${W} V${H - 18} Q${W},${H} ${W - 18},${H} H18 Q0,${H} 0,${H - 18} Z"/></clipPath>
  <linearGradient id="fSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04060f"/><stop offset=".68" stop-color="#050a19"/><stop offset="1" stop-color="#0a1736"/></linearGradient>
  <linearGradient id="fSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1532"/><stop offset=".4" stop-color="#050d20"/><stop offset="1" stop-color="#02040b"/></linearGradient>
  <linearGradient id="fAurora" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4cd7ff" stop-opacity="0"/><stop offset=".35" stop-color="#4cd7ff" stop-opacity=".65"/><stop offset=".7" stop-color="#8b7cf6" stop-opacity=".75"/><stop offset="1" stop-color="#ff7eb6" stop-opacity="0"/></linearGradient>
  <linearGradient id="fBeam" x1="${narrow ? 463 : 853}" y1="${narrow ? 210 : 151}" x2="${narrow ? 350 : 600}" y2="${narrow ? 196 : 129}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".42"/><stop offset=".3" stop-color="#f6c177" stop-opacity=".16"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></linearGradient>
  <linearGradient id="fTower" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050a17"/><stop offset=".55" stop-color="#0b142a"/><stop offset="1" stop-color="#2a426f"/></linearGradient>
  <linearGradient id="fStar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset="1" stop-color="#5fd8ff"/></linearGradient>
  <radialGradient id="fMoonHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c7d9ff" stop-opacity=".32"/><stop offset=".45" stop-color="#9fb9ff" stop-opacity=".1"/><stop offset="1" stop-color="#9fb9ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="fLamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe1a6" stop-opacity=".6"/><stop offset="1" stop-color="#f6c177" stop-opacity="0"/></radialGradient>
  <radialGradient id="fStarHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8b7cf6" stop-opacity=".32"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></radialGradient>
  <filter id="fBlur" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="fGlow" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

  const sideBand = narrow ? 0 : 215;
  const stars = starfield({
    x: 12, y: 10, w: W - 24, h: seaY - (narrow ? 110 : 92), count: narrow ? 30 : 70, seed: narrow ? 52 : 91,
    exclude: [[moon.x, moon.y, moon.r + 14]],
    keep: (x, y) => y < (narrow ? 24 : 32) || (sideBand && (x < sideBand || x > W - sideBand) && y < seaY - 22)
  });

  let glints = '';
  for (let i = 0; i < (narrow ? 24 : 44); i++) {
    const x = 12 + rnd() * (W - 24);
    const y = seaY + 6 + rnd() * (H - seaY - 26);
    const w = 6 + rnd() * (narrow ? 22 : 38);
    const c = rnd() > 0.7 ? '#5fd8ff' : rnd() > 0.55 ? '#8b7cf6' : rnd() > 0.5 ? '#f6c177' : '#7f9cff';
    glints += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="1.1" rx=".55" fill="${c}" opacity="${f(0.05 + rnd() * 0.17)}"/>`;
  }
  let waves = '';
  for (let i = 0; i < 4; i++) {
    const y = seaY + 13 + i * (narrow ? 16 : 17);
    waves += `<path d="M${30 + rnd() * 80},${y} q60,-4 120,0 t120,0 t120,0" fill="none" stroke="#1b3562" stroke-width=".8" opacity=".28"/>`;
  }

  // Boat (a tiny far-off sail with a warm mast light)
  const boat = narrow
    ? `<g opacity=".92"><path d="M132,${seaY + 2} Q142,${seaY + 8} 156,${seaY + 2} L152,${seaY - 2} H136 Z" fill="#02050d"/><path d="M144,${seaY - 2} V${seaY - 23}" stroke="#0b1630" stroke-width="1.2"/><path d="M145,${seaY - 20} L156,${seaY - 4} H145 Z" fill="#0d1934"/><circle cx="144" cy="${seaY - 24}" r="4" fill="#f6c177" opacity=".14"/><circle cx="144" cy="${seaY - 24}" r="1.2" fill="#ffd79a"/></g>`
    : `<g opacity=".94"><path d="M242,${seaY + 2} Q258,${seaY + 9} 280,${seaY + 2} L275,${seaY - 3} H247 Z" fill="#02050d"/><path d="M262,${seaY - 3} V${seaY - 31}" stroke="#0b1630" stroke-width="1.4"/><path d="M263,${seaY - 27} L282,${seaY - 5} H263 Z" fill="#0d1934" opacity=".95"/><circle cx="262" cy="${seaY - 32}" r="5" fill="#f6c177" opacity=".14"/><circle cx="262" cy="${seaY - 32}" r="1.3" fill="#ffd79a"/><rect x="247" y="${seaY + 11}" width="29" height="1.2" rx=".6" fill="#7f9cff" opacity=".18"/></g>`;

  // Cliff + lighthouse on the right (smaller in the narrow cut)
  const k = narrow ? 0.62 : 1;
  const lx = narrow ? 462 : 853;
  const baseY = narrow ? 244 : 198;
  const cliff = narrow
    ? `<path d="M520,${H} V260 L504,252 L488,260 L474,250 L446,258 L424,270 L398,282 L376,296 L360,318 L352,${H} Z" fill="#02040c"/><path d="M520,260 L504,252 L488,260 L474,250 L446,258 L424,270 L398,282 L376,296" fill="none" stroke="#233960" stroke-width=".9" opacity=".45"/>`
    : `<path d="M900,${H} V202 L886,194 L870,202 L854,192 L836,206 L814,212 L790,220 L760,230 L734,244 L716,264 L704,${H} Z" fill="#02040c"/><path d="M900,202 L886,194 L870,202 L854,192 L836,206 L814,212 L790,220 L760,230 L734,244 L716,264" fill="none" stroke="#233960" stroke-width="1" opacity=".45"/>`;
  const tower = narrow
    ? `<circle cx="${lx}" cy="${baseY - 32}" r="22" fill="url(#fLamp)"/><path d="M${lx - 8},${baseY} L${lx - 4},${baseY - 34} H${lx + 4} L${lx + 8},${baseY} Z" fill="url(#fTower)"/><rect x="${lx - 7}" y="${baseY - 39}" width="14" height="3.5" rx="1.2" fill="#101b36"/><path d="M${lx - 5},${baseY - 43} H${lx + 5} V${baseY - 35} H${lx - 5} Z" fill="#ffe2a8" filter="url(#fGlow)"/><path d="M${lx - 6},${baseY - 43} L${lx},${baseY - 52} L${lx + 6},${baseY - 43} Z" fill="#0d1730"/>`
    : `<circle cx="${lx}" cy="${baseY - 48}" r="28" fill="url(#fLamp)"/><path d="M${lx - 10},${baseY} L${lx - 6},${baseY - 40} H${lx + 6} L${lx + 10},${baseY} Z" fill="url(#fTower)"/><rect x="${lx - 9}" y="${baseY - 46}" width="18" height="4" rx="1.4" fill="#101b36"/><path d="M${lx - 6.5},${baseY - 51} H${lx + 6.5} V${baseY - 41} H${lx - 6.5} Z" fill="#ffe2a8" filter="url(#fGlow)"/><path d="M${lx - 8},${baseY - 51} L${lx},${baseY - 62} L${lx + 8},${baseY - 51} Z" fill="#0d1730"/>`;
  const beam = narrow
    ? `<polygon points="${lx - 2},${baseY - 39} 350,168 350,228" fill="url(#fBeam)" class="beamPulse"/>`
    : `<polygon points="${lx - 2},${baseY - 49} 600,86 600,172" fill="url(#fBeam)" class="beamPulse"/>`;

  // Headline typography
  const symY = narrow ? 36 : 38;
  const serifSize = narrow ? 24.5 : 29.5;
  const symbol = `<circle cx="${cx}" cy="${symY}" r="${narrow ? 26 : 32}" fill="url(#fStarHalo)"/>
<path d="M${cx},${symY - 12} L${cx + 3},${symY - 3} L${cx + 12},${symY} L${cx + 3},${symY + 3} L${cx},${symY + 12} L${cx - 3},${symY + 3} L${cx - 12},${symY} L${cx - 3},${symY - 3} Z" fill="url(#fStar)" filter="url(#fGlow)"/>
<circle cx="${cx - 24}" cy="${symY + 3}" r="1.3" fill="#5fd8ff" class="tw0"/><circle cx="${cx + 25}" cy="${symY - 4}" r="1.1" fill="#ff7eb6" class="tw1"/>`;

  const quoteY = narrow ? 92 : 96;
  const faY = narrow ? 126 : 130;
  const ctaY = narrow ? 160 : 164;
  const lineY = narrow ? 171 : 176;
  const text = `<text x="${cx}" y="${quoteY}" text-anchor="middle" font-family="${FONT.serif}" font-style="italic" font-size="${serifSize}" fill="#f5f8ff">“${esc(config.quote.en)}”</text>
<text x="${cx}" y="${faY}" text-anchor="middle" direction="rtl" font-family="${FONT.fa}" font-size="${narrow ? 16.5 : 18}" fill="#b9c7e8">${esc(config.quote.fa)}</text>
<text x="${cx}" y="${ctaY}" text-anchor="middle" font-family="${FONT.mono}" font-size="${narrow ? 8.2 : 9}" letter-spacing="${narrow ? 2 : 2.8}" fill="#b3a5ff">EXPLORE THE REPOSITORIES ↗</text>
<path d="M${cx - (narrow ? 86 : 104)},${lineY} H${cx + (narrow ? 86 : 104)}" stroke="#2b3c62" stroke-width=".9"/>`;

  const yearStr = narrow ? year : new Date(statsYear(config)).getUTCFullYear();
  const meta = `<text x="${cx}" y="${H - (narrow ? 16 : 15)}" text-anchor="middle" font-family="${FONT.mono}" font-size="${narrow ? 7.4 : 8.3}" letter-spacing="${narrow ? 1.4 : 1.9}" fill="#7789ad">OPEN SOURCE · BUILT AFTER DARK · © ${year}</text>`;

  const body = `<g clip-path="url(#ftClip)">
${bgRect(W, H)}
<rect x="0" y="0" width="${W}" height="${seaY}" fill="url(#fSky)"/>
${stars}
<g fill="none" stroke-linecap="round" filter="url(#fBlur)" opacity=".45"><path d="M-20,${seaY - 34} C${W * 0.22},${seaY - 88} ${W * 0.42},${seaY - 26} ${W * 0.62},${seaY - 58} C${W * 0.8},${seaY - 84} ${W * 0.9},${seaY - 40} ${W + 20},${seaY - 64}" stroke="url(#fAurora)" stroke-width="${narrow ? 24 : 34}"/></g>
<circle cx="${moon.x}" cy="${moon.y}" r="${narrow ? 38 : 48}" fill="url(#fMoonHalo)"/>
<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r}" fill="#e9f0ff" filter="url(#fGlow)"/>
<circle cx="${f(moon.x + moon.r * 0.38)}" cy="${f(moon.y - moon.r * 0.22)}" r="${f(moon.r * 0.94)}" fill="#050a19"/>

${beam}
<rect x="0" y="${seaY}" width="${W}" height="${H - seaY}" fill="url(#fSea)"/>
<rect x="0" y="${seaY}" width="${W}" height="1" fill="#355089" opacity=".5"/>
${glints}${waves}
${boat}
${cliff}
${tower}
${symbol}
${text}
${meta}
</g>`;
  return { defs, body };
}

// Kept tiny so the footer can accept the config without needing global stats.
function statsYear(config) {
  return config.year || new Date().getUTCFullYear();
}

export function renderFooter(config, narrow = false) {
  const W = narrow ? 520 : 900;
  const H = narrow ? 340 : 300;
  const { defs, body } = footerArt({ W, H, narrow, config });
  const label = `${config.quote.en} — ${config.quote.fa}. Explore the repositories.`;
  return svgDoc(W, H, label, defs, MOTION_CSS, body);
}
