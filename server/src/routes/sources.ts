import { Router } from 'express';
import { connectorStatus } from '../aggregator';

export const sourcesRouter = Router();

/** GET /api/sources 各数据源最近一次抓取状态 */
sourcesRouter.get('/', (_req, res) => {
  res.json([...connectorStatus.values()]);
});
