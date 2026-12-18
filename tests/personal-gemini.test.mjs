import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';

const require = createRequire(new URL('../backend/package.json', import.meta.url));
const express = require('express');
const jwt = require('jsonwebtoken');
const { PgDialect } = require('drizzle-orm/pg-core');
const dialect = new PgDialect();
const randomSecret = () => randomBytes(32).toString('base64');
const shared = randomSecret();
const personalA = randomSecret();
const personalB = randomSecret();
const master = randomSecret();
const userA = randomUUID(),
  userB = randomUUID(),
  userC = randomUUID();
process.env.GEMINI_KEY_ENCRYPTION_SECRET = master;
process.env.GEMINI_API_KEY = shared;
process.env.GEMINI_RECIPE_MODEL = 'gemini-3.1-flash-lite';
process.env.DATABASE_URL = 'postgres://127.0.0.1:1/unused';
process.env.JWT_SECRET = randomSecret();
process.env.NODE_ENV = 'development';
const { sealKey, openKey, publicStatus } = await import('../backend/utils/geminiCredentials.js');
const { verifyRecipeKey } = await import('../backend/utils/gemini.js');
const { default: router } = await import('../backend/routes/recipe.js');
const { default: management } = await import('../backend/routes/gemini.js');
const { default: db } = await import('../backend/src/index.js');
function privateValuesAbsent(data) {
  for (const secret of [personalA, personalB, shared, master])
    assert.ok(!JSON.stringify(data).includes(secret), 'Unexpected credential in public data');
}

test('ciphertext is randomized, bound to the owner, authenticated, and never included in status', () => {
  const one = sealKey(userA, personalA),
    two = sealKey(userA, personalA);
  assert.notEqual(one.encryptedKey, two.encryptedKey);
  assert.equal(one.keyId, two.keyId);
  assert.equal(openKey(userA, one.encryptedKey), personalA);
  assert.throws(() => openKey(userB, one.encryptedKey), { code: 'key_unreadable' });
  const bytes = Buffer.from(one.encryptedKey, 'base64');
  bytes[30] ^= 1;
  assert.throws(() => openKey(userA, bytes.toString('base64')), { code: 'key_unreadable' });
  const info = publicStatus({ ...one, personal: true, promptSeen: true });
  assert.equal(info.source, 'personal');
  assert.equal(info.maskedId, '•••• ' + one.keyId);
  assert(!('encryptedKey' in info));
  privateValuesAbsent([one, two, info]);
});

test('verification uses only a Google model metadata request with credentials in a header', async (t) => {
  let status = 200,
    capable = true;
  const requests = t.mock.method(globalThis, 'fetch', async (url, options) => {
    privateValuesAbsent(url);
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite');
    assert.equal(options.headers['x-goog-api-key'], personalA);
    assert.equal(options.redirect, 'error');
    assert.equal(options.body, undefined);
    return Response.json(
      { supportedGenerationMethods: capable ? ['generateContent'] : [], error: { message: personalA } },
      { status },
    );
  });
  await verifyRecipeKey(personalA);
  assert.equal(requests.mock.callCount(), 1);
  capable = false;
  await assert.rejects(verifyRecipeKey(personalA), { code: 'model_unavailable' });
  for (const [code, expected] of [
    [403, 'invalid_key'],
    [404, 'model_unavailable'],
    [429, 'personal_quota'],
    [503, 'personal_unavailable'],
  ]) {
    status = code;
    await assert.rejects(verifyRecipeKey(personalA), (err) => {
      privateValuesAbsent(err.message);
      return err.code === expected;
    });
  }
});

test('concurrent recipe requests use the authenticated owner, including when Google rejects a key', async (t) => {
  const records = new Map([
    [userA, { ...sealKey(userA, personalA), personal: true }],
    [userB, { ...sealKey(userB, personalB), personal: true }],
  ]);
  t.mock.method(db.query.geminiSettings, 'findFirst', async ({ where }) => {
    const { params } = dialect.sqlToQuery(where);
    assert.equal(params.length, 1);
    return records.get(params[0]);
  });
  const server = express()
    .use('/api/gemini', management)
    .use(express.json())
    .use('/api/recipes', router)
    .listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const send = globalThis.fetch;
  const logs = [];
  t.mock.method(console, 'error', (...args) => logs.push(args));
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    privateValuesAbsent([url, options.body]);
    const credential = new Headers(options.headers).get('x-goog-api-key');
    const code =
      credential === personalA
        ? 429
        : credential === personalB
          ? 403
          : credential === shared
            ? 404
            : 500;
    seen.push(code);
    await new Promise((resolve) => setTimeout(resolve, code % 10));
    return Response.json({ error: { message: 'key=' + credential, code } }, { status: code });
  });
  const headers = (id) => ({
    'content-type': 'application/json',
    Authorization: 'Bearer ' + jwt.sign({ id }, process.env.JWT_SECRET),
  });
  const post = async (id, apiSource) => {
    const res = await send(origin + '/api/recipes/generate', {
      method: 'POST',
      headers: headers(id),
      body: JSON.stringify({ ingredients: ['rice'], userId: userC, apiSource }),
    });
    const data = await res.json();
    privateValuesAbsent(data);
    return [res.status, data.code];
  };
  await t.test(
    'unauthenticated or insecure management and malformed payloads fail before provider access',
    async () => {
      const endpoint = origin + '/api/gemini/key';
      const unauth = await send(endpoint, { method: 'DELETE' });
      assert(!unauth.ok);
      const bad = await send(endpoint, {
        method: 'PUT',
        headers: headers(userA),
        body: '{"key":"' + personalA,
      });
      assert.equal(bad.status, 400);
      privateValuesAbsent(await bad.text());
      process.env.NODE_ENV = 'production';
      try {
        const insecure = await send(endpoint, {
          method: 'PUT',
          headers: { ...headers(userA), 'X-Forwarded-Proto': 'https' },
          body: JSON.stringify({ key: personalA }),
        });
        assert.equal(insecure.status, 403);
      } finally {
        process.env.NODE_ENV = 'development';
      }
      assert.equal(seen.length, 0);
    },
  );
  const results = await Promise.all([post(userA), post(userB), post(userC)]);
  assert.deepEqual(results, [
    [429, 'personal_quota'],
    [422, 'invalid_key'],
    [502, undefined],
  ]);
  assert.deepEqual(seen.sort(), [403, 404, 429]);
  records.get(userA).personal = false;
  assert.deepEqual(await post(userA, 'personal'), [409, 'source_changed']);
  assert.equal(seen.length, 3);
  assert.deepEqual(await post(userA, 'default'), [502, undefined]);
  assert.equal(seen.at(-1), 404);
  delete process.env.GEMINI_KEY_ENCRYPTION_SECRET;
  try {
    assert.throws(() => sealKey(userB, personalB), { code: 'key_storage_unavailable' });
    assert.deepEqual(await post(userB), [503, 'key_storage_unavailable']);
    assert.equal(seen.length, 4);
    assert.deepEqual(await post(userC), [502, undefined]);
  } finally {
    process.env.GEMINI_KEY_ENCRYPTION_SECRET = master;
  }
  assert.equal(seen.length, 5);
  privateValuesAbsent(logs);
});
