import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Hybrid rendering. One render mode per route:
 *
 * - Prerender: static pages built to HTML once at build time (fastest; needs environment.siteUrl).
 * - Server:    public pages whose content depends on the catalogue or on today's date
 *              (today's specials, lunch/dinner menus, dish pages). They are rendered per request so
 *              crawlers always see current dishes and prices.
 * - Client:    personal or private screens (cart, auth, account, admin). They rely on the browser
 *              session/localStorage, have no SEO value and are marked `noindex`.
 */
export const serverRoutes: ServerRoute[] = [
  // Static content. Switch these to RenderMode.Prerender (built to HTML at build time) once
  // `siteUrl` is set in environment.ts; otherwise their canonical/OG URLs would point at the build host.
  { path: 'about', renderMode: RenderMode.Server },
  { path: 'contact', renderMode: RenderMode.Server },

  // Catalogue and date-dependent pages: server-rendered on every request.
  { path: '', renderMode: RenderMode.Server },
  { path: 'menu', renderMode: RenderMode.Server },
  { path: 'menu/:slug', renderMode: RenderMode.Server },
  { path: 'lunch', renderMode: RenderMode.Server },
  { path: 'dinner', renderMode: RenderMode.Server },
  { path: 'subscriptions', renderMode: RenderMode.Server },

  // Session-bound / private screens: browser only.
  { path: 'cart', renderMode: RenderMode.Client },
  { path: 'login', renderMode: RenderMode.Client },
  { path: 'register', renderMode: RenderMode.Client },
  { path: 'forgot-password', renderMode: RenderMode.Client },
  { path: 'checkout', renderMode: RenderMode.Client },
  { path: 'profile', renderMode: RenderMode.Client },
  { path: 'my-orders', renderMode: RenderMode.Client },
  { path: 'my-orders/:id', renderMode: RenderMode.Client },
  { path: 'my-subscriptions', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },

  // Unknown URLs: server-rendered so crawlers receive a real 404 status (see NotFoundComponent).
  { path: '**', renderMode: RenderMode.Server },
];
