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
    raw: { pubDate: it.pubDate },
  })).filter((x) => x.title.length > 0);
}

/** 搜索引擎 / 新闻聚合 RSS（Bing News / Google News） */
export function createWebSearchConnectors(): Connector[] {
  return [
    {
      id: 'web-bing',
      name: 'Bing 资讯',
      enabled: true,
      intervalMs: 30 * 60_000,
      // setmkt=zh-CN 会触发 Bing 302 重定向到首页，去掉后返回标准 RSS
      fetch: () => fetchRss('https://www.bing.com/news/search?q=%E7%83%AD%E7%82%B9%E6%96%B0%E9%97%BB&format=rss', 'bing'),
    },
    {
      id: 'web-google',
      name: 'Google News',
      enabled: true,
      intervalMs: 30 * 60_000,
      fetch: () => fetchRss('https://news.google.com/rss?hl=zh-CN&gl=CN&ceid=CN:zh-Hans', 'google-news'),
    },
  ];
}
