import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest, toListResult, type ListResult } from '../lib/api';
import type { Truck, TruckInput, TruckStatus } from '../types/api';

export interface TruckQuery {
  q?: string;
  page?: number;
  limit?: number;
  status?: TruckStatus;
}

function buildParams(query: TruckQuery): string {
  const params = new URLSearchParams();

  if (query.q) params.set('q', query.q);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.status) params.set('status', query.status);

  return params.toString();
}

export function useTrucks(query: TruckQuery = {}) {
  return useQuery({
    queryKey: ['trucks', query],
    queryFn: async (): Promise<ListResult<Truck>> =>
      toListResult(await apiRequest<Truck[]>(`/trucks?${buildParams(query)}`)),
    placeholderData: (previous) => previous
  });
}

export function useTruckAdmin() {
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['trucks'] });

  const create = useMutation({
    mutationFn: (input: TruckInput) => apiRequest<Truck>('/trucks', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: invalidate
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: TruckInput }) =>
      apiRequest<Truck>(`/trucks/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: invalidate
  });

  const deactivate = useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/trucks/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate
  });

  return { create, update, deactivate };
}
