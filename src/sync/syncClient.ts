import { SYNC_BASE_URL, SYNC_TIMEOUT_MS } from '../constants';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export class SyncHttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly url: string,
    message: string
  ) {
    super(message);
    this.name = 'SyncHttpError';
  }
}

// Returns parsed JSON on 2xx, null on 404. Throws SyncHttpError on other
// non-2xx, or a generic Error on network failure / timeout.
export async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown
): Promise<T | null> {
  const url = `${SYNC_BASE_URL}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    if (response.status === 404) return null;

    if (!response.ok) {
      const text = await safeReadText(response);
      throw new SyncHttpError(
        response.status,
        url,
        `${method} ${path} failed (${response.status}): ${text}`
      );
    }

    if (response.status === 204) return null;

    const text = await response.text();
    if (text.length === 0) return null;
    return JSON.parse(text) as T;
  } catch (err) {
    if (err instanceof SyncHttpError) throw err;
    if (isAbortError(err)) {
      throw new Error(`${method} ${path} timed out after ${SYNC_TIMEOUT_MS}ms`);
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`${method} ${path} network error: ${message}`);
  } finally {
    clearTimeout(timer);
  }
}

async function safeReadText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return '';
  }
}

function isAbortError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name: unknown }).name === 'AbortError'
  );
}
