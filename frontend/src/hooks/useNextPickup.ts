import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../lib/api';
import { deadlineRefetchInterval } from '../lib/deadlineRefresh';
import { queryKeys } from '../lib/queryKeys';
import type { NextPickup } from '../types/api';

export function useNextPickup(zoneId?: string) {
  return useQuery({
    queryKey: [...queryKeys.nextPickup, zoneId],
    queryFn: async (): Promise<NextPickup | null> => {
      if (!zoneId) return null;
      try {
        return (await apiRequest<NextPickup>(`/zones/${zoneId}/next-pickup`)).data;
      } catch {
        return null;
      }
    },
    enabled: Boolean(zoneId),
    retry: false,
    refetchInterval: (query) => deadlineRefetchInterval([query.state.data?.expectedDeadline])
  });
}
