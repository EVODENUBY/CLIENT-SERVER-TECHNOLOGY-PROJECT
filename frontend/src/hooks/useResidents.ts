import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest, buildQueryParams, toListResult, type ListResult } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import type { District, Resident, VerificationStatus } from '../types/api';

export interface OwnResidentInput {
  zoneId?: string | null;
  fullName?: string;
  email?: string;
  district?: District;
  sector?: string;
  cell?: string;
  street?: string;
  landmark?: string | null;
}

export interface ResidentQuery {
  q?: string;
  page?: number;
  limit?: number;
  status?: VerificationStatus;
  accountStatus?: 'ACTIVE' | 'SUSPENDED';
  zoneId?: string;
}

export function useAdminResidents(query: ResidentQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.residents, 'admin', query],
    queryFn: async (): Promise<ListResult<Resident>> =>
      toListResult(await apiRequest<Resident[]>(`/admin/residents?${buildQueryParams(query)}`)),
    placeholderData: (previous) => previous
  });
}

export function useOwnResident() {
  return useQuery({
    queryKey: [...queryKeys.residents, 'me'],
    queryFn: async (): Promise<Resident | null> => {
      try {
        return (await apiRequest<Resident>('/residents/me')).data;
      } catch {
        return null;
      }
    },
    retry: false
  });
}

export function useResidentAdmin() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.residents });
    void queryClient.invalidateQueries({ queryKey: queryKeys.audit });
  };

  const verify = useMutation({
    mutationFn: ({
      id,
      status,
      zoneId,
      note
    }: {
      id: string;
      status: 'VERIFIED' | 'REJECTED';
      zoneId?: string;
      note?: string | null;
    }) =>
      apiRequest<Resident>(`/admin/residents/${id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...(zoneId ? { zoneId } : {}), ...(note !== undefined ? { note } : {}) })
      }),
    onSuccess: invalidate
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, accountStatus }: { id: string; accountStatus: 'ACTIVE' | 'SUSPENDED' }) =>
      apiRequest<Resident>(`/admin/residents/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ accountStatus })
      }),
    onSuccess: invalidate
  });

  return { verify, updateStatus };
}

export function useOwnResidentMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: queryKeys.residents });

  const update = useMutation({
    mutationFn: (input: OwnResidentInput) =>
      apiRequest<Resident>('/residents/me', { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: invalidate
  });

  return { update };
}
