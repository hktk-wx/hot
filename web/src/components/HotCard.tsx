import type { HotEvent } from '../types';
import { sourceLabel } from '../lib/labels';
import { CategoryChip, NewBadge, PredictionBadge, SentimentDot } from './badges';
import { Sparkline } from './Sparkline';

export type CardVariant = 'hero' | 'wide' | 'normal';

interface HotCardProps {
  event: HotEvent;
  variant: CardVariant;
  index: number;
  onOpen: (e: HotEvent) => void;
}

const VARIANT_SPAN: Record<CardVariant, string> = {
  hero: 'md:col-span-2 md:row-span-2',
  wide: 'md:col-span-2',
  normal: '',
};

export function HotCard({ event, variant, index, onOpen }: HotCardProps) {
  const sources = [...new Set(event.items.map((it) => it.source))];
  const isNew = (event.trend?.length ?? 0) <= 2;
  const hero = variant === 'hero';
  const summary = event.summary ?? event.insight;

  return (
    <button
      type="button"
      onClick={() => onOpen(event)}
      className={`glass glass-hover rise-in group relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl p-4 text-left ${VARIANT_SPAN[variant]}`}
      style={{ animationDelay: `${Math.min(index * 40, 500)}ms` }}
    >
      <div className="flex items-center gap-2">
        <span className={`font-mono font-semibold text-accent-soft ${hero ? 'text-3xl' : 'text-xl'}`}>
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <PredictionBadge value={event.prediction} />
          <CategoryChip value={event.category} />
          <SentimentDot value={event.sentiment} />
          <NewBadge show={isNew} />
        </div>
        <span className="ml-auto font-mono text-xs text-purple-200/50">{Math.round(event.hotScore)}</span>
      </div>

      <h3 className={`font-semibold leading-snug ${hero ? 'text-xl md:text-2xl' : 'text-base'}`}>
        {event.title}
      </h3>

      {summary && (
        <p className={`line-clamp-3 text-purple-200/65 ${hero ? 'text-sm' : 'text-[13px]'}`}>{summary}</p>
      )}

      <div className="mt-auto flex items-end gap-3">
        <div className="flex flex-wrap gap-1">
          {sources.slice(0, 4).map((s) => (
            <span key={s} className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] text-accent-soft">
              {sourceLabel(s)}
            </span>
          ))}
        </div>
        <div className="ml-auto h-10 w-28 shrink-0">
          <Sparkline data={(event.trend ?? []).map((t) => ({ score: t.score, capturedAt: t.capturedAt }))} />
        </div>
      </div>
    </button>
  );
}
