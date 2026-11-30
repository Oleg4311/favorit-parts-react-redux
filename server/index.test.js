import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

// Запускается настоящий сервер в демо-режиме: внешний API и ключ не используются.
test('server answers in demo mode and returns JSON 404 for unknown API paths', async (t) => {
  const server = spawn(process.execPath, [fileURLToPath(new URL('./index.js', import.meta.url))], {
    env: { ...process.env, FAVORIT_DEMO_MODE: 'true', FAVORIT_API_KEY: '', HOST: '127.0.0.1', PORT: '8399' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  // dotenv может напечатать свою строку раньше, поэтому ждём именно сообщение о старте.
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (chunk) => { if (String(chunk).includes('API listening')) resolve(); });
    once(server, 'exit').then(() => reject(new Error('server exited before listening')));
  });
  const base = 'http://127.0.0.1:8399/api';

  assert.deepEqual(await (await fetch(`${base}/status`)).json(), { mode: 'demo' });
  assert.equal((await fetch(`${base}/parts`)).status, 400);
  const found = await (await fetch(`${base}/parts?number=A1`)).json();
  assert.ok(found.goods.length > 0);

  const unknown = await fetch(`${base}/unknown`);
  assert.equal(unknown.status, 404);
  assert.ok((await unknown.json()).error);
});
