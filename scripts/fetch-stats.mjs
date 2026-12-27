#!/usr/bin/env node
// Fetches the small, real slice of GitHub data the profile art needs.
// Usage: GITHUB_TOKEN=... node scripts/fetch-stats.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const profile = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'profile.json'), 'utf8'));
const login = profile.user;
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!token) {
  console.error('Missing GITHUB_TOKEN (or GH_TOKEN).');
  process.exit(1);
}

// GitHub's contribution graph is a Sunday-to-Saturday grid. Show the same
// 52/53-week window GitHub uses: from the Sunday on or before 364 days ago.
const now = new Date();
const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
const from = new Date(today);
from.setUTCDate(from.getUTCDate() - 364);
from.setUTCDate(from.getUTCDate() - from.getUTCDay());
const fromIso = from.toISOString().replace('.000Z', 'Z');
const toIso = now.toISOString().replace(/\.\d{3}Z$/, 'Z');

const query = `query($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){
    login
    name
    createdAt
    followers{ totalCount }
    following{ totalCount }
    repositories(privacy:PUBLIC, ownerAffiliations:OWNER, first:100, orderBy:{field:STARGAZERS, direction:DESC}){
      totalCount
      nodes{
        name
        description
        stargazerCount
        forkCount
        isFork
        createdAt
        primaryLanguage{ name }
        url
        pushedAt
      }
    }
    contributionsCollection(from:$from, to:$to){
      contributionCalendar{
        totalContributions
        weeks{ contributionDays{ contributionCount, date, weekday } }
      }
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      restrictedContributionsCount
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'vitalistxxx-profile-refresh'
  },
  body: JSON.stringify({ query, variables: { login, from: fromIso, to: toIso } })
});

if (!res.ok) {
  console.error(`GitHub GraphQL failed: HTTP ${res.status}`);
  console.error((await res.text()).slice(0, 600));
  process.exit(1);
}

const payload = await res.json();
if (payload.errors || !payload.data || !payload.data.user) {
  console.error('GitHub GraphQL returned errors:', JSON.stringify(payload.errors || payload).slice(0, 900));
  process.exit(1);
}

const u = payload.data.user;
const cal = u.contributionsCollection.contributionCalendar;
const stats = {
  profile: {
    login: u.login,
    name: u.name,
    createdAt: u.createdAt,
    followers: u.followers.totalCount,
    following: u.following.totalCount,
    publicRepos: u.repositories.totalCount
  },
  repositories: u.repositories.nodes.map((r) => ({
    name: r.name,
    description: (r.description || '').replace(/\s+/g, ' ').trim(),
    stars: r.stargazerCount,
    forks: r.forkCount,
    isFork: r.isFork,
    createdAt: r.createdAt,
    language: r.primaryLanguage ? r.primaryLanguage.name : null,
    url: r.url,
    pushedAt: r.pushedAt
  })),
  contributions: {
    total: cal.totalContributions,
    commits: u.contributionsCollection.totalCommitContributions,
    pullRequests: u.contributionsCollection.totalPullRequestContributions,
    issues: u.contributionsCollection.totalIssueContributions,
    repositories: u.contributionsCollection.totalRepositoryContributions,
    restricted: u.contributionsCollection.restrictedContributionsCount,
    weeks: cal.weeks.map((w) => w.contributionDays.map((d) => ({ d: d.date, w: d.weekday, c: d.contributionCount })))
  }
};

fs.writeFileSync(path.join(ROOT, 'data', 'stats.json'), JSON.stringify(stats, null, 2) + '\n');
const original = stats.repositories.filter((r) => !r.isFork && r.name !== login).length;
console.log(
  `Fetched ${stats.profile.login}: ${stats.profile.publicRepos} public repos, ${original} original builds, ` +
  `${stats.contributions.total} contributions across ${stats.contributions.weeks.length} weeks.`
);
