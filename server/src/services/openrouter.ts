import { env } from '../env';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export function aiAvailable(): boolean {
  return Boolean(env.openrouterApiKey);
}

/** 单次非流式对话，json=true 时要求返回 JSON 对象 */
export async function chat(
  messages: ChatMessage[],
  opts: { json?: boolean; maxTokens?: number; temperature?: number } = {},
): Promise<string | null> {
  if (!aiAvailable()) return null;
  const body: Record<string, unknown> = {
    model: env.openrouterModel,
    messages,
    temperature: opts.temperature ?? 0.3,
    max_tokens: opts.maxTokens ?? 1024,
  };
  if (opts.json) body.response_format = { type: 'json_object' };

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openrouterApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`OpenRouter HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  const data: any = await res.json();
  return data?.choices?.[0]?.message?.content ?? null;
}

/** 流式对话，逐字回调 onDelta，返回完整文本 */
export async function chatStream(
  messages: ChatMessage[],
  onDelta: (delta: string) => void,
  opts: { maxTokens?: number } = {},
): Promise<string> {
  if (!aiAvailable()) return '';
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openrouterApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.openrouterModel,
      messages,
      stream: true,
      max_tokens: opts.maxTokens ?? 1024,
    }),
  });
  if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);

  const reader = res.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let full = '';
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const payload = t.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const json = JSON.parse(payload);
        const delta = json?.choices?.[0]?.delta?.content;
        if (typeof delta === 'string') {
          full += delta;
          onDelta(delta);
        }
      } catch {
        /* 忽略非 JSON 行 */
      }
    }
  }
  return full;
}
