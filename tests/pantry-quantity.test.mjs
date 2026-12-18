import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../backend/package.json', import.meta.url));
const express = require('express');
const jwt = require('jsonwebtoken');
test('the quantity endpoint validates input and scopes one UPDATE to its owner', async (t) => {
  process.env.DATABASE_URL = 'postgres://127.0.0.1:1/unused';
  process.env.JWT_SECRET = randomUUID();
  const { default: router } = await import('../backend/routes/pantryItems.js');
  const { default: db } = await import('../backend/src/index.js');
  const id = randomUUID();
  const userId = randomUUID();
  const other = randomUUID();
  const server = express().use(express.json()).use('/pantry', router).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const patch = (body, user = userId, itemId = id) =>
    fetch('http://127.0.0.1:' + server.address().port + '/pantry/quantity/' + itemId, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(user ? { Authorization: 'Bearer ' + jwt.sign({ id: user }, process.env.JWT_SECRET) } : {}),
      },
      body: JSON.stringify(body),
    });
  // Compile Drizzle's real SQL but never connect to a database in unit tests.
  const update = db.update.bind(db);
  const writes = [];
  t.mock.method(db, 'update', (table) => ({
    set: (fields) => ({
      where: (where) => ({
        returning: async () => {
          const query = update(table).set(fields).where(where).returning().toSQL();
          writes.push(query);
          return query.params.includes(userId) ? [{ id, userId, ...fields }] : [];
        },
      }),
    }),
  }));
  const unauthorized = await patch({ quantity: 1 }, null);
  assert.equal(unauthorized.status, 400); // Current authentication middleware rejects missing headers with 400.
  assert.match((await unauthorized.json()).error, /no token/);
  assert.equal((await patch({ quantity: 1 }, userId, 'bad-id')).status, 400);
  for (const quantity of [-1, '', '  ', '-3', '1kg', '1e3', 'NaN', 'Infinity', true, null, [], {}]) {
    assert.equal((await patch({ quantity })).status, 400);
  }
  for (const field of ['name', 'userId', 'unit', 'expiry_date', 'category', 'is_running_low']) {
    assert.equal((await patch({ quantity: 1, [field]: 'invalid' })).status, 400);
  }
  assert.equal(writes.length, 0);
  for (const quantity of ['1.25', 0, 0.5]) {
    const response = await patch({ quantity });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.quantity, String(quantity));
    const query = writes.at(-1);
    assert.match(query.sql, /set "quantity" = \$1 where .*"id" = \$2 and .*"user_id" = \$3/i);
    assert.deepEqual(query.params, [String(quantity), id, userId]);
  }
  assert.equal((await patch({ quantity: 2 }, other)).status, 404);
});
