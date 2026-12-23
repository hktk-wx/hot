import type { Connector, RawHotItem } from './types';
import { BROWSER_USER_AGENT, fetchJson } from './http';

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

/** 微博热搜 */
async function weibo(): Promise<RawHotItem[]> {
  const data = await fetchJson<any>('https://weibo.com/ajax/side/hotSearch', {
    Referer: 'https://weibo.com/',
    'User-Agent': BROWSER_USER_AGENT,
  });
  const list = asArray(data?.data?.realtime);
  return list.map((it: any, i: number) => ({
    title: String(it.word ?? it.note ?? '').trim(),
    source: 'weibo',
    sourceUrl: it.word_scheme ? `https://s.weibo.com/weibo?q=${encodeURIComponent(it.word_scheme)}` : undefined,
    rank: i + 1,
    heat: Number(it.num ?? it.raw_hot ?? 0) || undefined,
    raw: it,
  })).filter((x) => x.title.length > 0);
}

/** 知乎热榜 */
async function zhihu(): Promise<RawHotItem[]> {
  const data = await fetchJson<any>(
    'https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total?limit=50&desktop=true',
    { Referer: 'https://www.zhihu.com/hot', 'User-Agent': BROWSER_USER_AGENT },
  );
  const list = asArray(data?.data);
  return list.map((it: any, i: number) => ({
    title: String(it?.target?.title ?? it?.target?.title_area?.text ?? '').trim(),
    source: 'zhihu',
    sourceUrl: it?.target?.url ? String(it.target.url).replace('api.zhihu.com', 'www.zhihu.com') : undefined,
    rank: i + 1,
    heat: parseHeatText(it?.detail_text),
    raw: it,
  })).filter((x) => x.title.length > 0);
}

/** 百度热搜 */
async function baidu(): Promise<RawHotItem[]> {
  const data = await fetchJson<any>('https://top.baidu.com/api/board?platform=wise&tab=realtime', {
    Referer: 'https://top.baidu.com/board?tab=realtime',
    'User-Agent': BROWSER_USER_AGENT,
  });
  const cards = asArray(data?.data?.cards);
  const items: RawHotItem[] = [];
  let idx = 0;
  for (const card of cards as any[]) {
    for (const section of asArray(card?.content)) {
      for (const c of asArray((section as any)?.content)) {
        const title = String((c as any)?.word ?? '').trim();
        if (!title) continue;
        idx += 1;
        items.push({
          title,
          source: 'baidu',
          sourceUrl: (c as any)?.url ?? undefined,
          rank: idx,
          heat: undefined,
          raw: c,
        });
      }
    }
  }
  return items;
}

/** B 站热门榜 */
async function bilibili(): Promise<RawHotItem[]> {
  const data = await fetchJson<any>('https://api.bilibili.com/x/web-interface/ranking/v2?rid=0&type=all', {
    Referer: 'https://www.bilibili.com/',
    // 非浏览器 UA 会触发 bilibili 风控返回 code -352
    'User-Agent': BROWSER_USER_AGENT,
  });
  const list = asArray(data?.data?.list);
  return list.map((it: any, i: number) => ({
    title: String(it?.title ?? '').trim(),
    source: 'bilibili',
    sourceUrl: it?.short_link_v2 ?? it?.short_link ?? `https://www.bilibili.com/video/${it?.bvid}`,
    rank: i + 1,
    heat: Number(it?.stat?.view ?? 0) || undefined,
    raw: it,
  })).filter((x) => x.title.length > 0);
}

function parseHeatText(text: unknown): number | undefined {
  if (typeof text !== 'string') return undefined;
  const m = text.match(/[\d,.]+/);
  if (!m) return undefined;
  const n = Number(m[0].replace(/,/g, ''));
  // 知乎热度单位为「万」，近似还原为原始量级
  return text.includes('万') ? n * 10_000 : n;
}

export function createHotlistConnectors(): Connector[] {
  return [
    { id: 'weibo', name: '微博热搜', enabled: true, intervalMs: 30 * 60_000, fetch: weibo },
    { id: 'zhihu', name: '知乎热榜', enabled: true, intervalMs: 30 * 60_000, fetch: zhihu },
    { id: 'baidu', name: '百度热搜', enabled: true, intervalMs: 30 * 60_000, fetch: baidu },
    { id: 'bilibili', name: 'B站热门', enabled: true, intervalMs: 30 * 60_000, fetch: bilibili },
  ];
}
