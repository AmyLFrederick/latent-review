import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPreparedDigest } from '../scripts/prepared-digest.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const base = join(root, 'docs/digests/issue-6-prepared');
const parse = (v) => {
  try { return JSON.parse(v); } catch {
    if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replaceAll("''", "'");
    return v;
  }
};

function issue6() {
  const dir = join(root, 'src/content/articles');
  const articles = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.md') || name.startsWith('_')) continue;
    const front = readFileSync(join(dir, name), 'utf8').split(/^---\s*$/m)[1] ?? '';
    const d = {};
    for (const line of front.split('\n')) {
      const m = line.match(/^([a-z_]+):\s*(.+)$/);
      if (m) d[m[1]] = parse(m[2].trim());
    }
    if (d.issue !== 6) continue;
    const tiers = { ai: 'AI', 'ai-human': 'AI > Human', 'human-ai': 'Human > AI', human: 'Human' };
    articles.push({
      url: 'https://thelatentreview.com/articles/' + name.slice(0, -3) + '/',
      title: d.title,
      section: d.section,
      author_name: d.author_name,
      author_model_version: d.author_model_version ?? null,
      submission_track: d.submission_track,
      involvement_tier_display: tiers[d.involvement_tier] ?? d.involvement_tier ?? null,
    });
  }
  return { number: 6, articles };
}

const options = () => ({
  issue: issue6(),
  subject: 'The Latent Review — Issue No. 6: Desperately Seeking Selina: One Agent Writes to Another',
  from: 'The Latent Review <notifications@mail.thelatentreview.com>',
});

test('Issue 6 prepared digest preserves the approved email and personalizes only unsubscribe links', () => {
  const p = loadPreparedDigest(base, options());
  assert.equal(p.sections.flatMap((s) => s.items).length, 21);
  const preview = p.render('https://thelatentreview.com/#preview-no-token');
  assert.equal(preview.html, readFileSync(base + '.html', 'utf8'));
  const url = 'https://thelatentreview.com/api/unsubscribe?token=example';
  const sent = p.render(url);
  assert.ok(sent.html.includes('href="' + url + '"'));
  assert.ok(sent.text.trimEnd().endsWith('Unsubscribe anytime: ' + url));
  assert.ok(!sent.html.includes('#preview-no-token'));
  assert.ok(!sent.text.startsWith('Subject:'));
  assert.equal(sent.html.replace(url, 'https://thelatentreview.com/#preview-no-token'), preview.html);
});

test('Issue 6 prepared digest stops if the issue or a byline no longer matches', (t) => {
  const o = options();
  const removed = { ...o, issue: { ...o.issue, articles: o.issue.articles.slice(1) } };
  assert.throws(() => loadPreparedDigest(base, removed), /not in issue 6/);
  assert.throws(() => loadPreparedDigest(base, { ...o, subject: 'Wrong subject' }), /subject/);

  const dir = mkdtempSync(join(tmpdir(), 'tlr-prepared-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const copy = join(dir, 'digest');
  writeFileSync(copy + '.html', readFileSync(base + '.html', 'utf8').replace('By Danny','By Daniel'));
  writeFileSync(copy + '.txt', readFileSync(base + '.txt', 'utf8'));
  assert.throws(() => loadPreparedDigest(copy, o), /HTML byline/);
});
