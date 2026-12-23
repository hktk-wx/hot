import { Router } from 'express';
import { prisma } from '../db';

export const hotspotsRouter = Router();

/** GET /api/hotspots?category=&source=&q=&limit= */
hotspotsRouter.get('/', async (req, res) => {
  const { category, source, q, limit } = req.query;
  const where: Record<string, unknown> = { status: 'active' };
  if (typeof category === 'string' && category) where.category = category;
  if (typeof source === 'string' && source) where.items = { some: { source } };
  if (typeof q === 'string' && q) where.title = { contains: q };

  const take = Math.min(Number(limit) || 50, 200);
  const events = await prisma.event.findMany({
    where,
    orderBy: { hotScore: 'desc' },
    take,
    include: {
      items: { orderBy: { heat: 'desc' }, take: 10 },
      trend: { orderBy: { capturedAt: 'asc' }, take: 48 },
    },
  });
  res.json(events);
});

/** GET /api/hotspots/:id */
hotspotsRouter.get('/:id', async (req, res) => {
  const event = await prisma.event.findUnique({
    where: { id: req.params.id },
    include: { items: { orderBy: { heat: 'desc' } }, trend: { orderBy: { capturedAt: 'asc' } } },
  });
  if (!event) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  res.json(event);
});
