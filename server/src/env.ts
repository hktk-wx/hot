import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// 加载仓库根目录 .env（server/src/ 上两级）
loadEnv({ path: path.resolve(__dirname, '../../.env') });

function num(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const env = {
  port: num('PORT', 4000),
  databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
  openrouterApiKey: process.env.OPENROUTER_API_KEY ?? '',
  openrouterModel: process.env.OPENROUTER_MODEL ?? 'meta-llama/llama-3.1-8b-instruct',
  xBearerToken: process.env.X_BEARER_TOKEN ?? '',
  xApiKey: process.env.X_API_KEY ?? '',
  xApiSecret: process.env.X_API_SECRET ?? '',
  xSearchQuery: process.env.X_SEARCH_QUERY ?? '(AI OR 人工智能 OR 科技) lang:zh -is:retweet',
  cronIntervalMin: num('CRON_INTERVAL_MIN', 30),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
};
