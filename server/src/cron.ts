import cron from 'node-cron';
import { env } from './env';
import { collectAll } from './aggregator';
import { emitEvent } from './socket';

export function startScheduler(): void {
  const run = async () => {
    try {
      const result = await collectAll();
      emitEvent('collection', {
        collectedAt: result.collectedAt.toISOString(),
        totalItems: result.totalItems,
        totalEvents: result.totalEvents,
        newEvents: result.newEvents.length,
        updatedEvents: result.updatedEvents.length,
        sourceStatus: result.sourceStatus,
      });
      console.log(
        `[pulse] 采集完成：${result.totalItems} 条 → ${result.totalEvents} 个事件（新增 ${result.newEvents.length}）`,
      );
    } catch (e) {
      console.error('[pulse] 采集失败:', e);
    }
  };

  // 启动即采集一次，随后按 CRON_INTERVAL_MIN 定时
  void run();
  cron.schedule(`*/${env.cronIntervalMin} * * * *`, () => void run());
}
