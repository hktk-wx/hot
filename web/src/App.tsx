import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CollectionPayload, HotEvent, SourceStatus } from './types';
import { fetchHotspots, fetchSources } from './lib/api';
import { getSocket } from './lib/socket';
import { Radar } from './components/Radar';
import { FilterBar } from './components/FilterBar';
import { HotCard, type CardVariant } from './components/HotCard';
import { DetailPanel } from './components/DetailPanel';

function SkeletonGrid() {
  return (
    <div className="grid auto-rows-[190px] grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className={`glass animate-pulse rounded-2xl ${i === 0 ? 'md:col-span-2 md:row-span-2' : ''}`}
        />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="glass flex flex-col items-center gap-3 rounded-2xl px-6 py-16 text-center">
      <span className="text-3xl">📡</span>
      <p className="text-sm text-purple-200/60">暂无热点数据，正在等待首次采集…</p>
    </div>
  );
}

export default function App() {
  const [events, setEvents] = useState<HotEvent[]>([]);
  const [sources, setSources] = useState<SourceStatus[]>([]);
  const [category, setCategory] = useState('');
  const [source, setSource] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<HotEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);

  useEffect(() => {
    fetchSources().then(setSources).catch(console.error);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const evs = await fetchHotspots({ category, source, q: query });
      setEvents(evs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [category, source, query]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    const handler = (p: CollectionPayload) => {
      setLastUpdate(p.collectedAt);
      void load();
    };
    socket.on('collection', handler);
    return () => {
      socket.off('collection', handler);
    };
  }, [load]);

  const onlineSources = useMemo(() => sources.filter((s) => s.lastSuccess).length, [sources]);

  return (
    <div className="min-h-full">
      <Radar events={events.length} sources={onlineSources} lastUpdate={lastUpdate} />
      <FilterBar
        category={category}
        source={source}
        query={query}
        sources={sources}
        onCategory={setCategory}
        onSource={setSource}
        onQuery={setQuery}
      />

      <main className="px-6 pb-10 md:px-10">
        {loading && events.length === 0 ? (
          <SkeletonGrid />
        ) : events.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid auto-rows-[190px] grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((ev, i) => {
              const variant: CardVariant = i === 0 ? 'hero' : i % 5 === 2 ? 'wide' : 'normal';
              return <HotCard key={ev.id} event={ev} variant={variant} index={i} onOpen={setSelected} />;
            })}
          </div>
        )}
      </main>

      {selected && <DetailPanel key={selected.id} event={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
