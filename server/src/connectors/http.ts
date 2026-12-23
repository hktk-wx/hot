export const USER_AGENT = 'PulseRadar/1.0 (+local; AI hotspot radar)';
// 国内站点（微博/百度/B站等）对非浏览器 UA 有风控，统一走浏览器 UA
export const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

/**
 * 网络层错误（连接重置/超时等）重试；每次尝试独立计时。
 * HTTP 状态错误（401/404）不在此重试，由调用方抛错。
 */
async function fetchWithRetry(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number,
  retries: number,
  delayMs: number,
): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { headers, signal: controller.signal });
    } catch (err) {
      lastErr = err;
      if (i < retries) await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

export async function fetchJson<T = unknown>(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 15_000,
): Promise<T> {
  const res = await fetchWithRetry(
    url,
    { 'User-Agent': USER_AGENT, Accept: 'application/json,text/plain,*/*', ...headers },
    timeoutMs,
    2,
    800,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return (await res.json()) as T;
}

export async function fetchText(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 15_000,
): Promise<string> {
  const res = await fetchWithRetry(
    url,
    { 'User-Agent': USER_AGENT, Accept: '*/*', ...headers },
    timeoutMs,
    2,
    800,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return await res.text();
}
