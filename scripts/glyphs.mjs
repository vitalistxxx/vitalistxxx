#!/usr/bin/env node
// Builds data/glyphs.json: compact outlines for the typefaces used by the renderer.
// The renderer only reads the cache, so the site builds without any font tooling.
// Run again only if the copy needs a character the cache doesn't hold yet:
//   node scripts/glyphs.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import opentype from 'opentype.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONT_DIR = path.join(ROOT, 'data', 'fonts');
const CACHE = path.join(ROOT, 'data', 'glyphs.json');

const FONTS = {
  regular: {
    file: 'EBGaramond-Regular.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/ebgaramond/EBGaramond%5Bwght%5D.ttf',
  },
  italic: {
    file: 'EBGaramond-Italic.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/ebgaramond/EBGaramond-Italic%5Bwght%5D.ttf',
  },
  script: {
    file: 'HerrVonMuellerhoff-Regular.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/herrvonmuellerhoff/HerrVonMuellerhoff-Regular.ttf',
  },
};

// Printable ASCII plus the punctuation the copy actually uses.
const CHARS = new Set();
for (let c = 32; c <= 126; c++) CHARS.add(String.fromCharCode(c));
for (const ch of '—–·’‘“”…©×°') CHARS.add(ch);

async function ensureFont(entry) {
  if (!existsSync(FONT_DIR)) mkdirSync(FONT_DIR, { recursive: true });
  const file = path.join(FONT_DIR, entry.file);
  if (existsSync(file)) return readFileSync(file);
  const res = await fetch(entry.url);
  if (!res.ok) throw new Error(`font download failed: ${entry.file} (${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(file, buf);
  return buf;
}

function encodeGlyph(glyph, upm) {
  // Points are stored in font units, y pointing down from the baseline.
  const path = glyph.getPath(0, 0, upm);
  let d = '';
  for (const cmd of path.commands) {
    const t = cmd.type;
    if (t === 'M' || t === 'L') d += `${t}${Math.round(cmd.x)} ${Math.round(cmd.y)}`;
    else if (t === 'Q') d += `Q${Math.round(cmd.x1)} ${Math.round(cmd.y1)} ${Math.round(cmd.x)} ${Math.round(cmd.y)}`;
    else if (t === 'C') d += `C${Math.round(cmd.x1)} ${Math.round(cmd.y1)} ${Math.round(cmd.x2)} ${Math.round(cmd.y2)} ${Math.round(cmd.x)} ${Math.round(cmd.y)}`;
    else if (t === 'Z') d += 'Z';
  }
  return [Math.round(glyph.advanceWidth || 0), d];
}

const out = {};
let missing = 0;
for (const [name, entry] of Object.entries(FONTS)) {
  const buf = await ensureFont(entry);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const upm = font.unitsPerEm;
  const glyphs = {};
  for (const ch of CHARS) {
    const glyph = font.charToGlyph(ch);
    if (!glyph || glyph.index === 0) { if (ch !== ' ') { missing++; continue; } }
    glyphs[ch] = encodeGlyph(glyph, upm);
  }
  out[name] = { family: font.names?.fontFamily?.en || name, upm, glyphs };
  console.log(`${name}: ${Object.keys(glyphs).length} glyphs, upm ${upm}`);
}

writeFileSync(CACHE, JSON.stringify(out));
console.log(`wrote ${path.relative(ROOT, CACHE)} (${(readFileSync(CACHE).length / 1024).toFixed(0)} KB), ${missing} characters missing from at least one face`);
