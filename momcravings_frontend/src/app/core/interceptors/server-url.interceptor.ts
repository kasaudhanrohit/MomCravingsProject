import { HttpInterceptorFn } from '@angular/common/http';
import { REQUEST, inject } from '@angular/core';
import { throwError, timeout } from 'rxjs';
import { ApiError } from '../models';

/**
 * Longest time an API call may take while a page is rendered on the server. A sleeping Render
 * instance can take close to a minute to start; rather than holding the visitor (and the Vercel
 * function) that long, the page is rendered without that data and the browser loads it after
 * hydration.
 */
const SSR_API_TIMEOUT_MS = 8000;

/**
 * Server-side only (REQUEST is null in the browser and while prerendering):
 * - resolves relative API URLs such as `/api/v1/foods` against the incoming request's URL, since
 *   there is no page origin during SSR;
 * - gives up on any API call after SSR_API_TIMEOUT_MS, failing with an ApiError like other errors.
 */
export const serverUrlInterceptor: HttpInterceptorFn = (req, next) => {
  const request = inject(REQUEST, { optional: true });
  if (!request) {
    return next(req);
  }
  const absolute = /^[a-z][a-z\d+.-]*:/i.test(req.url) ? req : req.clone({ url: new URL(req.url, request.url).toString() });
  return next(absolute).pipe(
    timeout({
      first: SSR_API_TIMEOUT_MS,
      with: () =>
        throwError((): ApiError => ({ status: 504, title: 'Timeout', detail: 'The server took too long to respond. Please try again.' })),
    }),
  );
};
