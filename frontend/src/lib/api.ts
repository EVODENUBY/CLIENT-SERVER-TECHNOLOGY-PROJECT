const baseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export interface ApiResult<T> {
  success: boolean;
  message?: string;
  data?: T;
  code?: string;
}

export async function apiGet<T>(path: string): Promise<ApiResult<T>> {
  const response = await fetch(`${baseUrl}${path}`, { credentials: 'include' });
  return (await response.json()) as ApiResult<T>;
}
