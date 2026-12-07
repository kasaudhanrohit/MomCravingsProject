import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * Marks a request the user did not start (e.g. re-checking the session at startup). The error
 * interceptor still turns its failures into an ApiError, but shows no toast and does not redirect:
 * the caller decides what a failure means.
 */
export const BACKGROUND_REQUEST = new HttpContextToken<boolean>(() => false);

export const backgroundRequest = (): HttpContext => new HttpContext().set(BACKGROUND_REQUEST, true);
