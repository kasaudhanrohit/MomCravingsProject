import { AppEnvironment } from './environment.model';

/**
 * Production configuration: the Angular app on Vercel calls the Spring Boot API on Render.
 * The API must list this site's origin in its CORS_ALLOWED_ORIGINS variable.
 */
export const environment: AppEnvironment = {
  production: true,
  appName: 'MomCravings',
  // Absolute URL: the API runs on a different host from the website. Update it if the Render
  // service gets a different name or a custom domain.
  apiBaseUrl: 'https://momcravingsbanckend.onrender.com/api/v1',
  useMockApi: false,
  mockLatencyMs: 250,
  storagePrefix: 'mc',
  siteUrl: 'https://mom-cravings-project.vercel.app/',
};
