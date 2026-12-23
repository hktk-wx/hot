import type { Connector, RawHotItem } from './types';
import { fetchJson } from './http';
import { env } from '../env';

const BASE = 'https://api.x.com/2/';

async function obtainBearerToken(): Promise<string | null> {
  if (!env.xApiKey || !env.xApiSecret) return null;
  const cred = Buffer.from(`${env.xApiKey}:${env.xApiSecret}`).toString('base64');
  const data = await fetchJson<any>(
    `${BASE}oauth2/token`,
    { Authorization: `Basic ${cred}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    10_000,
  ).catch(() => null);
  if (!data?.access_token) return null;
  return String(data.access_token);
}

async function searchRecent(): Promise<RawHotItem[]> {
  const bearer = env.xBearerToken || (await obtainBearerToken());
  if (!bearer) return [];
  const url = `${BASE}tweets/search/recent?query=${encodeURIComponent(env.xSearchQuery)}&max_results=100&tweet.fields=public_metrics,created_at`;
  const data = await fetchJson<any>(url, { Authorization: `Bearer ${bearer}` });
  const tweets: any[] = Array.isArray(data?.data) ? data.data : [];
  const items: RawHotItem[] = tweets.map((t: any): RawHotItem => {
      const metrics = t?.public_metrics ?? {};
      const heat = Number(metrics.retweet_count ?? 0) * 2 + Number(metrics.like_count ?? 0);
      return {
        title: String(t?.text ?? '').trim().replace(/\s+/g, ' '),
        source: 'x',
        sourceUrl: t?.id ? `https://x.com/i/web/status/${t.id}` : undefined,
        heat,
        raw: t,
      };
    });
  return items
    .filter((x) => x.title.length > 0)
    .sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0))
    .slice(0, 50)
    .map((x, i) => ({ ...x, rank: i + 1 }));
}

export function createTwitterConnectors(): Connector[] {
  const enabled = Boolean(env.xBearerToken || (env.xApiKey && env.xApiSecret));
  return [
    {
      id: 'x',
      name: 'X(Twitter)',
      enabled,
      intervalMs: 30 * 60_000,
      fetch: searchRecent,
    },
  ];
}
