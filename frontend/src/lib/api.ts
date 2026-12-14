import axios from 'axios';
import type { ApiEnvelope, ApiErrorBody, PaginationMeta } from '../types';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

let onUnauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  onUnauthorizedHandler = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      const isAdminCall = requestUrl.startsWith('/admin');
      const isAuthCheckOrLogin =
        requestUrl === '/admin/auth/me' || requestUrl === '/admin/auth/login';

      if (isAdminCall && !isAuthCheckOrLogin) {
        onUnauthorizedHandler?.();
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
          window.location.assign('/admin/login');
        }
      }
    }
    return Promise.reject(error);
  }
);

export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await api.get<ApiEnvelope<T>>(url, { params });
  return res.data.data;
}

export async function apiGetEnvelope<T>(
  url: string,
  params?: Record<string, unknown>
): Promise<{ data: T; meta?: PaginationMeta }> {
  const res = await api.get<ApiEnvelope<T>>(url, { params });
  return { data: res.data.data, meta: res.data.meta };
}

export async function apiPost<T, B = unknown>(url: string, body?: B): Promise<T> {
  const res = await api.post<ApiEnvelope<T>>(url, body);
  return res.data.data;
}

export async function apiPostEnvelope<T, B = unknown>(
  url: string,
  body?: B
): Promise<ApiEnvelope<T>> {
  const res = await api.post<ApiEnvelope<T>>(url, body);
  return res.data;
}

export async function apiPatch<T, B = unknown>(url: string, body?: B): Promise<T> {
  const res = await api.patch<ApiEnvelope<T>>(url, body);
  return res.data.data;
}

export async function apiPut<T, B = unknown>(url: string, body?: B): Promise<T> {
  const res = await api.put<ApiEnvelope<T>>(url, body);
  return res.data.data;
}

export async function apiDelete<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.delete<ApiEnvelope<T>>(url, body ? { data: body } : undefined);
  return res.data.data;
}

export interface ParsedApiError {
  status?: number;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export function extractApiError(error: unknown, fallback = 'Something went wrong'): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const payload = error.response?.data as Partial<ApiErrorBody> | undefined;
    const message = payload?.error?.message || error.message || fallback;
    const rawDetails = payload?.error?.details;
    let fieldErrors: Record<string, string[]> | undefined;
    if (rawDetails && typeof rawDetails === 'object' && !Array.isArray(rawDetails)) {
      const candidate: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(rawDetails as Record<string, unknown>)) {
        if (Array.isArray(v)) {
          candidate[k] = v.map(String);
        }
      }
      if (Object.keys(candidate).length > 0) {
        fieldErrors = candidate;
      }
    }
    return { status, message, fieldErrors };
  }
  if (error instanceof Error) {
    return { message: error.message };
  }
  return { message: fallback };
}
