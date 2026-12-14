const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

// A tiny in-memory stand-in for the MongoDB collection, so tests need no database.
function fakeCollection() {
  const docs = [];
  return {
    insertOne: async (d) => { docs.push(d); },
    find: () => ({
      sort: () => ({
        limit: () => ({ toArray: async () => [...docs].reverse() }),
        toArray: async () => [...docs].reverse(),
      }),
    }),
  };
}

let server;
let base;
let collection = fakeCollection();

before(async () => {
  server = createApp(() => collection).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('GET /health returns ok', async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await res.json()).status, 'ok');
});

test('POST /notes stores a note and GET /api/notes returns it', async () => {
  const res = await fetch(`${base}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'hello devops' }),
  });
  assert.strictEqual(res.status, 201);
  const all = await (await fetch(`${base}/api/notes`)).json();
  assert.strictEqual(all[0].text, 'hello devops');
});

test('POST /notes rejects an empty note', async () => {
  const res = await fetch(`${base}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '   ' }),
  });
  assert.strictEqual(res.status, 400);
});

test('GET / renders the page with the note', async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /Notes App/);
  assert.match(html, /hello devops/);
});

test('returns 503 when the database is not connected', async () => {
  collection = null;
  const res = await fetch(`${base}/api/notes`);
  assert.strictEqual(res.status, 503);
  collection = fakeCollection();
});
