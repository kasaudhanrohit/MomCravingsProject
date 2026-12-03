import { HttpParams } from '@angular/common/http';

/** Build HttpParams from an object, skipping null/undefined/empty values. */
export function toHttpParams(source: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined && value !== null && value !== '') {
      params = Array.isArray(value) ? value.reduce((p: HttpParams, v) => p.append(key, String(v)), params) : params.set(key, String(value));
    }
  }
  return params;
}
