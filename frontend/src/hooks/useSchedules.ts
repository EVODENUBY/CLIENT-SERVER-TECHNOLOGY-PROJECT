import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest, buildQueryParams, toListResult, type ListResult } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import type { Schedule, ScheduleInput, ScheduleStatus, Weekday } from '../types/api';

export interface ScheduleQuery {
  q?: string;
  page?: number;
  limit?: number;
  zoneId?: string;
  truckId?: string;
  status?: ScheduleStatus;
  weekday?: Weekday;
}

export function usePublishedSchedules(query: ScheduleQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.schedules, 'public', query],
    queryFn: async (): Promise<ListResult<Schedule>> =>
      toListResult(await apiRequest<Schedule[]>(`/schedules?${buildQueryParams(query)}`)),
    placeholderData: (previous) => previous
  });
}

export function useAdminSchedules(query: ScheduleQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.schedules, 'admin', query],
    queryFn: async (): Promise<ListResult<Schedule>> =>
      toListResult(await apiRequest<Schedule[]>(`/schedules/admin/all?${buildQueryParams(query)}`)),
    placeholderData: (previous) => previous
  });
}

export function useScheduleAdmin() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.schedules });
    void queryClient.invalidateQueries({ queryKey: queryKeys.pickups });
    void queryClient.invalidateQueries({ queryKey: queryKeys.analytics });
    void queryClient.invalidateQueries({ queryKey: queryKeys.nextPickup });
  };

  const create = useMutation({
    mutationFn: (input: ScheduleInput) => apiRequest<Schedule>('/schedules', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: invalidate
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ScheduleInput> }) =>
      apiRequest<Schedule>(`/schedules/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: invalidate
  });

  const publish = useMutation({
    mutationFn: (id: string) => apiRequest<Schedule>(`/schedules/${id}/publish`, { method: 'POST' }),
    onSuccess: invalidate
  });

  const cancel = useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/schedules/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate
  });

  return { create, update, publish, cancel };
}
