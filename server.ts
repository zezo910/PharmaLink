import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiRouter } from './server/api';
import { initDatabase } from './server/db';
import { seedDemoData } from './server/seed';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

async function startServer() {
  initDatabase();
  seedDemoData();

  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'pharmalink-api', time: new Date().toISOString() });
  });

  app.use('/api', createApiRouter());

  if (!isProduction) {
    // Development: Vite serves the React app with hot reload from the same port.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve the files built by `npm run build`.
    const distDir = path.resolve(rootDir, 'dist');
    if (!fs.existsSync(distDir)) {
      throw new Error('dist/ not found. Run `npm run build` before `npm start`.');
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PharmaLink is running on http://localhost:${PORT}`);
  });
}

startServer().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
