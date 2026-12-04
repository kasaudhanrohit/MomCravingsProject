import { Route } from '@angular/router';

export interface PlannedRouteOptions extends Partial<Route> {
  /** Where the placeholder's "Go back" button leads. */
  back?: string;
}

/** Route for a screen delivered in a later phase; resolves to a friendly placeholder page. */
export function plannedRoute(path: string, heading: string, phase: string, options: PlannedRouteOptions = {}): Route {
  const { back = '/', ...route } = options;
  return {
    path,
    title: heading,
    // Placeholder screens are kept out of search results until the real page ships.
    data: { heading, phase, back, noindex: true },
    loadComponent: () => import('./components/coming-soon.component').then((m) => m.ComingSoonComponent),
    ...route,
  };
}
