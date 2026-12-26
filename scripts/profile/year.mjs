// The contribution year, redrawn as a quiet star-chart on a near-black panel.
import { P, FONT, esc, f, svgDoc, bgRect } from './lib.mjs';

const LEVELS = ['#0b1223', '#182750', '#2a3e91', '#4b5cff', '#8375ff', '#5fd8ff'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function levelFor(count, max) {
  if (count <= 0) return 0;
  if (count <= max * 0.05) return 1;
  if (count <= max * 0.16) return 2;
  if (count <= max * 0.36) return 3;
  if (count <= max * 0.68) return 4;
  return 5;
}

function summaryPieces(c) {
  const pieces = [`${c.commits} commit${c.commits === 1 ? '' : 's'}`];
  if (c.pullRequests > 0) pieces.push(`${c.pullRequests} PR${c.pullRequests === 1 ? '' : 's'}`);
  if (c.issues > 0) pieces.push(`${c.issues} issue${c.issues === 1 ? '' : 's'}`);
  pieces.push(`${c.repositories} repo${c.repositories === 1 ? '' : 's'}`);
  return pieces;
}

function monthLabels(weeks) {
  const labels = [];
  let lastCol = -10;
  weeks.forEach((days, col) => {
    const firsts = days.filter((d) => d.d.slice(8, 10) === '01');
    if (firsts.length) {
      const m = Number(firsts[firsts.length - 1].d.slice(5, 7)) - 1;
      if (col > lastCol + 1) {
        labels.push({ col, name: MONTHS[m] });
        lastCol = col;
      }
    }
  });
  if (!labels.some((l) => l.col <= 1)) {
    const m = Number(weeks[0][0].d.slice(5, 7)) - 1;
    labels.unshift({ col: 0, name: MONTHS[m] });
  }
  return labels.filter((l) => l.col < weeks.length - 1 || labels.length === 1);
}

function cellFor(day, count, x, y, cell, max) {
  const lvl = levelFor(count, max);
  const rx = f(cell * 0.24);
  if (lvl === 0) {
    return `<rect x="${f(x)}" y="${f(y)}" width="${f(cell)}" height="${f(cell)}" rx="${rx}" fill="#0b1223" stroke="#16213a" stroke-width=".7"/>`;
  }
  const spark = lvl >= 3 ? `<circle cx="${f(x + cell * 0.28)}" cy="${f(y + cell * 0.28)}" r="${f(Math.max(0.75, cell * 0.085))}" fill="#ffffff" opacity=".55"/>` : '';
  return `<rect x="${f(x)}" y="${f(y)}" width="${f(cell)}" height="${f(cell)}" rx="${rx}" fill="${LEVELS[lvl]}"><title>${esc(day.d)}: ${count} contribution${count === 1 ? '' : 's'}</title></rect>${spark}`;
}

function legend(x, y, gap, size) {
  let out = `<text x="${f(x)}" y="${f(y + size - 1)}" font-family="${FONT.mono}" font-size="7.2" letter-spacing="1.1" fill="#637497">LESS</text>`;
  let cx = x + 28;
  for (const c of LEVELS) {
    out += `<rect x="${f(cx)}" y="${f(y)}" width="${size}" height="${size}" rx="2" fill="${c}"${c === LEVELS[0] ? ' stroke="#1b2944" stroke-width=".7"' : ''}/>`;
    cx += size + gap;
  }
  out += `<text x="${f(cx + 3)}" y="${f(y + size - 1)}" font-family="${FONT.mono}" font-size="7.2" letter-spacing="1.1" fill="#637497">MORE</text>`;
  return out;
}

export function renderYear(stats, narrow = false) {
  const c = stats.contributions;
  const weeks = c.weeks;
  const cols = weeks.length;
  const all = weeks.flat();
  const max = Math.max(1, ...all.map((d) => d.c));
  const nonZero = all.filter((d) => d.c > 0).length;
  const summary = summaryPieces(c);
  const total = String(c.total);

  if (narrow) {
    const W = 520, H = 334;
    const defs = `<linearGradient id="yp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#090f1f"/><stop offset=".55" stop-color="#060b17"/><stop offset="1" stop-color="#040711"/></linearGradient>`;
    const x0 = 30, avail = 460, y0 = 154;
    const stepX = avail / cols;
    const cell = Math.min(7.4, stepX - 2.3);
    const rowStep = cell + 2.75;
    const totalW = stepX * cols - (stepX - cell);
    let cells = '';
    let labels = '';
    for (const l of monthLabels(weeks)) {
      labels += `<text x="${f(x0 + l.col * stepX)}" y="${y0 - 9}" font-family="${FONT.mono}" font-size="7" fill="#697b9f">${l.name}</text>`;
    }
    weeks.forEach((days, col) => {
      days.forEach((day) => {
        const x = x0 + col * stepX;
        const y = y0 + day.w * rowStep;
        cells += cellFor(day, day.c, x, y, cell, max);
      });
    });
    const mini = [
      [String(c.total), 'CONTRIBUTIONS'],
      [String(nonZero), 'ACTIVE NIGHTS'],
      [String(max), 'BEST DAY']
    ];
    const miniOut = mini
      .map(([value, label], i) => {
        const x = 32 + i * 160;
        return `<text x="${x}" y="264" font-family="${FONT.serif}" font-style="italic" font-size="27" fill="#f1f5ff">${esc(value)}</text>
<text x="${x + 1}" y="280" font-family="${FONT.mono}" font-size="7.1" letter-spacing="1.3" fill="#7688ab">${esc(label)}</text>`;
      })
      .join('\n');
    const body = `${bgRect(W, H)}
<rect x="10" y="6" width="500" height="322" rx="18" fill="url(#yp)" stroke="#1b2947"/>
<path d="M28,7 H492" stroke="#ffffff" stroke-opacity=".06"/>
<text x="32" y="68" font-family="${FONT.serif}" font-style="italic" font-size="48" fill="#f3f6ff">${esc(total)}</text>
<text x="${f(32 + total.length * 25.5 + 8)}" y="64" font-family="${FONT.serif}" font-style="italic" font-size="19" fill="#b9c6e6">contributions</text>
<text x="33" y="86" font-family="${FONT.mono}" font-size="8" letter-spacing="1.2" fill="#8597b9">${esc(summary.join(' · ').toUpperCase())}</text>
<g transform="translate(470,52)"><path d="M0,-8 L1.8,-1.8 L8,0 L1.8,1.8 L0,8 L-1.8,1.8 L-8,0 L-1.8,-1.8 Z" fill="#8b7cf6" opacity=".8"/><circle cx="12" cy="-7" r="1.2" fill="#5fd8ff" opacity=".8"/></g>
${legend(32, 102, 3.2, 8)}
<text x="488" y="110" text-anchor="end" font-family="${FONT.mono}" font-size="7.2" letter-spacing="1.1" fill="#5c6d91">EVERY SQUARE IS A NIGHT</text>
${labels}
${cells}
<path d="M32,231 H488" stroke="#16213a"/>
${miniOut}
<path d="M32,292 H488" stroke="#16213a"/>
<text x="260" y="309" text-anchor="middle" font-family="${FONT.mono}" font-size="7.1" letter-spacing="1.6" fill="#56678c">GITHUB CONTRIBUTIONS · LAST ${cols} WEEKS</text>`;
    return svgDoc(W, H, `${c.total} GitHub contributions in the last year — ${c.commits} commits, ${nonZero} active nights, best day ${max}`, defs, '', body);
  }

  const W = 900, H = 288;
  const defs = `<linearGradient id="yp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#090f1f"/><stop offset=".55" stop-color="#060b17"/><stop offset="1" stop-color="#040711"/></linearGradient>
  <radialGradient id="yglow" cx=".82" cy=".15" r=".55"><stop offset="0" stop-color="#5b4bff" stop-opacity=".14"/><stop offset="1" stop-color="#5b4bff" stop-opacity="0"/></radialGradient>`;
  const x0 = 66, y0 = 134, avail = 776;
  const stepX = avail / cols;
  const cell = Math.min(11.4, stepX - 3.5);
  const rowStep = cell + 4.1;
  let cells = '';
  let labels = '';
  for (const l of monthLabels(weeks)) {
    labels += `<text x="${f(x0 + l.col * stepX)}" y="${y0 - 14}" font-family="${FONT.mono}" font-size="8.1" fill="#6f81a4">${l.name}</text>`;
  }
  for (const [row, name] of [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']]) {
    labels += `<text x="${x0 - 8}" y="${f(y0 + row * rowStep + cell * 0.78)}" text-anchor="end" font-family="${FONT.mono}" font-size="8" fill="#5c6d90">${name}</text>`;
  }
  weeks.forEach((days, col) => {
    days.forEach((day) => {
      const x = x0 + col * stepX;
      const y = y0 + day.w * rowStep;
      cells += cellFor(day, day.c, x, y, cell, max);
    });
  });
  const xEnd = x0 + stepX * cols - (stepX - cell);
  const body = `${bgRect(W, H)}
<rect x="24" y="6" width="852" height="276" rx="18" fill="url(#yp)" stroke="#1b2947"/>
<rect x="24" y="6" width="852" height="276" rx="18" fill="url(#yglow)"/>
<path d="M42,7 H858" stroke="#ffffff" stroke-opacity=".06"/>
<text x="58" y="82" font-family="${FONT.serif}" font-style="italic" font-size="58" fill="#f3f6ff">${esc(total)}</text>
<text x="${f(58 + total.length * 30.5 + 10)}" y="77" font-family="${FONT.serif}" font-style="italic" font-size="22.5" fill="#b9c6e6">contributions</text>
<text x="60" y="101" font-family="${FONT.mono}" font-size="8.7" letter-spacing="1.5" fill="#8597b9">${esc(summary.join(' · ').toUpperCase())}</text>
<text x="844" y="42" text-anchor="end" font-family="${FONT.mono}" font-size="8.1" letter-spacing="1.7" fill="#687a9e">EVERY SQUARE IS A NIGHT</text>
${legend(695, 62, 3.6, 9.4)}
${labels}
${cells}
<path d="M58,253 H842" stroke="#16213a"/>
<text x="58" y="268" font-family="${FONT.mono}" font-size="8.2" letter-spacing="1.5" fill="#637497">A QUIET YEAR. STILL MOVING.</text>
<text x="842" y="268" text-anchor="end" font-family="${FONT.mono}" font-size="8.2" letter-spacing="1.5" fill="#506183">GITHUB CONTRIBUTIONS · LAST ${cols} WEEKS</text>`;
  return svgDoc(W, H, `${c.total} GitHub contributions in the last year — ${c.commits} commits, ${nonZero} active nights, best day ${max}`, defs, '', body);
}
