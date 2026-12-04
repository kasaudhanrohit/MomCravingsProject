import { HttpInterceptorFn } from '@angular/common/http';
import { REQUEST, inject } from '@angular/core';

/**
 * During SSR there is no page origin, so relative API URLs such as `/api/v1/foods` cannot be
 * fetched. Resolve them against the incoming request's URL. No-op in the browser and while
 * prerendering, where REQUEST is null.
 */
export const serverUrlInterceptor: HttpInterceptorFn = (req, next) => {
  const request = inject(REQUEST, { optional: true });
  if (!request || /^[a-z][a-z\d+.-]*:/i.test(req.url)) {
    return next(req);
  }
  return next(req.clone({ url: new URL(req.url, request.url).toString() }));
};
