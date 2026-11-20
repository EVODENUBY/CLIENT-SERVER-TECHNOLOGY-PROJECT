import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { apiBaseUrl, apiRequest, buildQueryParams, toListResult, type ListResult } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import type { AdminNotification, AppNotification, NotificationCategory, Role } from '../types/api';

export interface NotificationQuery {
  page?: number;
  limit?: number;
  unreadOnly?: 'true' | 'false';
}

export interface AdminNotificationQuery extends NotificationQuery {
  q?: string;
  category?: NotificationCategory;
}

export interface SendNotificationInput {
  title: string;
  message: string;
  category: NotificationCategory;
  userId?: string;
  role?: Role;
  entityType?: string | null;
  entityId?: string | null;
}

export function useNotifications(query: NotificationQuery = {}, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.notifications, 'list', query],
    queryFn: async (): Promise<ListResult<AppNotification>> =>
      toListResult(await apiRequest<AppNotification[]>(`/notifications?${buildQueryParams(query)}`)),
    enabled,
    placeholderData: (previous) => previous
  });
}

export function useAdminNotifications(query: AdminNotificationQuery = {}, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.notifications, 'admin-list', query],
    queryFn: async (): Promise<ListResult<AdminNotification>> =>
      toListResult(await apiRequest<AdminNotification[]>(`/admin/notifications?${buildQueryParams(query)}`)),
    enabled,
    placeholderData: (previous) => previous
  });
}

export function useRealtimeNotifications(enabled = true) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || typeof EventSource === 'undefined') {
      return;
    }

    const source = new EventSource(`${apiBaseUrl}/notifications/stream`, { withCredentials: true });
    const onNotification = (event: Event) => {
      const payload = JSON.parse((event as MessageEvent<string>).data) as AppNotification;
      queryClient.setQueryData([...queryKeys.notifications, 'latest'], payload);
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents });
    };

    source.addEventListener('notification', onNotification);

    return () => {
      source.removeEventListener('notification', onNotification);
      source.close();
    };
  }, [enabled, queryClient]);
}

export function useNotificationMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });

  const markRead = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) =>
      apiRequest<AppNotification>(`/notifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ read })
      }),
    onSuccess: invalidate
  });

  const markAllRead = useMutation({
    mutationFn: () => apiRequest<{ updated: number }>('/notifications/read-all', { method: 'PATCH' }),
    onSuccess: invalidate
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/notifications/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate
  });

  const create = useMutation({
    mutationFn: (input: SendNotificationInput) =>
      apiRequest<AppNotification[]>('/notifications', {
        method: 'POST',
        body: JSON.stringify(input)
      }),
    onSuccess: invalidate
  });

  return { markRead, markAllRead, remove, create };
}

export function useAdminNotificationMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });

  const setRead = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) =>
      apiRequest<AppNotification>(`/admin/notifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ read })
      }),
    onSuccess: invalidate
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/admin/notifications/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate
  });

  return { setRead, remove };
}
