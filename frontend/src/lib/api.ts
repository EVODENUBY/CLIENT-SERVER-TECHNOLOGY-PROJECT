import type { PaginationMeta } from '../types/api';

export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
const baseUrl = apiBaseUrl;

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
  meta?: PaginationMeta;
}

interface ApiFailure {
  success: false;
  message: string;
  code: string;
  details?: unknown;
  requestId?: string;
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(status: number, message: string, code: string, details?: unknown, requestId?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export interface ListResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<ApiSuccess<T>> {
  const isFormData = init?.body instanceof FormData;

  const response = await fetch(`${baseUrl}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers ?? {})
    }
  });

  if (response.status === 204) {
    return { success: true, data: undefined as T };
  }

  const payload = (await response.json().catch(() => null)) as ApiSuccess<T> | ApiFailure | null;

  if (!response.ok || !payload || payload.success === false) {
    const failure = payload as ApiFailure | null;
    throw new ApiRequestError(
      response.status,
      failure?.message ?? 'The service is unavailable. Please try again.',
      failure?.code ?? 'UNKNOWN_ERROR',
      failure?.details,
      failure?.requestId
    );
  }

  return payload;
}

export function toListResult<T>(result: ApiSuccess<T[]>): ListResult<T> {
  return {
    items: result.data,
    meta: result.meta ?? { page: 1, limit: result.data.length, total: result.data.length, totalPages: 1 }
  };
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function buildQueryParams(values: object): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  return params.toString();
}
