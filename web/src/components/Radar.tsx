import type { ReactNode } from 'react';

interface RadarProps {
  events: number;
  sources: number;
  lastUpdate: string | null;
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-mono text-2xl font-semibold text-accent-soft glow-accent">{value}</span>
      <span className="text-xs text-purple-200/50">{label}</span>
    </div>
  );
}

function RadarDisc() {
  return (
    <svg width="148" height="148" viewBox="0 0 140 140" className="shrink-0" aria-hidden>
      <defs>
        <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx="70" cy="70" r="66" fill="url(#radarGlow)" />
      {[22, 44, 66].map((r) => (
        <circle key={r} cx="70" cy="70" r={r} fill="none" stroke="rgba(34,211,238,0.22)" strokeWidth="1" />
      ))}
      <line x1="70" y1="4" x2="70" y2="136" stroke="rgba(34,211,238,0.12)" strokeWidth="1" />
      <line x1="4" y1="70" x2="136" y2="70" stroke="rgba(34,211,238,0.12)" strokeWidth="1" />

      {/* 脉冲波纹 */}
      <circle className="radar-ring" cx="70" cy="70" r="66" fill="none" stroke="rgba(34,211,238,0.35)" strokeWidth="1" />
      <circle className="radar-ring" cx="70" cy="70" r="44" fill="none" stroke="rgba(34,211,238,0.3)" strokeWidth="1" style={{ animationDelay: '0.8s' }} />

      {/* 扫描线 */}
      <g className="radar-sweep">
        <path d="M70 70 L70 4 A66 66 0 0 1 117 23 Z" fill="url(#sweepGrad)" />
      </g>

      {/* 目标光点 */}
      <circle cx="88" cy="50" r="3" fill="#22d3ee" className="animate-pulse" />
      <circle cx="47" cy="94" r="2.5" fill="#a78bfa" className="animate-pulse" style={{ animationDelay: '0.5s' }} />
      <circle cx="106" cy="96" r="2" fill="#22d3ee" className="animate-pulse" style={{ animationDelay: '1s' }} />

      <circle cx="70" cy="70" r="3" fill="#22d3ee" />
    </svg>
  );
}

export function Radar({ events, sources, lastUpdate }: RadarProps) {
  return (
    <header className="relative flex flex-col items-center gap-8 px-6 pt-8 pb-4 md:flex-row md:justify-between md:px-10">
      <div className="flex flex-col gap-2 text-center md:text-left">
        <div className="flex items-center justify-center gap-2 md:justify-start">
          <span className="font-mono text-xs tracking-[0.45em] text-accent-soft uppercase">Pulse · 脉搏</span>
          <span className="rounded-full border border-accent-soft/40 px-2 py-0.5 text-[10px] text-accent-soft">LIVE</span>
        </div>
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
          热点<span className="bg-gradient-to-r from-primary-soft to-accent-soft bg-clip-text text-transparent">雷达</span>
        </h1>
        <p className="text-sm text-purple-200/60">多源热点实时聚合 · AI 聚类去重 · 爆点预测</p>
      </div>

      <div className="flex items-center gap-8">
        <RadarDisc />
        <div className="flex flex-col gap-5">
          <Stat label="实时事件" value={events} />
          <Stat label="在线数据源" value={sources} />
          <Stat label="上次更新" value={lastUpdate ? lastUpdate.slice(11, 16) : '—'} />
        </div>
      </div>
    </header>
  );
}
