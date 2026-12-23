import Parser from 'rss-parser';
import type { Connector, RawHotItem } from './types';
import { fetchText } from './http';

const parser = new Parser({ timeout: 10_000 });

async function fetchRss(url: string, source: string, limit = 30): Promise<RawHotItem[]> {
  const xml = await fetchText(url);
  const feed = await parser.parseString(xml);
  return (feed.items ?? []).slice(0, limit).map((it, i) => ({
    title: String(it.title ?? '').trim(),
    source,
    sourceUrl: it.link ?? undefined,
    rank: i + 1,
    heat: undefined,
    raw: { pubDate: it.pubDate, creator: it.creator },
  })).filter((x) => x.title.length > 0);
}

/** 媒体 RSS（36氪 / 少数派） */
export function createRssConnectors(): Connector[] {
  return [
    {
      id: 'rss-36kr',
      name: '36氪',
      // 36kr.com/feed 已改为 HTML 反爬页（返回非 XML），rss-parser 解析失败，暂时禁用
      enabled: false,
      intervalMs: 30 * 60_000,
      fetch: () => fetchRss('https://36kr.com/feed', '36kr'),
    },
    {
      id: 'rss-sspai',
      name: '少数派',
      enabled: true,
      intervalMs: 30 * 60_000,
      fetch: () => fetchRss('https://sspai.com/feed', 'sspai'),
    },
  ];
}
