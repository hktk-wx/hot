export interface RawHotItem {
  title: string;
  source: string;
  sourceUrl?: string;
  rank?: number;
  heat?: number;
  raw?: unknown;
}

export interface Connector {
  id: string;
  name: string;
  enabled: boolean;
  intervalMs: number;
  fetch(): Promise<RawHotItem[]>;
}

export interface ConnectorStatus {
  id: string;
  name: string;
  enabled: boolean;
  lastRunAt: Date | null;
  lastSuccess: boolean;
  lastError: string | null;
  itemCount: number;
}
