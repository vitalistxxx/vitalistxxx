#!/usr/bin/env node
// Renders the dark, illustrated "after hours" GitHub profile from
// data/profile.json + data/stats.json into self-hosted SVG assets and README.md.
//
// Usage:
//   node scripts/render-profile.mjs                 # render assets + README (main URLs)
//   node scripts/render-profile.mjs --base <ref>    # render with URLs for another ref/commit
//   node scripts/render-profile.mjs --pin           # pin README URLs to HEAD (or PROFILE_PIN_SHA)
//   node scripts/render-profile.mjs --assets-only   # render SVGs only, leave README alone
//   node scripts/render-profile.mjs --base main --assets-only
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

import { renderPortrait, renderHero } from './profile/scenes.mjs';
import { renderLabel, renderWork, renderStack } from './profile/sections.mjs';
import { renderYear } from './profile/year.mjs';
import { renderNightDesk } from './profile/night-desk.mjs';
import { renderFooter } from './profile/footer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSET_DIR = path.join(ROOT, 'assets');
const profile = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'profile.json'), 'utf8'));
const stats = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'stats.json'), 'utf8'));

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('Usage: node scripts/render-profile.mjs [--base <ref|sha>] [--pin] [--assets-only]');
  process.exit(0);
}

const REPO_SLUG = `${profile.user}/${profile.user}`;
const ASSETS_ONLY = argv.includes('--assets-only');

function resolveAssetBase() {
  const fallback = `https://raw.githubusercontent.com/${REPO_SLUG}/main/assets`;
  if (argv.includes('--pin')) {
    const sha = (process.env.PROFILE_PIN_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' })).trim();
    if (!/^[0-9a-f]{7,40}$/i.test(sha)) throw new Error(`--pin needs a commit SHA, got: ${sha}`);
    return { base: `https://raw.githubusercontent.com/${REPO_SLUG}/${sha}/assets`, ref: sha };
  }
  const i = argv.indexOf('--base');
  const ref = (i !== -1 && argv[i + 1] ? argv[i + 1] : 'main').replace(/\/+$/, '');
  if (/^https?:\/\//i.test(ref)) return { base: ref.replace(/\/assets$/, ''), ref };
  return { base: `https://raw.githubusercontent.com/${REPO_SLUG}/${ref}/assets`, ref };
}

const { base: assetBase, ref: assetRef } = resolveAssetBase();

// ------------------------------------------------------------------ assets
const assets = new Map();

const slug = (repo) =>
  repo.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Wide + narrow variants
assets.set('portrait.svg', renderPortrait(stats));
assets.set('hero.svg', renderHero(stats, profile, false));
assets.set('hero-narrow.svg', renderHero(stats, profile, true));

for (const key of ['works', 'activity', 'after']) {
  assets.set(`label-${key}.svg`, renderLabel(key, profile, false));
  assets.set(`label-${key}-narrow.svg`, renderLabel(key, profile, true));
}

profile.works.forEach((work, i) => {
  const name = `work-${slug(work.repo)}`;
  assets.set(`${name}.svg`, renderWork(work, profile, i, false));
  assets.set(`${name}-narrow.svg`, renderWork(work, profile, i, true));
});

assets.set('stack.svg', renderStack(profile, false));
assets.set('stack-narrow.svg', renderStack(profile, true));
assets.set('year.svg', renderYear(stats, false));
assets.set('year-narrow.svg', renderYear(stats, true));
assets.set('night-desk.svg', renderNightDesk(profile));
assets.set('footer.svg', renderFooter(profile, false));
assets.set('footer-narrow.svg', renderFooter(profile, true));

fs.mkdirSync(ASSET_DIR, { recursive: true });
// Only keep the assets this renderer produces, so renamed cards do not linger.
for (const old of fs.readdirSync(ASSET_DIR)) {
  if (old.endsWith('.svg') && !assets.has(old)) fs.rmSync(path.join(ASSET_DIR, old));
}
for (const [name, svg] of assets) {
  if (!svg.startsWith('<svg ')) throw new Error(`Renderer returned invalid SVG for ${name}`);
  fs.writeFileSync(path.join(ASSET_DIR, name), svg);
}
console.log(`Rendered ${assets.size} SVG assets into ${path.relative(ROOT, ASSET_DIR)}/`);

if (ASSETS_ONLY) process.exit(0);

// ------------------------------------------------------------------ README
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (name) => `${assetBase}/${name}`;

// Dark-only artwork: on narrow screens swap to the narrower cut, otherwise the
// wide band. Both are exactly the same theme, so there is no light variant.
function pic(name, alt, { narrow = true, link = null } = {}) {
  const picture =
    `<picture>` +
    (narrow ? `<source media="(max-width: 600px)" srcset="${esc(url(`${name}-narrow.svg`))}">` : '') +
    `<img src="${esc(url(`${name}.svg`))}" alt="${esc(alt)}" width="100%"></picture>`;
  return link ? `<a href="${esc(link)}">${picture}</a>` : picture;
}

const L = profile.labels;
const repoUrl = (repo) => `https://github.com/${profile.user}/${repo}`;
const allReposUrl = `https://github.com/${profile.user}?tab=repositories`;
const profileUrl = `https://github.com/${profile.user}`;
const fullName = `${profile.displayName}${profile.suffix}`;

const heroAlt = `${fullName} — ${profile.roles.join(' · ')}. ${profile.typing.join('; ')}. Joined ${new Date(stats.profile.createdAt).getUTCFullYear()}, ` +
  `${stats.repositories.filter((r) => !r.isFork && r.name !== stats.profile.login).length} original builds, ${stats.contributions.total} contributions in the last year.`;

const labelAlt = (key) => `${L[key].index} — ${L[key].title} — ${L[key].fa}. ${L[key].subtitle}`;
const stackAlt = `Toolkit: ${profile.chips.map((c) => c.label).join(', ')}. The usual suspects, plus curiosity.`;
const yearAlt = `${stats.contributions.total} GitHub contributions in the last year — ${stats.contributions.commits} commits, ` +
  `${stats.contributions.issues} issue${stats.contributions.issues === 1 ? '' : 's'}, ${stats.contributions.weeks.flat().filter((d) => d.c > 0).length} active nights. A quiet year. Still moving.`;
const deskAlt = `Night desk: rain over a glowing city skyline, a monitor full of code, steam rising from a mug, a sleeping cat, and a pink neon sign reading «${profile.persian.stillAwake}» (I am still awake).`;

const workBlock = profile.works
  .map((w) =>
    pic(`work-${slug(w.repo)}`, `${profile.user}/${w.repo} — ${w.desc}`, { link: repoUrl(w.repo) })
  )
  .join('\n');

const readme = `<!-- Generated by scripts/render-profile.mjs from data/profile.json + data/stats.json. Edit the config, not this file. -->
<!-- assets: ${assetRef} · stats: ${stats.contributions.total} contributions / ${stats.profile.publicRepos} public repos · night mode only -->

<p>
  ${pic('portrait', 'Night coast with a crescent moon, aurora, a lighthouse beam, and a coder working by laptop light — the quiet hours', { narrow: false, link: profileUrl })}
  ${pic('hero', heroAlt, { narrow: true, link: profileUrl })}
</p>

<p>
  ${pic('label-works', labelAlt('works'), { narrow: true })}
${workBlock}
</p>

<p>
  ${pic('stack', stackAlt, { narrow: true })}
</p>

<p>
  ${pic('label-activity', labelAlt('activity'), { narrow: true })}
  ${pic('year', yearAlt, { narrow: true })}
</p>

<p>
  ${pic('label-after', labelAlt('after'), { narrow: true })}
  ${pic('night-desk', deskAlt, { narrow: false })}
</p>

<p>
  ${pic('footer', `“${profile.quote.en}” — «${profile.quote.fa}» Explore the repositories.`, { narrow: true, link: allReposUrl })}
</p>
`;

fs.writeFileSync(path.join(ROOT, 'README.md'), readme);
console.log(`Wrote README.md with ${assetRef} asset URLs`);
