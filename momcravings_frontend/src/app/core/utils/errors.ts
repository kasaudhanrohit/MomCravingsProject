import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models';

export function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null && 'status' in value && 'detail' in value;
}

/** Normalise anything thrown by a service into an ApiError the UI can display. */
export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error;
  }
  if (error instanceof HttpErrorResponse) {
    const body = error.error as Partial<ApiError> | null;
    return {
      status: error.status,
      title: body?.title ?? (error.status === 0 ? 'Network error' : 'Request failed'),
      detail:
        body?.detail ??
        (error.status === 0 ? 'Unable to reach the server. Please check your connection.' : error.message),
      errors: body?.errors,
      attemptsLeft: body?.attemptsLeft,
      retryAfterSeconds: body?.retryAfterSeconds,
    };
  }
  return { status: 500, title: 'Unexpected error', detail: error instanceof Error ? error.message : 'Something went wrong.' };
}
