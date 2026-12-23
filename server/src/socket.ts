import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from './env';

let io: Server | null = null;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, { cors: { origin: env.webOrigin } });
  io.on('connection', (socket) => {
    socket.emit('hello', { ts: Date.now() });
  });
  return io;
}

/** 向所有已连接客户端广播事件 */
export function emitEvent(event: string, payload: unknown): void {
  io?.emit(event, payload);
}
