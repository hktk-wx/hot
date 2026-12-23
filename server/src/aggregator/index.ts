import { prisma } from '../db';
import { createConnectors } from '../connectors';
import type { ConnectorStatus, RawHotItem } from '../connectors/types';
import { clusterItems, type ClusterResult } from './cluster';
import { classify, sentiment, summarize } from '../services/ai';
import { predictByRule } from '../services/rules';
import { textSimilarity } from './similar';

export interface CollectResult {
  collectedAt: Date;
  totalItems: number;
  totalEvents: number;
  newEvents: string[];
  updatedEvents: string[];
  sourceStatus: ConnectorStatus[];
}

export const connectorStatus = new Map<string, ConnectorStatus>();

interface ExistingEvent {
  id: string;
  title: string;
  hotScore: number;
}

async function listExistingEvents(): Promise<ExistingEvent[]> {
  const events = await prisma.event.findMany({
    where: { status: 'active' },
    select: { id: true, title: true, hotScore: true },
  });
  return events;
}

async function upsertEvent(
  cluster: ClusterResult,
  existing: ExistingEvent[],
  collectionTime: Date,
): Promise<{ id: string; isNew: boolean }> {
  // 在已存在事件里找相似标题
  let best: ExistingEvent | null = null;
  let bestSim = 0;
  for (const e of existing) {
    const sim = textSimilarity(cluster.title, e.title);
    if (sim > bestSim) {
      bestSim = sim;
      best = e;
    }
  }

  const itemRows = cluster.items.map((it) => ({
    title: it.title,
    source: it.source,
    sourceUrl: it.sourceUrl ?? null,
    rank: it.rank ?? null,
    heat: it.heat ?? null,
    rawPayload: it.raw ? JSON.stringify(it.raw).slice(0, 2000) : null,
    fetchedAt: collectionTime,
  }));

  if (best && bestSim >= 0.5) {
    // 更新已有事件
    const prevScore = best.hotScore;
    const prediction = predictByRule(cluster.score, prevScore);
    const updated = await prisma.event.update({
      where: { id: best.id },
      data: {
        title: cluster.title,
        hotScore: cluster.score,
        prediction,
        updatedAt: collectionTime,
      },
    });
    // 重建该事件的多源条目快照
    await prisma.hotItem.deleteMany({ where: { eventId: best.id } });
    if (itemRows.length > 0) {
      await prisma.hotItem.createMany({
        data: itemRows.map((r) => ({ ...r, eventId: best.id })),
      });
    }
    // 记录热度采样点
    await prisma.trendPoint.create({
      data: { eventId: best.id, score: cluster.score, capturedAt: collectionTime },
    });
    return { id: updated.id, isNew: false };
  }

  // 新建事件
  const prediction = predictByRule(cluster.score, null);
  const created = await prisma.event.create({
    data: {
      title: cluster.title,
      hotScore: cluster.score,
      prediction,
      firstSeenAt: collectionTime,
      updatedAt: collectionTime,
      items: { create: itemRows },
      trend: { create: { score: cluster.score, capturedAt: collectionTime } },
    },
  });
  return { id: created.id, isNew: true };
}

/** 为 Top 事件补充 AI/规则标注（分类、情感、摘要） */
async function annotateTopEvents(limit = 15): Promise<void> {
  const events = await prisma.event.findMany({
    where: { status: 'active' },
    orderBy: { hotScore: 'desc' },
    take: limit,
    include: { items: { take: 5, orderBy: { heat: 'desc' } } },
  });

  for (const ev of events) {
    const context = ev.items.map((it) => `[${it.source}] ${it.title}`).join('\n');
    const [cat, sent, summ] = await Promise.all([
      ev.category ? Promise.resolve(ev.category) : classify(ev.title),
      ev.sentiment ? Promise.resolve(ev.sentiment) : sentiment(ev.title).then((s) => s.sentiment),
      ev.summary ? Promise.resolve(null) : summarize(ev.title, context),
    ]);
    const patch: Record<string, string> = {};
    if (!ev.category && cat) patch.category = cat;
    if (!ev.sentiment && sent) patch.sentiment = sent;
    if (!ev.summary && summ?.summary) patch.summary = summ.summary;
    if (!ev.insight && summ?.insight) patch.insight = summ.insight;
    if (Object.keys(patch).length > 0) {
      await prisma.event.update({ where: { id: ev.id }, data: patch }).catch(() => {});
    }
  }
}

export async function collectAll(): Promise<CollectResult> {
  const connectors = createConnectors().filter((c) => c.enabled);
  const allItems: RawHotItem[] = [];
  const sourceStatus: ConnectorStatus[] = [];
  const collectionTime = new Date();

  await Promise.all(
    connectors.map(async (c) => {
      let lastSuccess = false;
      let lastError: string | null = null;
      let itemCount = 0;
      try {
        const items = await c.fetch();
        allItems.push(...items);
        itemCount = items.length;
        lastSuccess = true;
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
      }
      const st: ConnectorStatus = {
        id: c.id,
        name: c.name,
        enabled: c.enabled,
        lastRunAt: collectionTime,
        lastSuccess,
        lastError,
        itemCount,
      };
      connectorStatus.set(c.id, st);
      sourceStatus.push(st);
    }),
  );

  const clusters = clusterItems(allItems);
  const existing = await listExistingEvents();
  const newEvents: string[] = [];
  const updatedEvents: string[] = [];

  for (const cluster of clusters.slice(0, 120)) {
    const r = await upsertEvent(cluster, existing, collectionTime);
    if (r.isNew) newEvents.push(r.id);
    else updatedEvents.push(r.id);
  }

  await annotateTopEvents();

  return {
    collectedAt: collectionTime,
    totalItems: allItems.length,
    totalEvents: clusters.length,
    newEvents,
    updatedEvents,
    sourceStatus,
  };
}
