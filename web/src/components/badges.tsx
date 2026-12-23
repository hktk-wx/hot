import type { Sentiment } from '../types';

const PREDICTION_STYLE: Record<string, string> = {
  '爆点': 'border-amber-400/50 text-amber-300 bg-amber-400/10',
  HOT: 'border-rose-400/50 text-rose-300 bg-rose-400/10',
  平稳: 'border-slate-400/30 text-slate-300 bg-slate-400/10',
};

export function PredictionBadge({ value }: { value: string | null }) {
  if (!value || value === '平稳') return null;
  const icon = value === '爆点' ? '⚡' : '🔥';
  const cls = PREDICTION_STYLE[value] ?? PREDICTION_STYLE.HOT;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      <span>{icon}</span>
      {value}
    </span>
  );
}

export function CategoryChip({ value }: { value: string | null }) {
  if (!value) return null;
  return (
    <span className="rounded-full border border-primary-soft/40 bg-primary/15 px-2 py-0.5 text-[11px] text-primary-soft">
      {value}
    </span>
  );
}

const SENTIMENT_DOT: Record<string, string> = {
  positive: 'bg-emerald-400',
  negative: 'bg-rose-400',
  neutral: 'bg-slate-400',
};

const SENTIMENT_TEXT: Record<string, string> = {
  positive: '利好',
  negative: '利空',
  neutral: '中性',
};

export function SentimentDot({ value }: { value: string | null }) {
  if (!value) return null;
  const sent = (value as Sentiment) in SENTIMENT_DOT ? (value as Sentiment) : 'neutral';
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-purple-200/70">
      <span className={`h-2 w-2 rounded-full ${SENTIMENT_DOT[sent]}`} />
      {SENTIMENT_TEXT[sent]}
    </span>
  );
}

export function NewBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="rounded-full border border-emerald-400/50 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
      NEW
    </span>
  );
}
