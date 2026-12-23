import { describe, it, expect } from 'vitest';
import { clusterItems } from './cluster';
import { textSimilarity } from './similar';
import type { RawHotItem } from '../connectors/types';

describe('textSimilarity', () => {
  it('相同文本相似度为 1', () => {
    expect(textSimilarity('苹果发布新手机', '苹果发布新手机')).toBe(1);
  });
  it('无关文本相似度为 0', () => {
    expect(textSimilarity('苹果手机', '今天天气')).toBe(0);
  });
});

describe('clusterItems', () => {
  it('合并相同事件的多源条目', () => {
    const items: RawHotItem[] = [
      { title: '苹果发布 iPhone 16', source: 'weibo', rank: 1 },
      { title: '苹果发布 iPhone 16', source: 'bilibili', rank: 5 },
      { title: '今天天气不错', source: 'sspai', rank: 1 },
    ];
    const clusters = clusterItems(items);
    expect(clusters.length).toBe(2);

    const apple = clusters.find((c) => c.title.includes('苹果'));
    expect(apple).toBeDefined();
    expect(apple!.sources).toEqual(['weibo', 'bilibili']);
    expect(apple!.items.length).toBe(2);
    // 多源加权：score = ΣheatScore + (sources-1)*20
    expect(apple!.score).toBe(49 + 45 + 20);
  });

  it('不同事件保持独立', () => {
    const items: RawHotItem[] = [
      { title: '美国大选结果出炉', source: 'weibo', rank: 1 },
      { title: '新款游戏主机发布', source: 'bilibili', rank: 2 },
    ];
    const clusters = clusterItems(items);
    expect(clusters.length).toBe(2);
  });

  it('按热度更高的条目标题作为事件标题', () => {
    // 构造相似标题（jaccard ≥ 0.5）以便合并
    const sim: RawHotItem[] = [
      { title: '苹果手机发布', source: 'weibo', rank: 50 },
      { title: '苹果手机发布新款', source: 'bilibili', rank: 1 },
    ];
    const clusters = clusterItems(sim);
    expect(clusters.length).toBe(1);
    // rank=1（热度更高）的标题应成为事件标题
    expect(clusters[0].title).toBe('苹果手机发布新款');
  });
});
