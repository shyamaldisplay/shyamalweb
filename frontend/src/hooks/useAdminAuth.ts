import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import type { AdminUser } from '../types';

export function useAdminAuth(enabled = true) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.admin.me,
    queryFn: () => apiGet<AdminUser>('/admin/auth/me'),
    enabled,
    retry: false,
    staleTime: 60_000,
  });

  const logout = async () => {
    try {
      await apiPost('/admin/auth/logout');
    } finally {
      queryClient.removeQueries({ queryKey: queryKeys.admin.all });
    }
  };

  return {
    admin: query.data ?? null,
    isLoading: query.isLoading,
    isAuthenticated: Boolean(query.data),
    refetch: query.refetch,
    logout,
  };
}
