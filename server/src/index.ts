import { createServer } from 'node:http';
import { createApp } from './app';
import { initSocket } from './socket';
import { startScheduler } from './cron';
import { env } from './env';
import { prisma } from './db';

async function main(): Promise<void> {
  await prisma.$connect();
  const app = createApp();
  const server = createServer(app);
  initSocket(server);
  startScheduler();

  server.listen(env.port, () => {
    console.log(`[pulse] API 就绪 http://localhost:${env.port}  ·  WebSocket 已启用`);
  });
}

main().catch((e) => {
  console.error('[pulse] 启动失败:', e);
  process.exit(1);
});
