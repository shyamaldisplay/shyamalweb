import { useQuery } from '@tanstack/react-query';
import { apiGet, extractApiError } from '../lib/api';
import { readPersistedQuery, writePersistedQuery } from '../lib/queryPersist';
import { queryKeys } from '../lib/queryKeys';
import type { Banner, Category, PublicSettings } from '../types';

export const PUBLIC_STALE_TIME_MS = 30_000;
export const PUBLIC_GC_TIME_MS = 10 * 60 * 1000;

export function publicRetry(failureCount: number, error: unknown): boolean {
  const parsed = extractApiError(error);
  if (parsed.status === 404 || parsed.status === 400) {
    return false;
  }
  return failureCount < 3;
}

export function publicRetryDelay(attemptIndex: number): number {
  return Math.min(1000 * 2 ** attemptIndex, 8000);
}

export function usePublicSettings() {
  const initial = readPersistedQuery<PublicSettings | null>('settings');
  return useQuery({
    queryKey: queryKeys.public.settings,
    queryFn: async () => {
      const data = await apiGet<PublicSettings | null>('/public/settings');
      writePersistedQuery('settings', data);
      return data;
    },
    initialData: initial?.data,
    initialDataUpdatedAt: initial?.updatedAt,
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });
}

export function usePublicBanners() {
  const initial = readPersistedQuery<Banner[]>('banners');
  return useQuery({
    queryKey: queryKeys.public.banners,
    queryFn: async () => {
      const data = await apiGet<Banner[]>('/public/banners');
      writePersistedQuery('banners', data);
      return data;
    },
    initialData: initial?.data,
    initialDataUpdatedAt: initial?.updatedAt,
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });
}

export function usePublicCategories() {
  const initial = readPersistedQuery<Category[]>('categories');
  return useQuery({
    queryKey: queryKeys.public.categories,
    queryFn: async () => {
      const data = await apiGet<Category[]>('/public/categories');
      writePersistedQuery('categories', data);
      return data;
    },
    initialData: initial?.data,
    initialDataUpdatedAt: initial?.updatedAt,
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });
}
