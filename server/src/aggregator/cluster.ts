import type { RawHotItem } from '../connectors/types';

export interface ClusterResult {
  title: string;
  items: RawHotItem[];
  sources: string[];
  score: number;
}

const STOPWORDS = new Set([
  '的', '了', '和', '与', '是', '在', '及', '为', '个', '新', '被', '将', '或', '等', '这', '那', '又', '也', '就',
  'a', 'an', 'the', 'of', 'and', 'to', 'in', 'for', 'on', 'with', 'is', 'at', 'by', 'as', 'it', 'from',
]);

function tokens(s: string): Set<string> {
  const parts = s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return new Set(parts.filter((x) => x.length > 1 && !STOPWORDS.has(x)));
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter += 1;
  return inter / (a.size + b.size - inter);
}

function heatScore(item: RawHotItem): number {
  if (item.rank != null) return Math.max(1, 50 - item.rank);
  if (item.heat != null && item.heat > 0) return Math.min(100, Math.round(Math.log10(item.heat + 1) * 10));
  return 10;
}

function textSimilarity(a: string, b: string): number {
  return jaccard(tokens(a), tokens(b));
}

function contains(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (na.length < 4 || nb.length < 4) return false;
  return na.includes(nb) || nb.includes(na);
}

/** 跨源去重聚类：把「同一件事」的多源条目合并为一个事件 */
export function clusterItems(items: RawHotItem[]): ClusterResult[] {
  const clusters: ClusterResult[] = [];
  for (const item of items) {
    const title = item.title.trim();
    if (!title) continue;
    let matched = false;
    for (const c of clusters) {
      const sim = textSimilarity(title, c.title);
      if (sim >= 0.5 || contains(title, c.title)) {
        c.items.push(item);
        c.sources.push(item.source);
        // 用热度更高的条目标题作为事件标题
        if (heatScore(item) > heatScore(c.items[0])) c.title = title;
        matched = true;
        break;
      }
    }
    if (!matched) {
      clusters.push({ title, items: [item], sources: [item.source], score: 0 });
    }
  }
  for (const c of clusters) {
    c.sources = [...new Set(c.sources)];
    c.score = c.items.reduce((s, it) => s + heatScore(it), 0) + (c.sources.length - 1) * 20;
  }
  return clusters.sort((a, b) => b.score - a.score);
}
