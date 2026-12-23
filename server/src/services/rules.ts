export type Sentiment = 'positive' | 'negative' | 'neutral';
export type Prediction = 'HOT' | '爆点' | '平稳';

const CATEGORY_RULES: [string, string[]][] = [
  ['科技', ['AI', '人工智能', '芯片', '半导体', '手机', '苹果', '华为', '小米', '特斯拉', '互联网', '算法', '大模型', '机器人', '航天', '卫星', '科技', 'ChatGPT', 'OpenAI', '自动驾驶']],
  ['财经', ['股市', '股价', '涨', '跌', '人民币', '美元', '加息', '降息', '央行', '经济', '房地产', '基金', 'IPO', '财报', 'A股', '港股', '美股']],
  ['体育', ['足球', '篮球', '世界杯', '奥运会', 'NBA', 'CBA', '中超', '冠军', '比赛', '球', '教练', '球员']],
  ['娱乐', ['明星', '电影', '电视剧', '综艺', '演唱会', '演员', '导演', '票房', '娱乐圈', '偶像']],
  ['社会', ['警方', '通报', '事故', '地震', '火灾', '暴雨', '台风', '高考', '政策', '民生', '医院', '救援', '调查']],
  ['国际', ['美国', '俄罗斯', '乌克兰', '中东', '以色列', '日本', '韩国', '欧洲', '联合国', '北约', '特朗普', '普京', '外交']],
];

const SENTIMENT_RULES: [Sentiment, string[]][] = [
  ['negative', ['暴跌', '崩', '事故', '死亡', '危机', '制裁', '亏损', '失败', '争议', '丑闻', '爆炸', '地震', '火灾', '裁员', '召回', '起诉', '下跌', '破发', '暴雷']],
  ['positive', ['突破', '上涨', '创新高', '夺冠', '成功', '利好', '喜讯', '复苏', '增长', '获奖', '发布', '融资', '上市', '涨停', '新高']],
];

function containsAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

export function classifyCategory(title: string): string {
  for (const [cat, words] of CATEGORY_RULES) {
    if (containsAny(title, words)) return cat;
  }
  return '综合';
}

export function analyzeSentiment(title: string): { sentiment: Sentiment; keywords: string[] } {
  const keywords: string[] = [];
  for (const [sent, words] of SENTIMENT_RULES) {
    for (const w of words) {
      if (title.includes(w)) keywords.push(w);
    }
  }
  let sentiment: Sentiment = 'neutral';
  if (keywords.length > 0) {
    const neg = keywords.filter((k) => SENTIMENT_RULES[0][1].includes(k)).length;
    const pos = keywords.filter((k) => SENTIMENT_RULES[1][1].includes(k)).length;
    sentiment = neg > pos ? 'negative' : pos > neg ? 'positive' : 'neutral';
  }
  return { sentiment, keywords };
}

/** 基于热度序列 / 增速的爆点预测（本地规则） */
export function predictByRule(score: number, prevScore: number | null): Prediction {
  if (prevScore == null || prevScore <= 0) {
    if (score >= 150) return '爆点';
    if (score >= 80) return 'HOT';
    return '平稳';
  }
  const delta = (score - prevScore) / prevScore;
  if (delta >= 0.3) return '爆点';
  if (delta >= 0.05) return 'HOT';
  return '平稳';
}
