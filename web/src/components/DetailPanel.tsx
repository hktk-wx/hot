import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HotEvent } from '../types';
import { sourceLabel } from '../lib/labels';
import { summarizeStream } from '../lib/api';
import { CategoryChip, PredictionBadge, SentimentDot } from './badges';

interface DetailPanelProps {
  event: HotEvent;
  onClose: () => void;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const TOOLTIP_STYLE = {
  contentStyle: {
    background: '#1a1030',
    border: '1px solid rgba(167,139,250,0.3)',
    borderRadius: 8,
    color: '#e8e4f4',
    fontSize: 12,
  },
  labelStyle: { color: '#a78bfa' },
};

export function DetailPanel({ event, onClose }: DetailPanelProps) {
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState('');

  const trendData = useMemo(
    () => (event.trend ?? []).map((t) => ({ t: formatTime(t.capturedAt), v: t.score })),
    [event.trend],
  );

  const summary = streamText || event.summary || '';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSummarize = async () => {
    setStreaming(true);
    setStreamText('');
    try {
      await summarizeStream(
        { title: event.title, items: event.items.map((it) => ({ source: it.source, title: it.title })) },
        (delta) => setStreamText((prev) => prev + delta),
      );
    } catch (e) {
      console.error(e);
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-primary-soft/20 bg-panel/95 backdrop-blur-xl rise-in">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-primary-soft/15 bg-panel/90 px-6 py-5 backdrop-blur">
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold leading-snug">{event.title}</h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <PredictionBadge value={event.prediction} />
              <CategoryChip value={event.category} />
              <SentimentDot value={event.sentiment} />
              <span className="font-mono text-xs text-purple-200/50">热度 {Math.round(event.hotScore)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-primary-soft/25 px-2.5 py-1 text-purple-200/70 transition-colors hover:border-accent-soft/50 hover:text-purple-100"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-6 px-6 py-5">
          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-widest text-accent-soft uppercase">AI 摘要</h3>
            {summary ? (
              <p className={`text-sm leading-relaxed text-purple-100/85 ${streaming ? 'stream-cursor' : ''}`}>
                {summary}
              </p>
            ) : (
              <p className="text-sm text-purple-200/50">该事件暂无 AI 摘要。</p>
            )}
            {event.insight && !streamText && (
              <p className="mt-2 rounded-lg border border-accent-soft/20 bg-accent/10 px-3 py-2 text-sm text-accent-soft">
                💡 {event.insight}
              </p>
            )}
            <button
              type="button"
              onClick={handleSummarize}
              disabled={streaming}
              className="mt-3 rounded-lg border border-primary-soft/40 bg-primary/20 px-3 py-1.5 text-sm text-primary-soft transition-colors hover:bg-primary/30 disabled:opacity-50"
            >
              {streaming ? '生成中…' : '⚡ AI 解读'}
            </button>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-widest text-accent-soft uppercase">热度脉搏</h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,139,250,0.12)" />
                  <XAxis dataKey="t" tick={{ fontSize: 10, fill: 'rgba(232,228,244,0.5)' }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 10, fill: 'rgba(232,228,244,0.5)' }} width={44} />
                  <Tooltip {...TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="v" stroke="#22d3ee" strokeWidth={2} fill="url(#trendFill)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-widest text-accent-soft uppercase">多源追踪</h3>
            <ul className="flex flex-col gap-2">
              {event.items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 rounded-lg border border-primary-soft/15 bg-panel-2/60 px-3 py-2">
                  <span className="w-14 shrink-0 rounded bg-accent/15 px-1.5 py-0.5 text-center text-[10px] text-accent-soft">
                    {sourceLabel(it.source)}
                  </span>
                  <span className="flex-1 truncate text-sm text-purple-100/85">{it.title}</span>
                  {it.sourceUrl && (
                    <a
                      href={it.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-xs text-accent-soft hover:underline"
                    >
                      原文 ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
