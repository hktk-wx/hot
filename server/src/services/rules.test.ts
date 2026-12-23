import { describe, it, expect } from 'vitest';
import { classifyCategory, analyzeSentiment, predictByRule } from './rules';

describe('classifyCategory', () => {
  it('识别科技类', () => {
    expect(classifyCategory('OpenAI 发布全新大模型')).toBe('科技');
    expect(classifyCategory('华为新款芯片发布')).toBe('科技');
  });
  it('识别财经类', () => {
    expect(classifyCategory('A股大涨 央行宣布降息')).toBe('财经');
  });
  it('无匹配时归入综合', () => {
    expect(classifyCategory('今天天气不错适合出门')).toBe('综合');
  });
});

describe('analyzeSentiment', () => {
  it('识别负面情感', () => {
    expect(analyzeSentiment('某公司股价暴跌 股东起诉').sentiment).toBe('negative');
  });
  it('识别正面情感', () => {
    expect(analyzeSentiment('股价创新高 上涨突破').sentiment).toBe('positive');
  });
  it('中性文本返回 neutral', () => {
    expect(analyzeSentiment('今天天气不错').sentiment).toBe('neutral');
  });
});

describe('predictByRule', () => {
  it('无历史热度时按绝对阈值判断', () => {
    expect(predictByRule(200, null)).toBe('爆点');
    expect(predictByRule(100, null)).toBe('HOT');
    expect(predictByRule(50, null)).toBe('平稳');
  });
  it('按增速判断爆点', () => {
    expect(predictByRule(150, 100)).toBe('爆点');
    expect(predictByRule(110, 100)).toBe('HOT');
    expect(predictByRule(102, 100)).toBe('平稳');
  });
  it('历史热度为 0 时按绝对阈值', () => {
    expect(predictByRule(100, 0)).toBe('HOT');
  });
});
