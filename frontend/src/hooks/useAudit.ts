import { useQuery } from '@tanstack/react-query';
import { apiRequest, buildQueryParams, toListResult, type ListResult } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import type { AuditLog } from '../types/api';

export interface AuditQuery {
  q?: string;
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  entityId?: string;
  actorUserId?: string;
  from?: string;
  to?: string;
}

export function useAuditLog(query: AuditQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.audit, 'list', query],
    queryFn: async (): Promise<ListResult<AuditLog>> =>
      toListResult(await apiRequest<AuditLog[]>(`/audit?${buildQueryParams(query)}`)),
    placeholderData: (previous) => previous
  });
}
