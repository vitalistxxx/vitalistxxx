// Section headers, work cards, icon tiles and the toolkit strip.
import { P, FONT, ACCENTS, esc, f, MOTION_CSS, svgDoc, bgRect, wrapText, pillBody } from './lib.mjs';

const LABEL_ACCENTS = { works: P.violet, activity: P.cyan, after: P.pink };

export function renderLabel(section, config, narrow = false) {
  const W = narrow ? 520 : 900;
  const H = narrow ? 108 : 94;
  const M = narrow ? 20 : 34;
  const accent = LABEL_ACCENTS[section] || P.violet;
  const data = config.labels[section];
  const yTop = narrow ? 24 : 26;
  const yTitle = narrow ? 61 : 61;
  const yHair = narrow ? 97 : 84;
  const titleSize = narrow ? 31 : 33;
  const defs = `<linearGradient id="lh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${accent}" stop-opacity=".7"/><stop offset=".32" stop-color="#2c3e65" stop-opacity=".85"/><stop offset="1" stop-color="#2c3e65" stop-opacity=".16"/></linearGradient>`;
  let extra = '';
  if (narrow) {
    extra = `<text x="${W - M}" y="82" text-anchor="end" font-family="${FONT.mono}" font-size="8" letter-spacing="1.5" fill="#7586a9">${esc(data.subtitle)}</text>`;
  } else {
    extra = `<text x="${W - M}" y="60" text-anchor="end" font-family="${FONT.mono}" font-size="8.7" letter-spacing="2" fill="#7d8eb1">${esc(data.subtitle)}</text>`;
  }
  const body = `${bgRect(W, H)}
<text x="${M}" y="${yTop}" font-family="${FONT.mono}" font-size="9.4" letter-spacing="2.4" fill="${accent}">${esc(data.index)}</text>
<path d="M${M + 26} ${yTop - 3} H${M + 62}" stroke="${accent}" stroke-opacity=".45" stroke-width=".9"/>
<circle cx="${M + 70}" cy="${yTop - 3}" r="1.5" fill="${accent}" opacity=".8"/>
<text x="${W - M}" y="${yTop + 3}" direction="rtl" text-anchor="start" font-family="${FONT.fa}" font-size="${narrow ? 14.5 : 16.5}" fill="#bdcbea">${esc(data.fa)}</text>
<text x="${M}" y="${yTitle}" font-family="${FONT.serif}" font-style="italic" font-size="${titleSize}" font-weight="500" letter-spacing=".2" fill="#f3f6ff">${esc(data.title)}</text>
${extra}
<path d="M${M} ${yHair} H${W - M}" stroke="url(#lh)" stroke-width=".9" fill="none"/>
<circle cx="${W - M}" cy="${yHair}" r="1.4" fill="${accent}" opacity=".55"/>`;
  return svgDoc(W, H, `${data.title} — ${data.subtitle}`, defs, '', body);
}

function icon(kind, hex) {
  if (kind === 'terminal') {
    return `<rect x="4" y="14" width="56" height="42" rx="7" fill="#071021" stroke="${hex}" stroke-width="2.3" stroke-opacity=".85"/>
<path d="M4,21 Q4,14 11,14 H53 Q60,14 60,21 V24 H4 Z" fill="${hex}" fill-opacity=".18"/>
<circle cx="11" cy="19" r="1.7" fill="${hex}"/><circle cx="17" cy="19" r="1.7" fill="#5fd8ff" fill-opacity=".85"/><circle cx="23" cy="19" r="1.7" fill="#ff7eb6" fill-opacity=".85"/>
<path d="M13,32 L20,38 L13,44" fill="none" stroke="#5fd8ff" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M25,44 H38" stroke="#f2f6ff" stroke-width="3.1" stroke-linecap="round"/>
<path d="M50,1 L52,7 L58,9 L52,11 L50,17 L48,11 L42,9 L48,7 Z" fill="#f6c177"/>`;
  }
  if (kind === 'keyboard') {
    let keys = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 7; c++) {
        keys += `<rect x="${10 + c * 7}" y="${28 + r * 7}" width="5" height="4.4" rx="1" fill="${hex}" opacity="${r === 0 ? 0.75 : 0.45}"/>`;
      }
    }
    keys += `<rect x="10" y="42" width="17" height="4.4" rx="1" fill="${hex}" opacity=".5"/><rect x="31" y="42" width="18" height="4.4" rx="1" fill="${hex}" opacity=".65"/><rect x="53" y="42" width="2" height="4.4" rx="1" fill="${hex}" opacity=".45"/>`;
    return `<path d="M32,20 V12 C32,7 36,4 42,4 H52" fill="none" stroke="#5fd8ff" stroke-width="2.2" stroke-linecap="round"/><circle cx="54" cy="4" r="3.1" fill="#5fd8ff" class="blinkSoft"/>
<rect x="4" y="20" width="56" height="36" rx="6" fill="#071021" stroke="${hex}" stroke-width="2.3" stroke-opacity=".85"/>
${keys}`;
  }
  // paper plane + lock
  return `<path d="M11,21 L58,6 L45,50 L34,36 L25,45 L26,32 Z" fill="#071021" stroke="${hex}" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M26,32 L58,6" fill="none" stroke="${hex}" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
<path d="M26,32 L25,45 L34,36" fill="none" stroke="${hex}" stroke-width="1.9" stroke-linejoin="round" opacity=".75"/>
<rect x="3" y="42" width="19" height="15" rx="4" fill="#071021" stroke="#5fd8ff" stroke-width="2"/>
<path d="M7.5,42 V38 C7.5,31 17.5,31 17.5,38 V42" fill="none" stroke="#5fd8ff" stroke-width="2"/>
<circle cx="12.5" cy="49.5" r="1.9" fill="#5fd8ff"/>`;
}

function tagPills(tags, x, y, hex, narrow = false) {
  const fs = narrow ? 7.5 : 8.1;
  const pad = narrow ? 6.4 : 7.4;
  const h = narrow ? 16.5 : 17;
  const charW = fs * 0.62 + 1.2;
  const circleX = pad + 1.8;
  const textOffset = pad + 6.7;
  let cx = x;
  let out = '';
  for (const tag of tags) {
    const w = Math.ceil(textOffset + tag.length * charW + pad + 1);
    out += `<rect x="${f(cx)}" y="${f(y)}" width="${w}" height="${h}" rx="${h / 2}" fill="#0a1224" stroke="#21304f"/>
<circle cx="${f(cx + circleX)}" cy="${f(y + h / 2)}" r="1.7" fill="${hex}" opacity=".9"/>
<text x="${f(cx + textOffset)}" y="${f(y + h / 2 + 2.7)}" font-family="${FONT.mono}" font-size="${fs}" letter-spacing="1.2" fill="#9fb0d0">${esc(tag)}</text>`;
    cx += w + (narrow ? 5 : 6);
  }
  return out;
}

export function renderWork(work, config, index, narrow = false) {
  const A = ACCENTS[work.accent] || ACCENTS.violet;
  const repo = work.repo;
  const W = narrow ? 520 : 900;
  const H = narrow ? 132 : 114;
  const px = narrow ? 10 : 28, py = narrow ? 4 : 4, pw = W - px * 2, ph = narrow ? 122 : 106;
  const descChars = narrow ? 61 : 95;
  const lines = wrapText(work.desc, descChars);
  const descSize = narrow ? 11.2 : 12.3;
  const descFill = '#a9b7d7';
  const defs = `<clipPath id="cClip"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${narrow ? 15 : 16}"/></clipPath>
  <linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1224"/><stop offset=".55" stop-color="#080e1c"/><stop offset="1" stop-color="#060a16"/></linearGradient>
  <radialGradient id="tint" cx=".12" cy=".35" r=".8"><stop offset="0" stop-color="${A.hex}" stop-opacity=".14"/><stop offset="1" stop-color="${A.hex}" stop-opacity="0"/></radialGradient>
  <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#111c37"/><stop offset="1" stop-color="#070d1c"/></linearGradient>
  <filter id="soft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="11"/></filter>`;

  const panel = `<g clip-path="url(#cClip)">
<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="url(#cbg)"/>
<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="url(#tint)"/>
<path d="M${px + 18} ${py + 1} H${px + pw - 18}" stroke="#ffffff" stroke-opacity=".07"/>
<circle cx="${px + pw - 32}" cy="${py + 26}" r="1.2" fill="${A.hex}" opacity=".3"/><circle cx="${px + pw - 50}" cy="${py + 44}" r=".9" fill="#ffffff" opacity=".18"/><circle cx="${px + pw - 22}" cy="${py + 64}" r=".8" fill="${A.hex}" opacity=".26"/>
</g>
<rect x="${px + 0.5}" y="${py + 0.5}" width="${pw - 1}" height="${ph - 1}" rx="${narrow ? 15 : 16}" fill="none" stroke="#1d2b49"/>
<rect x="${px}" y="${py + 24}" width="3" height="${narrow ? 44 : 56}" rx="1.5" fill="${A.hex}" opacity=".9"/>`;

  if (narrow) {
    const iconX = 24, iconY = 18;
    const linesOut = lines
      .slice(0, 2)
      .map((line, i) => `<text x="98" y="${58 + i * 16.5}" font-family="${FONT.sans}" font-size="${descSize}" fill="${descFill}">${esc(line)}</text>`)
      .join('');
    const body = `${bgRect(W, H)}
${panel}
<ellipse cx="${iconX + 30}" cy="${iconY + 30}" rx="38" ry="34" fill="${A.hex}" opacity=".13" filter="url(#soft)"/>
<rect x="${iconX}" y="${iconY}" width="60" height="60" rx="13" fill="url(#tile)" stroke="${A.hex}" stroke-opacity=".45"/>
<g transform="translate(${iconX + 2.5},${iconY + 2.5}) scale(.86)">${icon(work.icon, A.hex)}</g>
<text x="98" y="37" font-family="${FONT.mono}" font-size="17.4" font-weight="700" letter-spacing="-.3" fill="#f4f7ff">${esc(repo)}</text>
<text x="452" y="35" text-anchor="end" font-family="${FONT.mono}" font-size="7.3" letter-spacing="1.5" fill="${A.hex}" opacity=".95">${esc(work.role)}</text>
<circle cx="482" cy="31" r="14" fill="#0a1122" stroke="#31446f"/><path d="M477,36 L487,26 M480,26 H487 V33" stroke="#e3ebff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
${linesOut}
${tagPills(work.tags, 98, 96, A.hex, true)}`;
    return svgDoc(W, H, `${config.user}/${repo} — ${work.desc}`, defs, '', body);
  }

  const iconX = 46, iconY = 20;
  const linesOut = lines
    .slice(0, 2)
    .map((line, i) => `<text x="134" y="${64 + i * 17.5}" font-family="${FONT.sans}" font-size="${descSize}" fill="${descFill}">${esc(line)}</text>`)
    .join('');
  const roleWidth = Math.min(200, 18 + work.role.length * 7.8);
  const body = `${bgRect(W, H)}
${panel}
<ellipse cx="${iconX + 36}" cy="${iconY + 36}" rx="48" ry="42" fill="${A.hex}" opacity=".13" filter="url(#soft)"/>
<rect x="${iconX}" y="${iconY}" width="72" height="72" rx="15" fill="url(#tile)" stroke="${A.hex}" stroke-opacity=".45"/>
<path d="M${iconX + 11} ${iconY + 5} H${iconX + 40}" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".1"/>
<g transform="translate(${iconX + 4},${iconY + 4})">${icon(work.icon, A.hex)}</g>
<text x="134" y="42" font-family="${FONT.mono}" font-size="18.4" font-weight="700" letter-spacing="-.2" fill="#f4f7ff"><tspan font-size="14" font-weight="400" fill="#788aad">${esc(config.user)}/</tspan>${esc(repo)}</text>
<text x="798" y="41" text-anchor="end" font-family="${FONT.mono}" font-size="8.2" letter-spacing="1.7" fill="${A.hex}" opacity=".95">${esc(work.role)}</text>
<circle cx="826" cy="57" r="15.5" fill="#0a1122" stroke="#31446f"/><path d="M820,63 L832,51 M823,51 H832 V60" stroke="#e3ebff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
${linesOut}
${tagPills(work.tags, 134, 89, A.hex, false)}`;
  if (lines.length > 2) console.warn(`work card: "${repo}" wraps to ${lines.length} lines, only first 2 rendered`);
  return svgDoc(W, H, `${config.user}/${repo} — ${work.desc}`, defs, '', body);
}

export function renderStack(config, narrow = false) {
  const chips = config.chips.map((chip) => ({ ...chip, ...pillBody(chip) }));
  const bySlug = Object.fromEntries(chips.map((c) => [c.slug, c]));
  const rows = narrow
    ? [
        ['powershell', 'nodejs', 'javascript', 'csharp'],
        ['windows', 'linux', 'actions', 'security'],
        ['networking', 'automation']
      ]
    : [
        ['powershell', 'nodejs', 'javascript', 'csharp', 'windows', 'linux'],
        ['actions', 'security', 'networking', 'automation']
      ];
  const gap = 8;
  const rowH = 26;
  const yGap = 8;
  const top = 10;
  const W = narrow ? 520 : 900;
  const H = top * 2 + rows.length * rowH + (rows.length - 1) * yGap;
  let out = '';
  let label = '';
  rows.forEach((row, ri) => {
    const items = row.map((slug) => bySlug[slug]).filter(Boolean);
    const total = items.reduce((sum, c) => sum + c.width, 0) + gap * (items.length - 1);
    let x = narrow ? (W - total) / 2 : 34;
    const y = top + ri * (rowH + yGap);
    for (const c of items) {
      out += `<svg x="${f(x)}" y="${y}" width="${c.width}" height="26" viewBox="0 0 ${c.width} 26">${c.body}</svg>`;
      x += c.width + gap;
    }
    label += (label ? ', ' : '') + items.map((c) => c.label).join(', ');
  });
  if (!narrow) {
    out += `<text x="866" y="27" text-anchor="end" font-family="${FONT.mono}" font-size="7.6" letter-spacing="1.9" fill="#5f7194">THE USUAL SUSPECTS</text>`;
    out += `<text x="866" y="59" text-anchor="end" font-family="${FONT.mono}" font-size="7.6" letter-spacing="1.9" fill="#5f7194">PLUS CURIOSITY</text>`;
  }
  return svgDoc(W, H, `Toolkit: ${label}`, '', '', `${bgRect(W, H)}${out}`);
}
