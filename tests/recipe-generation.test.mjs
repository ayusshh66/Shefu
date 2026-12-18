import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

// Use the backend's installed SDK and Express router. No real credentials,
// account, pantry or network service are needed.
const require = createRequire(new URL('../backend/package.json', import.meta.url));
const express = require('express');
const jwt = require('jsonwebtoken');
const request = globalThis.fetch;

test('recipe generation contract', async (t) => {
  process.env.NODE_ENV = 'development';
  process.env.GEMINI_RECIPE_MODEL = '';
  process.env.GEMINI_API_KEY = 'test-only';
  process.env.JWT_SECRET = 'temporary-test-secret';
  process.env.DATABASE_URL = 'postgres://127.0.0.1:1/unused';
  const input = {
    ingredients: ['carrots'],
    dietaryRestrictions: ['Vegan', 'No peanuts'],
    servings: 2,
    cookingTime: 'quick',
    cuisineType: 'Indian',
  };
  const recipes = ['Carrot soup', 'Carrot salad', 'Roasted carrots'].map((name, i) => ({
    name,
    description: name,
    cuisineType: 'Indian',
    difficulty: 'easy',
    prepTime: 5,
    cookTime: 10,
    servings: 2,
    ingredients: [{ name: 'carrots', quantity: 2, unit: 'pieces' }],
    instructions: [
      'Rinse the carrots, peel and trim the ends.',
      'Cut into even pieces on a stable chopping board.',
      [
        'Simmer the pieces in a small pot of water for 12 minutes until soft.',
        'Grate the pieces into a large bowl and toss until evenly mixed.',
        'Spread on a tray and roast at 200°C for 20 minutes until golden.',
      ][i],
      'Taste a piece for tenderness and divide between two bowls.',
    ],
    dietaryTags: input.dietaryRestrictions,
    cookingTips: [],
  }));
  let finishReason = 'STOP',
    answer = recipes,
    status = 200;
  const logs = [];
  t.mock.method(console, 'error', (label, details) => {
    if (label === '[recipes/generate]') logs.push(details);
  });
  const calls = [];
  const personal = randomBytes(32).toString('base64');
  let usePersonal = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const credential = new Headers(options.headers).get('x-goog-api-key');
    assert.ok(credential === (usePersonal ? personal : 'test-only'), 'Wrong API source');
    calls.push({ ...JSON.parse(options.body), path: new URL(url).pathname });
    if (status === 504) throw new DOMException('timeout', 'AbortError');
    if (status === 404)
      return Response.json(
        {
          error: {
            code: 404,
            status: 'NOT_FOUND',
            message: 'Model unavailable. Key test-only. Bearer hidden-token',
            details: [{ reason: 'MODEL_NOT_FOUND', metadata: { secret: 'private-data' } }],
          },
        },
        { status },
      );
    if (status !== 200)
      return Response.json({ error: { code: status, message: 'mock error' } }, { status });
    const text = typeof answer === 'string' ? answer : JSON.stringify(answer);
    return Response.json({
      candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason }],
      usageMetadata: { candidatesTokenCount: 123, totalTokenCount: 321 },
    });
  });

  const { default: router } = await import('../backend/routes/recipe.js');
  const { default: database } = await import('../backend/src/index.js');
  const { sealKey } = await import('../backend/utils/geminiCredentials.js');
  process.env.GEMINI_KEY_ENCRYPTION_SECRET = randomBytes(32).toString('base64');
  const saved = sealKey('test', personal);
  t.mock.method(database.query.geminiSettings, 'findFirst', async () =>
    usePersonal ? { ...saved, personal: true } : undefined,
  );
  const server = express().use(express.json()).use('/api/recipes', router).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/recipes/generate';
  const headers = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + jwt.sign({ id: 'test' }, process.env.JWT_SECRET),
  };
  const post = (body) => request(url, { method: 'POST', headers, body: JSON.stringify(body) });

  await t.test('rejects empty input before contacting Gemini', async () => {
    assert.equal((await post({ ingredients: [] })).status, 400);
    assert.equal(calls.length, 0);
  });
  await t.test('one personalized request returns three recipes and preserves data', async () => {
    const res = await post(input);
    assert.equal(res.status, 200);
    const payload = await res.json();
    assert.deepEqual(payload.recipes, recipes);
    assert.deepEqual(payload.data, recipes[0]);
    assert.equal(calls.length, 1);
    assert.match(calls[0].path, /\/models\/gemini-3\.1-flash-lite:generateContent$/);
    const prompt = calls[0].contents[0].parts[0].text;
    for (const term of ['Vegan', 'No peanuts', 'Indian', 'carrots', 'under 30'])
      assert(prompt.includes(term));
    assert.match(prompt, /6–12 ordered steps/);
    assert.equal(calls[0].generationConfig.responseJsonSchema.items.properties.instructions.minItems, 4);
    assert.equal(calls[0].generationConfig.responseJsonSchema.minItems, 3);
    assert.equal(calls[0].generationConfig.responseJsonSchema.maxItems, 3);
  });
  await t.test(
    'a connected key returns the same batch contract with one call and no re-verification',
    async () => {
      usePersonal = true;
      try {
        const before = calls.length;
        const res = await post({ ...input, apiSource: 'personal' });
        assert.equal(res.status, 200);
        const data = await res.json();
        assert.deepEqual(data.recipes, recipes);
        assert.equal(calls.length - before, 1);
        assert.deepEqual(calls.at(-1), calls[0]);
        assert.ok(!JSON.stringify([data, logs, calls]).includes(personal));
      } finally {
        usePersonal = false;
      }
    },
  );
  await t.test(
    'pantry includes today in the local timezone and skips expired and empty items',
    async (t) => {
      const { default: db } = await import('../backend/src/index.js');
      const now = Date.parse('2026-03-07T21:00:00Z');
      t.mock.method(Date, 'now', () => now);
      const stock = [
        { name: 'yesterday', quantity: '5', unit: 'g', expiryDate: '2026-03-07' },
        { name: 'today', quantity: '3', unit: 'g', expiryDate: '2026-03-08' },
        { name: 'empty', quantity: '0', unit: 'g', expiryDate: null },
        { name: 'no-date', quantity: '1', unit: 'g', expiryDate: null },
      ];
      t.mock.method(db, 'select', () => ({ from: () => ({ where: async () => stock }) }));
      const res = await post({ ...input, usePantryIngredients: true, timezoneOffset: -330 });
      assert.equal(res.status, 200);
      const prompt = calls.at(-1).contents[0].parts[0].text;
      assert.match(prompt, /"priorityIngredients":\["today"\]/);
      assert.match(prompt, /no-date/);
      assert.doesNotMatch(prompt, /yesterday|"empty"/);
    },
  );
  const alterLast = (patch) => [recipes[0], recipes[1], { ...recipes[2], ...patch }];
  for (const [label, upstream, payload, expected, stage] of [
    ['invalid JSON', 200, 'private-data', 502, 'json_parse'],
    ['empty response', 200, '', 502, 'empty_output'],
    ['two recipes', 200, recipes.slice(0, 2), 502, 'schema_validation'],
    [
      'empty method',
      200,
      alterLast({ instructions: ['Cook.', 'Cook.', 'Cook.', 'Cook.'] }),
      502,
      'incomplete_method',
    ],
    ['duplicate title', 200, alterLast({ name: 'Carrot Soup!' }), 502, 'duplicate_name'],
    [
      'duplicate method',
      200,
      alterLast({ instructions: recipes[0].instructions }),
      502,
      'duplicate_instructions',
    ],
    ['missing restrictions', 200, alterLast({ dietaryTags: [] }), 502, 'missing_dietary_tag'],
    [
      'excluded ingredient',
      200,
      alterLast({ ingredients: [{ name: 'peanut oil', unit: 'tsp', quantity: 2 }] }),
      502,
      'excluded_ingredient',
    ],
    ['rate limit', 429, null, 429, 'quota'],
    ['upstream failure', 500, null, 502, 'gemini_request'],
    ['timeout', 504, null, 504, 'timeout'],
  ]) {
    await t.test(label + ' fails without retry', async () => {
      status = upstream;
      answer = payload;
      const count = calls.length;
      const res = await post(input);
      assert.equal(res.status, expected);
      assert.equal(calls.length - count, 1);
      assert.equal((await res.json()).status, 'error');
      const log = logs.at(-1);
      assert.equal(log.stage, stage);
      assert.equal(log.status, expected);
      if (stage === 'json_parse') assert.equal(log.exception, 'SyntaxError');
      if (stage === 'schema_validation') assert.match(log.issues, /recipes \(too_small\)/);
      assert.doesNotMatch(JSON.stringify(log), /private-data|test-only|Carrot soup|No peanuts/);
    });
  }

  await t.test('distinguishes token truncation from malformed JSON', async () => {
    status = 200;
    finishReason = 'MAX_TOKENS';
    answer = '[{"name":"private-data';
    const res = await post(input);
    assert.equal(res.status, 502);
    const log = logs.at(-1);
    assert.equal(log.stage, 'output_truncated');
    assert.equal(log.finishReason, 'MAX_TOKENS');
    assert.equal(log.outputTokens, 123);
    assert.doesNotMatch(JSON.stringify(log), /private-data/);
  });

  await t.test('records the original model failure without exposing secrets', async () => {
    status = 404;
    const res = await post(input);
    assert.equal(res.status, 502);
    const log = logs.at(-1);
    assert.equal(log.apiKeyAvailable, true);
    assert.equal(log.stage, 'model_unavailable');
    assert.equal(log.upstreamStatus, 404);
    assert.equal(log.providerStatus, 'NOT_FOUND');
    assert.equal(log.exception, 'ApiError');
    assert.match(log.message, /Model unavailable/);
    assert.doesNotMatch(JSON.stringify(log), /test-only|hidden-token|private-data/);
    assert.doesNotMatch(await res.text(), /Model unavailable|NOT_FOUND|test-only|hidden-token/);
  });

  await t.test('keeps provider diagnostics out of production', async () => {
    process.env.NODE_ENV = 'production';
    status = 404;
    const before = logs.length;
    const res = await post(input);
    assert.equal(res.status, 502);
    assert.equal(logs.length, before);
    assert.doesNotMatch(await res.text(), /Model unavailable|NOT_FOUND|test-only|hidden-token/);
  });
});
