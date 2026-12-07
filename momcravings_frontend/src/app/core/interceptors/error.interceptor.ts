import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { BACKGROUND_REQUEST } from '../api/http/http-context';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { toApiError } from '../utils';

/**
 * Converts every HttpErrorResponse into an ApiError so callers handle a single shape
 * (the mock backend throws the same shape). Session expiry and server/network
 * failures are handled globally; validation errors (4xx) are left to the screen.
 * Requests marked with BACKGROUND_REQUEST are only converted, never handled globally.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      const apiError = toApiError(error);
      if (error instanceof HttpErrorResponse && !req.context.get(BACKGROUND_REQUEST)) {
        if (error.status === 401 && auth.isLoggedIn()) {
          auth.logout(false);
          toast.warning('Session expired', 'Please sign in again.');
          void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        } else if (error.status === 0 || error.status >= 500) {
          toast.error(apiError.title, apiError.detail);
        }
      }
      return throwError(() => apiError);
    }),
  );
};
