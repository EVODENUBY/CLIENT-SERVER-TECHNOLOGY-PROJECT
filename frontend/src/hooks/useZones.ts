import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest, toListResult, type ListResult } from '../lib/api';
import type { Zone, ZoneInput } from '../types/api';

export interface ZoneQuery {
  q?: string;
  page?: number;
  limit?: number;
  isActive?: 'true' | 'false';
}

function buildParams(query: ZoneQuery): string {
  const params = new URLSearchParams();

  if (query.q) params.set('q', query.q);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.isActive) params.set('isActive', query.isActive);

  return params.toString();
}

export function usePublicZones(query: ZoneQuery = {}) {
  return useQuery({
    queryKey: ['zones', 'public', query],
    queryFn: async (): Promise<ListResult<Zone>> =>
      toListResult(await apiRequest<Zone[]>(`/zones?${buildParams(query)}`)),
    placeholderData: (previous) => previous
  });
}

export function useAdminZones(query: ZoneQuery = {}) {
  return useQuery({
    queryKey: ['zones', 'admin', query],
    queryFn: async (): Promise<ListResult<Zone>> =>
      toListResult(await apiRequest<Zone[]>(`/zones/admin/all?${buildParams(query)}`)),
    placeholderData: (previous) => previous
  });
}

function useZoneMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['zones'] });

  const create = useMutation({
    mutationFn: (input: ZoneInput) => apiRequest<Zone>('/zones', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: invalidate
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: ZoneInput }) =>
      apiRequest<Zone>(`/zones/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: invalidate
  });

  const deactivate = useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/zones/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate
  });

  return { create, update, deactivate };
}

export function useZoneAdmin() {
  return useZoneMutations();
}
