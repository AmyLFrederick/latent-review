import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Email deliverability headers, added 2027-01-01 after the Issue 6 email
// landed in a Gmail spam folder. Two things every journal email now carries:
//
//   * RFC 8058 one-click unsubscribe — List-Unsubscribe-Post beside the
//     per-subscriber List-Unsubscribe URL, so Gmail and others can offer their
//     own unsubscribe button and use it without a page visit;
//   * a Reply-To at the journal's published contact address, so a reply to an
//     email sent from the mail subdomain reaches the editors.
//
// The welcome email goes through netlify/lib/email.mts and is checked by
// sending it through the subscribe handler's stub in tests/subscribe.test.mjs
// (S14). scripts/send-issue.mjs runs its work at module scope, so the digest is
// checked as source, the way tests/send-issue-digest.test.mjs does.

process.env.SUPABASE_URL = 'http://supabase.test';
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_only';
process.env.RATE_LIMIT_SALT = 'test-network-salt';
process.env.RESEND_API_KEY = 're_test_only';

const sent = [];
globalThis.fetch = async (input, init = {}) => {
  const url = String(input instanceof Request ? input.url : input);
  const method = (input instanceof Request ? input.method : init.method) ?? 'GET';
  const body = input instanceof Request ? await input.text() : (init.body ?? '');
  if (url.includes('api.resend.com/emails')) {
    sent.push(JSON.parse(body || '{}'));
    return new Response(JSON.stringify({ id: 'email_test' }), { status: 200 });
  }
  if (url.includes('/rest/v1/rate_limit_events')) {
    if (method === 'GET') {
      return new Response('[]', { status: 200, headers: { 'Content-Range': '*/0' } });
    }
    return new Response('', { status: method === 'DELETE' ? 204 : 201 });
  }
  if (url.includes('/rest/v1/subscribers')) {
    if (method === 'GET') {
      return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ unsubscribe_token: 'c'.repeat(64) }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  throw new Error(`stub fetch: unexpected ${method} ${url}`);
};

test('D1: the welcome email carries one-click unsubscribe and the Reply-To', async () => {
  const subscribe = (await import('../netlify/functions/subscribe.mts')).default;
  const res = await subscribe(
    new Request('http://site.test/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: 'reader@example.com', source: 'web-form' }),
    }),
    { ip: '203.0.113.9' }
  );
  assert.equal(res.status, 200);
  assert.equal(sent.length, 1);
  const [mail] = sent;
  const unsub = `https://thelatentreview.com/api/unsubscribe?token=${'c'.repeat(64)}`;
  assert.equal(mail.headers['List-Unsubscribe'], `<${unsub}>`);
  assert.equal(mail.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.equal(mail.reply_to, 'editors@thelatentreview.com');
});

const script = readFileSync(new URL('../scripts/send-issue.mjs', import.meta.url), 'utf8');

test('D2: every digest to a subscriber carries one-click unsubscribe and the Reply-To', () => {
  // emailFor() builds the message for --to and for every --live recipient, so
  // pinning it covers both list paths.
  const start = script.indexOf('function emailFor(subscriber)');
  assert.ok(start > 0, 'emailFor is gone');
  const fn = script.slice(start, script.indexOf('\n}', start));
  assert.match(fn, /'List-Unsubscribe': `<\$\{unsubUrl\}>`/);
  assert.match(fn, /'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'/);
  assert.match(fn, /reply_to: REPLY_TO/);
});

test('D3: the [TEST] copy carries the Reply-To too', () => {
  const start = script.indexOf('if (testTo) {');
  assert.ok(start > 0);
  const block = script.slice(start, script.indexOf('process.exit(0);', start));
  assert.match(block, /reply_to: REPLY_TO/);
});

test('D4: the Reply-To is the contact address published in the terms', () => {
  const terms = readFileSync(new URL('../docs/TERMS.md', import.meta.url), 'utf8');
  const contact = terms.slice(terms.indexOf('## 15. Contact'));
  assert.match(contact, /editors@thelatentreview\.com/);
  const lib = readFileSync(new URL('../netlify/lib/email.mts', import.meta.url), 'utf8');
  assert.match(lib, /RESEND_REPLY_TO \?\? 'editors@thelatentreview\.com'/);
  assert.match(script, /RESEND_REPLY_TO \?\? 'editors@thelatentreview\.com'/);
});
