import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest, buildQueryParams, toListResult, type ListResult } from '../lib/api';
import { deadlineRefetchInterval } from '../lib/deadlineRefresh';
import { queryKeys } from '../lib/queryKeys';
import type { Pickup, PickupStatus } from '../types/api';

export interface PickupQuery {
  q?: string;
  page?: number;
  limit?: number;
  status?: PickupStatus;
  zoneId?: string;
  truckId?: string;
  scheduleId?: string;
  from?: string;
  to?: string;
}

export function usePickups(query: PickupQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.pickups, 'admin', query],
    queryFn: async (): Promise<ListResult<Pickup>> =>
      toListResult(await apiRequest<Pickup[]>(`/pickups?${buildQueryParams(query)}`)),
    placeholderData: (previous) => previous,
    refetchInterval: (current) =>
      deadlineRefetchInterval(
        (current.state.data?.items ?? [])
          .filter((pickup) => pickup.status === 'PENDING')
          .map((pickup) => pickup.expectedDeadline)
      )
  });
}

export interface MyPickupQuery {
  page?: number;
  limit?: number;
  status?: PickupStatus;
  from?: string;
  to?: string;
}

export function useMyPickups(query: MyPickupQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.pickups, 'me', query],
    queryFn: async (): Promise<ListResult<Pickup>> =>
      toListResult(await apiRequest<Pickup[]>(`/residents/me/pickups?${buildQueryParams(query)}`)),
    placeholderData: (previous) => previous,
    refetchInterval: (current) =>
      deadlineRefetchInterval(
        (current.state.data?.items ?? [])
          .filter((pickup) => pickup.status === 'PENDING')
          .map((pickup) => pickup.expectedDeadline)
      )
  });
}

export interface CreatePickupInput {
  scheduleId: string;
  scheduledDate: string;
}

export function usePickupAdmin() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.pickups });
    void queryClient.invalidateQueries({ queryKey: queryKeys.analytics });
    void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    void queryClient.invalidateQueries({ queryKey: queryKeys.nextPickup });
  };

  const createPickup = useMutation({
    mutationFn: (input: CreatePickupInput) =>
      apiRequest<Pickup>('/pickups', {
        method: 'POST',
        body: JSON.stringify(input)
      }),
    onSuccess: invalidate
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: PickupStatus; reason?: string | null }) =>
      apiRequest<Pickup>(`/pickups/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...(reason !== undefined ? { reason } : {}) })
      }),
    onSuccess: invalidate
  });

  const generate = useMutation({
    mutationFn: (days?: number) =>
      apiRequest<{ generated: number }>('/pickups/generate', {
        method: 'POST',
        body: JSON.stringify(days ? { days } : {})
      }),
    onSuccess: invalidate
  });

  return { createPickup, updateStatus, generate };
}
