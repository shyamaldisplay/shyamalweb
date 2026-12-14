import type { PublicSettings } from '../types';

const STORAGE_PREFIX = 'shyamalsign_public_v1:';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

interface PersistedEntry<T> {
  data: T;
  updatedAt: number;
}

export function readPersistedQuery<T>(key: string): PersistedEntry<T> | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as PersistedEntry<T>;
    if (!parsed || typeof parsed.updatedAt !== 'number') return undefined;
    if (Date.now() - parsed.updatedAt > MAX_AGE_MS) {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
      return undefined;
    }
    return parsed;
  } catch {
    return undefined;
  }
}

export function writePersistedQuery<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PersistedEntry<T> = {
      data,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function readLastKnownSettings(): PublicSettings | null {
  return readPersistedQuery<PublicSettings | null>('settings')?.data ?? null;
}
