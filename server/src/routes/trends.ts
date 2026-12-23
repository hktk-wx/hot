import { Router } from 'express';
import { prisma } from '../db';

export const trendsRouter = Router();

/** GET /api/trends/:id 事件热度时间序列 */
trendsRouter.get('/:id', async (req, res) => {
  const points = await prisma.trendPoint.findMany({
    where: { eventId: req.params.id },
    orderBy: { capturedAt: 'asc' },
  });
  res.json(points);
});
