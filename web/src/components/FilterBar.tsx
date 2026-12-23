import type { SourceStatus } from '../types';

const CATEGORIES = ['全部', '科技', '财经', '体育', '娱乐', '社会', '国际', '综合'];

interface FilterBarProps {
  category: string;
  source: string;
  query: string;
  sources: SourceStatus[];
  onCategory: (c: string) => void;
  onSource: (s: string) => void;
  onQuery: (q: string) => void;
}

export function FilterBar({ category, source, query, sources, onCategory, onSource, onQuery }: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 px-6 pb-4 md:flex-row md:items-center md:justify-between md:px-10">
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((c) => {
          const active = category === (c === '全部' ? '' : c);
          return (
            <button
              key={c}
              onClick={() => onCategory(c === '全部' ? '' : c)}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                active
                  ? 'bg-primary/40 text-primary-soft border border-primary-soft/60'
                  : 'text-purple-200/60 border border-transparent hover:text-purple-100'
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <select
          value={source}
          onChange={(e) => onSource(e.target.value)}
          className="rounded-lg border border-primary-soft/25 bg-panel px-3 py-1.5 text-sm text-purple-100 outline-none focus:border-accent-soft/60"
        >
          <option value="">全部来源</option>
          {sources
            .filter((s) => s.enabled)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </select>

        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="搜索热点…"
          className="w-40 rounded-lg border border-primary-soft/25 bg-panel px-3 py-1.5 text-sm text-purple-100 placeholder-purple-200/40 outline-none focus:border-accent-soft/60 md:w-56"
        />
      </div>
    </div>
  );
}
