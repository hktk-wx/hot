import { Router } from 'express';
import { chatStream, aiAvailable, type ChatMessage } from '../services/openrouter';
import { analyzeSentiment, classifyCategory } from '../services/rules';

export const aiRouter = Router();

const SUMMARY_SYSTEM =
  '你是「Pulse 脉搏」热点雷达的中文分析助手。输出必须客观、简洁、明确基于输入，不编造事实。';

/** POST /api/ai/summarize  AI 摘要（SSE 流式），无 Key 时返回本地规则兜底 */
aiRouter.post('/summarize', async (req, res) => {
  const body = (req.body ?? {}) as { title?: unknown; items?: unknown };
  const title = typeof body.title === 'string' ? body.title : '';
  const items = Array.isArray(body.items) ? body.items : [];

  if (!title) {
    res.status(400).json({ error: 'title is required' });
    return;
  }

  if (!aiAvailable()) {
    res.json({
      stream: false,
      summary: null,
      insight: null,
      category: classifyCategory(title),
      sentiment: analyzeSentiment(title).sentiment,
    });
    return;
  }

  const context = items
    .map((it: any) => `[${it?.source ?? '来源'}] ${it?.title ?? ''}`)
    .join('\n')
    .slice(0, 1000);

  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: `${SUMMARY_SYSTEM} 先输出 2-3 句客观摘要，然后换行输出「洞察：」并给出犀利的一句话解读。`,
    },
    { role: 'user', content: `标题：${title}\n相关来源：\n${context}` },
  ];

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    await chatStream(messages, (delta) => {
      res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    });
    res.write('data: [DONE]\n\n');
  } catch (e) {
    res.write(`data: ${JSON.stringify({ error: e instanceof Error ? e.message : String(e) })}\n\n`);
  }
  res.end();
});
