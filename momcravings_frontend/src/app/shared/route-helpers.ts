import { Route } from '@angular/router';

export interface PlannedRouteOptions extends Partial<Route> {
  /** Where the placeholder's "Go back" button leads. */
  back?: string;
  /** Meta description (used for link previews; placeholder pages are always noindex). */
  description?: string;
}

/** Route for a screen delivered in a later phase; resolves to a friendly placeholder page. */
export function plannedRoute(path: string, heading: string, phase: string, options: PlannedRouteOptions = {}): Route {
  const { back = '/', description = `${heading} – coming soon to MomCravings, homemade food delivered fresh in Noida.`, ...route } = options;
  return {
    path,
    title: heading,
    // Placeholder screens are kept out of search results until the real page ships.
    data: { heading, phase, back, description, noindex: true },
    loadComponent: () => import('./components/coming-soon.component').then((m) => m.ComingSoonComponent),
    ...route,
  };
}
