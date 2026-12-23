import type { Connector } from './types';
import { createHotlistConnectors } from './hotlists';
import { createWebSearchConnectors } from './web-search';
import { createRssConnectors } from './rss';
import { createTwitterConnectors } from './twitter';

export function createConnectors(): Connector[] {
  return [
    ...createHotlistConnectors(),
    ...createWebSearchConnectors(),
    ...createRssConnectors(),
    ...createTwitterConnectors(),
  ];
}
