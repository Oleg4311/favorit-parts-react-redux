import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchParts, readQuery } from './api.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';
const isDemo = process.env.FAVORIT_DEMO_MODE === 'true';

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/status', (_req, res) => {
  res.json({ mode: isDemo ? 'demo' : 'real' });
});

app.get('/api/parts', async (req, res) => {
  const parsed = readQuery(req.query);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  try {
    const result = await fetchParts({
      key: process.env.FAVORIT_API_KEY,
      ...parsed,
      isDemo,
    });
    res.json(result);
  } catch (error) {
    const upstreamBusinessError = error.name === 'SupplierError';
    const code = error.name === 'AbortError' ? 504 : upstreamBusinessError ? 422 : 502;
    const message = error.name === 'AbortError' ? 'Превышено время ожидания API.' : error.message;
    res.status(code).json({ error: message });
  }
});

// Неизвестные пути /api не должны отдавать HTML фронтенда.
app.use('/api', (_req, res) => res.status(404).json({ error: 'Неизвестный метод API.' }));

const dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(dirname, '../dist');
if (fs.existsSync(path.join(distPath, 'index.html'))) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.listen(PORT, HOST, () => {
  console.log(`API listening at http://${HOST}:${PORT}; mode: ${isDemo ? 'DEMO' : 'REAL'}`);
});
