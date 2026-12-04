import { AppEnvironment } from './environment.model';

/** Production configuration. Switch `useMockApi` to false once the Spring Boot API is live. */
export const environment: AppEnvironment = {
  production: true,
  appName: 'MomCravings',
  apiBaseUrl: '/api/v1',
  useMockApi: true,
  mockLatencyMs: 250,
  storagePrefix: 'mc',
  siteUrl: 'https://mom-cravings-project.vercel.app/',
};
