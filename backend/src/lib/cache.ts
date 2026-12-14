import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { withDbRetry } from './prisma';

export type CacheStatus = 'HIT' | 'MISS' | 'STALE';

interface CacheEntry<T> {
  data: T;
  etag: string;
  expiresAt: number;
}

export interface CacheFetchResult<T> {
  value: T;
  etag: string;
  status: CacheStatus;
  dbMs: number;
}

const DEFAULT_TTL_MS = Number(process.env.PUBLIC_CACHE_TTL_MS) || 60_000;

function computeWeakEtag(payload: unknown): string {
  const hash = crypto
    .createHash('sha1')
    .update(JSON.stringify(payload))
    .digest('base64url')
    .slice(0, 16);
  return `W/"${hash}"`;
}

class PublicCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly inflight = new Map<string, Promise<CacheFetchResult<unknown>>>();
  private generation = 0;

  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs = DEFAULT_TTL_MS,
    shouldCache: (value: T) => boolean = () => true
  ): Promise<CacheFetchResult<T>> {
    const now = Date.now();
    const existing = this.store.get(key) as CacheEntry<T> | undefined;
    if (existing && now < existing.expiresAt) {
      return {
        value: existing.data,
        etag: existing.etag,
        status: 'HIT',
        dbMs: 0,
      };
    }

    const pending = this.inflight.get(key) as Promise<CacheFetchResult<T>> | undefined;
    if (pending) {
      return pending;
    }

    const startGeneration = this.generation;
    const run = (async (): Promise<CacheFetchResult<T>> => {
      const t0 = performance.now();
      try {
        const data = await withDbRetry(fetcher);
        const dbMs = performance.now() - t0;
        const etag = computeWeakEtag(data);
        if (startGeneration === this.generation && shouldCache(data)) {
          this.store.set(key, {
            data,
            etag,
            expiresAt: Date.now() + ttlMs,
          });
        }
        return {
          value: data,
          etag,
          status: 'MISS',
          dbMs,
        };
      } catch (err) {
        const dbMs = performance.now() - t0;
        const stale = this.store.get(key) as CacheEntry<T> | undefined;
        if (stale) {
          console.warn(`Serving STALE cache for "${key}" after DB error:`, err);
          return {
            value: stale.data,
            etag: stale.etag,
            status: 'STALE',
            dbMs,
          };
        }
        throw err;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, run as Promise<CacheFetchResult<unknown>>);
    return run;
  }

  invalidateAll(): void {
    this.generation += 1;
    this.inflight.clear();
    // Expire entries rather than deleting so STALE fallback still works if DB fails right after
    for (const entry of this.store.values()) {
      entry.expiresAt = 0;
    }
  }

  stats() {
    return {
      entries: this.store.size,
      inflight: this.inflight.size,
      generation: this.generation,
    };
  }
}

export const publicCache = new PublicCache();

export function sendCachedJson<T>(
  req: Request,
  res: Response,
  result: CacheFetchResult<T>,
  requestStartMs: number
): void {
  const totalMs = performance.now() - requestStartMs;
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('ETag', result.etag);
  res.setHeader('X-Cache', result.status);
  res.setHeader(
    'Server-Timing',
    `db;dur=${result.dbMs.toFixed(1)}, total;dur=${totalMs.toFixed(1)}`
  );

  const ifNoneMatch = req.headers['if-none-match'];
  if (
    ifNoneMatch &&
    ifNoneMatch
      .split(',')
      .some((tag) => tag.trim() === result.etag)
  ) {
    res.status(304).end();
    return;
  }

  res.json(result.value);
}
