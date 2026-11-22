import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../lib/api';
import { deadlineRefetchInterval } from '../lib/deadlineRefresh';
import { queryKeys } from '../lib/queryKeys';
import type { PublicOverviewData } from '../types/api';

export function usePublicOverview() {
  return useQuery({
    queryKey: queryKeys.public,
    queryFn: async () => (await apiRequest<PublicOverviewData>('/public/overview')).data,
    staleTime: 30_000,
    refetchInterval: (query) =>
      deadlineRefetchInterval([
        query.state.data?.nextPickup?.expectedDeadline,
        ...(query.state.data?.zones ?? []).map((zone) => zone.nextPickup?.expectedDeadline)
      ])
  });
}
