import type { CollectionPayload, HotEvent, SourceStatus, TrendPoint } from '../types';

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return (await res.json()) as T;
}

export function fetchHotspots(params: { category?: string; source?: string; q?: string } = {}): Promise<HotEvent[]> {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.source) qs.set('source', params.source);
  if (params.q) qs.set('q', params.q);
  const s = qs.toString();
  return get<HotEvent[]>(`/api/hotspots${s ? `?${s}` : ''}`);
}

export function fetchEvent(id: string): Promise<HotEvent> {
  return get<HotEvent>(`/api/hotspots/${id}`);
}

export function fetchTrends(id: string): Promise<TrendPoint[]> {
  return get<TrendPoint[]>(`/api/trends/${id}`);
}

export function fetchSources(): Promise<SourceStatus[]> {
  return get<SourceStatus[]>('/api/sources');
}

export interface SummaryPayload {
  title: string;
  items: { source: string; title: string }[];
}

/**
 * 流式 AI 摘要：SSE 逐字回调。无 AI key 时后端返回普通 JSON（stream:false），
 * 此处返回 ''（调用方据响应自行降级）。
 */
export async function summarizeStream(
  payload: SummaryPayload,
  onDelta: (delta: string) => void,
): Promise<string> {
  const res = await fetch('/api/ai/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('text/event-stream')) {
    await res.json(); // 非流式兜底
    return '';
  }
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
      const payloadText = t.slice(5).trim();
      if (!payloadText || payloadText === '[DONE]') continue;
      try {
        const json = JSON.parse(payloadText);
        if (typeof json.delta === 'string') {
          full += json.delta;
          onDelta(json.delta);
        }
      } catch {
        /* 忽略非 JSON 行 */
      }
    }
  }
  return full;
}

/** 供 socket 事件兜底使用的类型导出（避免未使用告警） */
export type { CollectionPayload };
