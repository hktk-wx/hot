import express from 'express';
import { env } from './env';
import { hotspotsRouter } from './routes/hotspots';
import { trendsRouter } from './routes/trends';
import { aiRouter } from './routes/ai';
import { sourcesRouter } from './routes/sources';

export function createApp() {
  const app = express();
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', env.webOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));
  app.use('/api/hotspots', hotspotsRouter);
  app.use('/api/trends', trendsRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/sources', sourcesRouter);

  return app;
}
