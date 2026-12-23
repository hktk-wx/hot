export interface HotItem {
  id: string;
  eventId: string | null;
  title: string;
  source: string;
  sourceUrl: string | null;
  rank: number | null;
  heat: number | null;
  rawPayload: string | null;
  fetchedAt: string;
  createdAt: string;
}

export interface TrendPoint {
  id: string;
  eventId: string;
  score: number;
  capturedAt: string;
}

export type Sentiment = 'positive' | 'negative' | 'neutral';

export interface HotEvent {
  id: string;
  title: string;
  summary: string | null;
  insight: string | null;
  sentiment: string | null;
  category: string | null;
  prediction: string | null;
  hotScore: number;
  status: string;
  firstSeenAt: string;
  updatedAt: string;
  items: HotItem[];
  trend?: TrendPoint[];
}

export interface SourceStatus {
  id: string;
  name: string;
  enabled: boolean;
  lastRunAt: string | null;
  lastSuccess: boolean;
  lastError: string | null;
  itemCount: number;
}

export interface CollectionPayload {
  collectedAt: string;
  totalItems: number;
  totalEvents: number;
  newEvents: number;
  updatedEvents: number;
  sourceStatus: SourceStatus[];
}
