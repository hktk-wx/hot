import { chat, aiAvailable } from './openrouter';
import { analyzeSentiment, classifyCategory, type Sentiment } from './rules';

export interface EventAnnotation {
  category: string;
  sentiment: Sentiment;
  keywords: string[];
  summary: string | null;
  insight: string | null;
}

const SYSTEM = '你是「Pulse 脉搏」热点雷达的中文分析助手。你的输出必须准确、客观、简洁，明确基于输入，不编造事实。';

/** AI 分类打标（失败时本地规则兜底） */
export async function classify(title: string): Promise<string> {
  if (!aiAvailable()) return classifyCategory(title);
  try {
    const out = await chat(
      [
        { role: 'system', content: `${SYSTEM} 请对给定热点标题分类，从 科技/财经/体育/娱乐/社会/国际/综合 中选一个，只输出 JSON：{"category":"..."}` },
        { role: 'user', content: title },
      ],
      { json: true, maxTokens: 64 },
    );
    const parsed = out ? JSON.parse(out) : null;
    return typeof parsed?.category === 'string' ? parsed.category : classifyCategory(title);
  } catch {
    return classifyCategory(title);
  }
}

/** AI 情感分析（失败时本地规则兜底） */
export async function sentiment(title: string): Promise<{ sentiment: Sentiment; keywords: string[] }> {
  if (!aiAvailable()) return analyzeSentiment(title);
  try {
    const out = await chat(
      [
        { role: 'system', content: `${SYSTEM} 请分析给定热点标题的情感倾向，输出 JSON：{"sentiment":"positive|negative|neutral","keywords":["词1","词2"]}` },
        { role: 'user', content: title },
      ],
      { json: true, maxTokens: 128 },
    );
    const parsed = out ? JSON.parse(out) : null;
    if (parsed && ['positive', 'negative', 'neutral'].includes(parsed.sentiment)) {
      return { sentiment: parsed.sentiment as Sentiment, keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 5) : [] };
    }
    return analyzeSentiment(title);
  } catch {
    return analyzeSentiment(title);
  }
}

/** AI 摘要 + 一句话解读（无 Key 时返回 null） */
export async function summarize(
  title: string,
  context: string,
): Promise<{ summary: string | null; insight: string | null }> {
  if (!aiAvailable()) return { summary: null, insight: null };
  try {
    const out = await chat(
      [
        { role: 'system', content: `${SYSTEM} 输出 JSON：{"summary":"2-3句客观摘要","insight":"一句话犀利解读（为什么这事值得关注）"}` },
        { role: 'user', content: `标题：${title}\n相关来源信息：${context.slice(0, 800)}` },
      ],
      { json: true, maxTokens: 512 },
    );
    const parsed = out ? JSON.parse(out) : null;
    return {
      summary: typeof parsed?.summary === 'string' ? parsed.summary : null,
      insight: typeof parsed?.insight === 'string' ? parsed.insight : null,
    };
  } catch {
    return { summary: null, insight: null };
  }
}
