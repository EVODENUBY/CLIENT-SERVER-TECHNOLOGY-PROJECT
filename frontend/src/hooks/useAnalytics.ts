import { useQuery } from '@tanstack/react-query';
import { apiRequest, buildQueryParams } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import type { AnalyticsSummaryData, MissedPickupsData } from '../types/api';

export interface AnalyticsQuery {
  period?: '7d' | '30d' | '90d';
  from?: string;
  to?: string;
  zoneId?: string;
}

export function useAnalyticsSummary(query: AnalyticsQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.analytics, 'summary', query],
    queryFn: async (): Promise<AnalyticsSummaryData> =>
      (await apiRequest<AnalyticsSummaryData>(`/analytics/summary?${buildQueryParams(query)}`)).data,
    placeholderData: (previous) => previous
  });
}

export function useMissedPickups(query: AnalyticsQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.analytics, 'missed', query],
    queryFn: async (): Promise<MissedPickupsData> =>
      (await apiRequest<MissedPickupsData>(`/analytics/missed-pickups?${buildQueryParams(query)}`)).data,
    placeholderData: (previous) => previous
  });
}
