import { HttpErrorResponse } from '@angular/common/http';
import { ApiFailure, FieldError } from '../models/api.model';

const FALLBACK = 'Something went wrong. Please try again.';
const OFFLINE = 'We could not reach the server. Please check your connection and try again.';

/**
 * Reduces any failed request to a message that is safe to display. Only
 * text the API deliberately wrote for people is shown; raw server output
 * never is.
 */
export function toApiFailure(error: unknown): ApiFailure {
  if (!(error instanceof HttpErrorResponse)) {
    return { status: 0, code: 'UNKNOWN', message: FALLBACK, fields: [] };
  }
  if (error.status === 0) {
    return { status: 0, code: 'NETWORK', message: OFFLINE, fields: [] };
  }

  const body: unknown = error.error;
  const record = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const isEnvelope = record['success'] === false && typeof record['message'] === 'string';

  const fields = Array.isArray(record['details'])
    ? (record['details'] as unknown[]).filter(
        (item): item is FieldError =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as FieldError).field === 'string' &&
          typeof (item as FieldError).message === 'string'
      )
    : [];

  return {
    status: error.status,
    code: typeof record['error'] === 'string' ? (record['error'] as string) : 'UNKNOWN',
    message: isEnvelope && error.status < 500 ? (record['message'] as string) : FALLBACK,
    fields
  };
}
