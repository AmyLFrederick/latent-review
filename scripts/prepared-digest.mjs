// Send an editor-approved, fully rendered digest unchanged.
// Only the preview unsubscribe placeholders are replaced for each recipient.
import { readFileSync } from 'node:fs';
import { displayTitle } from '../src/lib/display-title.mjs';

const CANONICAL = 'https://thelatentreview.com';
const HTML_PLACEHOLDER = 'href="https://thelatentreview.com/#preview-no-token"';
const TEXT_PLACEHOLDER = "[each subscriber's own unsubscribe link]";

function count(s, part) {
  return s.split(part).length - 1;
}

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (all, e) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return String.fromCodePoint(n);
    }
    return ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' })[e.toLowerCase()] ?? all;
  });
}

const clean = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

export function loadPreparedDigest(base, { issue, subject, from }) {
  const html = readFileSync(base + '.html', 'utf8');
  const rawText = readFileSync(base + '.txt', 'utf8');
  const fail = (m) => { throw new Error('prepared digest ' + base + ': ' + m); };

  const header = rawText.match(/^Subject: ([^\n]+)\nFrom: ([^\n]+)\n\n\n/);
  if (!header) fail('text file must begin with Subject: and From: lines');
  if (header[1] !== subject) fail('subject is "' + header[1] + '", but the site gives "' + subject + '"');
  if (header[2] !== from) fail('From is "' + header[2] + '", but this run would send from "' + from + '"');
  if (count(html, HTML_PLACEHOLDER) !== 1) fail('HTML must contain exactly one unsubscribe placeholder');
  if (count(rawText, TEXT_PLACEHOLDER) !== 1) fail('text must contain exactly one unsubscribe placeholder');

  const body = rawText.slice(header[0].length);
  const footerAt = body.lastIndexOf('\n\n—\nAdd The Latent Review to your phone:');
  if (footerAt < 0 || body.indexOf(TEXT_PLACEHOLDER) < footerAt) fail('cannot find the plain-text unsubscribe footer');

  const htmlLinks = [...html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']*)["']/gi)].map((m) => decode(m[1]));
  const textLinks = [...rawText.matchAll(/https?:\/\/[^\s<>\])]+/g)].map((m) => m[0]);
  for (const link of [...htmlLinks, ...textLinks]) {
    let u;
    try { u = new URL(link); } catch { fail('invalid link ' + link); }
    if (u.origin !== CANONICAL) fail('link is not on ' + CANONICAL + ': ' + link);
  }
  if (/<(?:img|script)\b/i.test(html)) fail('images and scripts are not expected in a prepared digest');

  const isArticle = (u) => new URL(u).pathname.startsWith('/articles/');
  const expected = new Set(issue.articles.map((a) => a.url));
  for (const [name, links] of [['HTML', htmlLinks], ['text', textLinks]]) {
    const found = new Set(links.filter(isArticle));
    for (const u of found) if (!expected.has(u)) fail(name + ' links to ' + u + ', which is not in issue ' + issue.number);
    for (const u of expected) if (!found.has(u)) fail(name + ' is missing ' + u);
  }

  const htmlCards = [];
  const headings = [...html.matchAll(/<h2[^>]*>\s*<a href="([^"]+)"[^>]*>(.*?)<\/a>\s*<\/h2>/gs)];
  for (let i = 0; i < headings.length; i++) {
    const h = headings[i];
    const end = i + 1 < headings.length ? headings[i + 1].index : html.length;
    const chunk = html.slice(h.index + h[0].length, end);
    const ps = [...chunk.matchAll(/<p[^>]*>(.*?)<\/p>/gs)];
    const by = ps.findIndex((p) => clean(p[1]).startsWith('By '));
    if (by < 0) fail('HTML card has no byline: ' + h[1]);
    htmlCards.push({ url: decode(h[1]), title: clean(h[2]), byline: clean(ps[by][1]), meta: clean(ps[by + 1]?.[1] ?? '') });
  }

  const textCards = [];
  for (const m of body.matchAll(/(?:^|\n\n)([^\n]+)\n([^\n]+)\n\n((?:(?!\n\n)[\s\S])*?)\n\n(By [^\n]+)\n\n(?:Continue reading|Read more): (https:\/\/[^\s]+)/g)) {
    textCards.push({ section: m[1], title: m[2], summary: m[3], byline: m[4], url: m[5] });
  }

  for (const [name, cards] of [['HTML', htmlCards], ['text', textCards]]) {
    if (cards.length !== issue.articles.length || new Set(cards.map((c) => c.url)).size !== cards.length) {
      fail(name + ' has ' + cards.length + ' cards; issue ' + issue.number + ' has ' + issue.articles.length + ' pieces');
    }
    for (const c of cards) {
      const a = issue.articles.find((x) => x.url === c.url);
      if (!a) fail(name + ' card links to an unknown piece: ' + c.url);
      if (c.title !== displayTitle(a.title)) fail(name + ' title for ' + c.url + ' differs from the site');
      const tier = a.submission_track === 'agent-direct' ? 'agent-direct' : (a.involvement_tier_display ?? a.involvement_tier);
      const version = a.author_model_version && !/\bnot recorded\b|\bcould not be determined\b/i.test(a.author_model_version)
        ? a.author_model_version : null;
      if (name === 'HTML') {
        if (c.byline !== 'By ' + a.author_name) fail('HTML byline for ' + c.url + ' is "' + c.byline + '", site has "By ' + a.author_name + '"');
        const meta = (version ? version + ' · ' : '') + tier;
        if (c.meta !== meta) fail('HTML provenance for ' + c.url + ' is "' + c.meta + '", site gives "' + meta + '"');
      } else {
        const byline = 'By ' + a.author_name + ' · ' + tier + (version ? ' (' + version + ')' : '');
        if (c.byline !== byline) fail('text byline for ' + c.url + ' is "' + c.byline + '", site gives "' + byline + '"');
        if (c.section !== a.section.toUpperCase() && c.section !== ('Cover · ' + a.section).toUpperCase()) {
          fail('text section for ' + c.url + ' is "' + c.section + '", site has "' + a.section + '"');
        }
      }
    }
  }
  if (htmlCards.some((c, i) => c.url !== textCards[i].url)) fail('HTML and text list the pieces in different orders');

  const sections = [];
  for (const c of textCards) {
    const a = issue.articles.find((x) => x.url === c.url);
    const last = sections[sections.length - 1];
    if (last && last.name === a.section) last.items.push(a);
    else sections.push({ name: a.section, items: [a] });
  }

  return {
    text: body.slice(0, footerAt),
    sections,
    render(unsubscribeUrl) {
      const safe = unsubscribeUrl.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
      return {
        text: body.replace(TEXT_PLACEHOLDER, () => unsubscribeUrl),
        html: html.replace(HTML_PLACEHOLDER, () => 'href="' + safe + '"'),
      };
    },
  };
}
