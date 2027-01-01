import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Checks for /api/unsubscribe, added 2027-01-01 with one-click unsubscribe
// (RFC 8058). A mail client that sees List-Unsubscribe and
// List-Unsubscribe-Post POSTs to the List-Unsubscribe URL with the body
// `List-Unsubscribe=One-Click`; the token is in the query string. The button on
// the unsubscribe page still posts the token in the form body, and that path
// must keep working exactly as before.

process.env.SUPABASE_URL = 'http://supabase.test';
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_only';

const unsubscribe = (await import('../netlify/functions/unsubscribe.mts')).default;

const GOOD = 'a'.repeat(64);

const stub = { row: null, updates: [], failUpdates: false };

globalThis.fetch = async (input, init = {}) => {
  const url = String(input instanceof Request ? input.url : input);
  const method = (input instanceof Request ? input.method : init.method) ?? 'GET';
  const body = input instanceof Request ? await input.text() : (init.body ?? '');
  if (!url.includes('/rest/v1/subscribers')) throw new Error(`stub fetch: unexpected ${method} ${url}`);

  const token = decodeURIComponent(url).match(/unsubscribe_token=eq\.([a-f0-9]*)/)?.[1] ?? '';
  const matches = stub.row && stub.row.token === token;

  if (method === 'GET') {
    return new Response(JSON.stringify(matches ? [{ status: stub.row.status }] : []), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (method === 'PATCH') {
    if (stub.failUpdates) return new Response('{"message":"boom"}', { status: 500 });
    stub.updates.push({ token, body: JSON.parse(body || '{}') });
    if (matches && stub.row.status !== 'unsubscribed') {
      stub.row.status = 'unsubscribed';
      return new Response(JSON.stringify({ id: 'sub_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    // .maybeSingle() with no matching row: PostgREST answers 406 for zero rows
    // when an object was requested, which supabase-js reports as an error only
    // for .single(). maybeSingle turns it into null data; answer the same way
    // the handler treats "nothing updated".
    return new Response(JSON.stringify(null), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  throw new Error(`stub fetch: unexpected ${method} ${url}`);
};

const origError = console.error;
console.error = () => {};
process.on('exit', () => {
  console.error = origError;
});

beforeEach(() => {
  stub.row = { token: GOOD, status: 'confirmed' };
  stub.updates = [];
  stub.failUpdates = false;
});

const oneClick = (token, body = 'List-Unsubscribe=One-Click') =>
  new Request(`http://site.test/api/unsubscribe?token=${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

const button = (token) =>
  new Request('http://site.test/api/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }).toString(),
  });

test('U1: a one-click POST with the token in the query unsubscribes the row', async () => {
  const res = await unsubscribe(oneClick(GOOD));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Unsubscribed/);
  assert.equal(stub.updates.length, 1);
  assert.equal(stub.updates[0].token, GOOD);
  assert.equal(stub.updates[0].body.status, 'unsubscribed');
  assert.equal(stub.row.status, 'unsubscribed');
});

test('U2: a repeated one-click POST is harmless and still says unsubscribed', async () => {
  stub.row.status = 'unsubscribed';
  const res = await unsubscribe(oneClick(GOOD));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /already off the list|receives nothing further/);
});

test('U3: a one-click POST with a bogus token fails gracefully and writes nothing', async () => {
  for (const bad of ['nope', 'b'.repeat(64), '', "' OR 1=1 --"]) {
    const res = await unsubscribe(oneClick(bad));
    assert.equal(res.status, 200, `bogus token ${JSON.stringify(bad)} should not error`);
    assert.match(await res.text(), /isn.t valid|doesn.t match/);
  }
  // A well-formed token nobody holds may reach the update, but the update is
  // filtered by token, so it matches no row.
  assert.ok(stub.updates.every((u) => u.token !== GOOD), 'no real subscription is touched');
  assert.equal(stub.row.status, 'confirmed');
});

test('U4: a one-click body does not take a token from anywhere but the query', async () => {
  // The body names no token; a POST with the one-click body and no query token
  // must not unsubscribe anybody.
  const res = await unsubscribe(
    new Request('http://site.test/api/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'List-Unsubscribe=One-Click',
    })
  );
  assert.match(await res.text(), /isn.t valid/);
  assert.deepEqual(stub.updates, []);
});

test('U5: the page button still unsubscribes with the token in the form body', async () => {
  const res = await unsubscribe(button(GOOD));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Unsubscribed/);
  assert.equal(stub.row.status, 'unsubscribed');
});

test('U6: GET never unsubscribes, even with a valid token', async () => {
  const res = await unsubscribe(new Request(`http://site.test/api/unsubscribe?token=${GOOD}`));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Leave the list/);
  assert.deepEqual(stub.updates, []);
  assert.equal(stub.row.status, 'confirmed');
});

test('U7: other methods are refused', async () => {
  const res = await unsubscribe(new Request('http://site.test/api/unsubscribe', { method: 'DELETE' }));
  assert.equal(res.status, 405);
});
