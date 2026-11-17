export interface ApiSuccess<T> {
  success: true;
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
}

export interface ApiFailure {
  success: false;
  message: string;
  code: string;
  details?: unknown;
}

export function ok<T>(data: T, message?: string, meta?: Record<string, unknown>): ApiSuccess<T> {
  return { success: true, data, message, meta };
}

export function created<T>(data: T, message = 'Resource created'): ApiSuccess<T> {
  return { success: true, data, message };
}

export function fail(message: string, code: string, details?: unknown): ApiFailure {
  return { success: false, message, code, details };
}
