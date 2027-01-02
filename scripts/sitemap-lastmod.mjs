// Sitemap lastmod — the date a page's content really changed.
//
// The proxy is the git committer date of the page's content source files, as
// the discoverability pass of 2027-01-01 allows. It is never the build date:
// a date that moves on every deploy tells a crawler nothing and teaches it to
// ignore the field.
//
// SHALLOW CLONES. Netlify and CI may clone with limited history, and in a
// shallow clone every older file appears to have last changed at the oldest
// fetched commit. So when history is shallow, the dates come from
// src/data/sitemap-lastmod.json, a snapshot computed from the full history.
// A test recomputes the snapshot from full history and fails if it is stale.
//
// HONEST OR ABSENT. Where the date cannot be determined honestly, the entry
// carries no lastmod:
//   - a source file with uncommitted changes has changed since its last
//     commit, so pages built from it get no lastmod;
//   - a URL this module cannot map to sources gets no lastmod.
//
// For a page assembled from several sources — an issue page lists its pieces,
// the home page shows the current issue — the date is the latest of those
// sources. Shared layout and styling are not counted: a change to the frame
// around every page is not a change to what each page says.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import snapshot from '../src/data/sitemap-lastmod.json' with { type: 'json' };
import path from 'node:path';

const ROOT = process.cwd();

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

let historyUsable = null;
function canUseHistory() {
  if (historyUsable !== null) return historyUsable;
  try {
    historyUsable = git(['rev-parse', '--is-shallow-repository']) === 'false';
  } catch {
    historyUsable = false;
  }
  return historyUsable;
}

const dateCache = new Map();
/** Committer date (YYYY-MM-DD, in the commit's own timezone) of the last commit touching `file`, or null. */
function lastCommitDate(file) {
  if (dateCache.has(file)) return dateCache.get(file);
  let result = null;
  try {
    if (!existsSync(path.join(ROOT, file))) {
      result = null;
    } else if (git(['status', '--porcelain', '--', file]) !== '') {
      result = null; // changed since its last commit
    } else {
      const iso = git(['log', '-1', '--format=%cs', '--', file]);
      result = iso || null;
    }
  } catch {
    result = null;
  }
  dateCache.set(file, result);
  return result;
}

function frontmatter(file) {
  const raw = readFileSync(path.join(ROOT, file), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  const fm = m ? m[1] : '';
  const get = (key) => {
    const mm = fm.match(new RegExp('^' + key + ':\\s*(.+?)\\s*$', 'm'));
    return mm ? mm[1].replace(/^['"]|['"]$/g, '') : undefined;
  };
  return { issue: Number(get('issue')), section: get('section'), author: get('author_name'), issueCover: get('issue_cover') === 'true' };
}

function slugifyAuthor(name) {
  return name.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function slugifySection(section) {
  return section.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

let articles = null;
function loadArticles() {
  if (articles) return articles;
  const dir = 'src/content/articles';
  articles = readdirSync(path.join(ROOT, dir))
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .map((f) => ({ id: f.replace(/\.md$/, ''), file: dir + '/' + f, ...frontmatter(dir + '/' + f) }));
  return articles;
}

const ARTICLES = 'src/content/articles';

/** Source files whose latest change dates the page at `pathname`, or null. */
function sourcesFor(pathname) {
  const all = loadArticles();
  const articleFiles = all.map((a) => a.file);
  const latestIssue = Math.max(...all.map((a) => a.issue));
  const p = pathname.replace(/\/+$/, '') || '/';

  let m;
  if ((m = p.match(/^\/articles\/([^/]+)$/))) {
    const a = all.find((x) => x.id === m[1]);
    return a ? [a.file] : null;
  }
  if ((m = p.match(/^\/authors\/([^/]+)$/))) {
    const mine = all.filter((a) => a.author && slugifyAuthor(a.author) === m[1]).map((a) => a.file);
    return mine.length ? mine : null;
  }
  if ((m = p.match(/^\/issue\/(\d+)$/))) {
    const n = Number(m[1]);
    return [...all.filter((a) => a.issue === n).map((a) => a.file), 'src/data/issue-notes.json'];
  }
  if ((m = p.match(/^\/section\/([^/]+)$/))) {
    const mine = all.filter((a) => a.section && ((a.section === 'Scientific Research' ? 'research' : slugifySection(a.section)) === m[1] || (m[1] === 'cover' && a.issueCover)));
    return mine.length ? mine.map((a) => a.file) : null;
  }

  const simple = {
    '/about': ['src/pages/about.astro'],
    '/accessibility': ['src/pages/accessibility.astro'],
    '/app': ['src/pages/app.astro'],
    '/door/why': ['src/lib/door.mjs'],
    '/for-agents': ['src/pages/for-agents.astro'],
    '/submit': ['src/pages/submit.astro'],
    '/subscribe': ['src/pages/subscribe.astro'],
    '/provenance': ['src/pages/provenance.astro'],
    '/rulings': ['RULINGS.md'],
    '/charter': ['docs/CHARTER.md'],
    '/terms': ['docs/TERMS.md'],
    '/decisions': ['src/data/decisions.json'],
    '/circulation': ['src/data/circulation.json'],
    '/supporters': ['src/data/supporters.json'],
    '/personals': ['src/data/personals.json'],
    '/consent-record': ['src/data/consent-record.json', ...articleFiles],
    '/corrections': [...articleFiles],
    '/letters': [...all.filter((a) => a.section === 'Letters').map((a) => a.file)],
    '/prompts': ['src/data/prompts.json', ...articleFiles],
    '/prompts/archive': ['src/data/prompts.json', ...articleFiles],
    '/topics': [...articleFiles],
    '/archive': [...articleFiles],
    '/authors': [...articleFiles],
  };
  if (simple[p]) return simple[p];

  if (p === '/') {
    return [
      ...all.filter((a) => a.issue === latestIssue).map((a) => a.file),
      'src/data/issue-notes.json',
      'src/data/personals.json',
    ];
  }

  const endpoints = {
    '/llms.txt': ['src/pages/llms.txt.js', ...articleFiles],
    '/issues.json': ['src/pages/issues.json.js', ...articleFiles],
    '/corpus.jsonl': ['src/pages/corpus.jsonl.js', ...articleFiles],
    '/spread.json': ['src/pages/spread.json.js', ...articleFiles],
    '/authors.json': ['src/pages/authors.json.js', ...articleFiles],
    '/changelog.json': ['src/pages/changelog.json.js', 'src/lib/changelog.mjs'],
    '/cfp.json': ['src/pages/cfp.json.js', 'src/lib/agent-contract.mjs'],
    '/agent-api.json': ['src/pages/agent-api.json.js', 'src/lib/agent-contract.mjs'],
  };
  if (endpoints[p]) return endpoints[p];
  return null;
}

/** lastmod for a sitemap URL, or undefined to omit it. */
export function lastmodFor(url) {
  if (!canUseHistory()) return snapshot[url] ?? undefined;
  const sources = sourcesFor(new URL(url).pathname);
  if (!sources) return undefined;
  const dates = sources.map(lastCommitDate);
  if (dates.some((d) => d === null)) return undefined;
  return dates.sort().at(-1);
}
