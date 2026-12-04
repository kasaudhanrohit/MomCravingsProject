export interface AppEnvironment {
  production: boolean;
  appName: string;
  /** Base URL of the future Spring Boot REST API. */
  apiBaseUrl: string;
  /** When true, mock (localStorage-backed) services are provided instead of HTTP services. */
  useMockApi: boolean;
  /** Artificial delay applied to mock responses so loading states are visible. */
  mockLatencyMs: number;
  /** Prefix for every localStorage key written by the app. */
  storagePrefix: string;
  /**
   * Public origin + base path of the site, e.g. `https://momcravings.in/` (used for canonical,
   * Open Graph and sitemap URLs). Leave empty to use the request URL; set it for production so
   * build-time prerendered pages get the right absolute URLs.
   */
  siteUrl: string;
}
