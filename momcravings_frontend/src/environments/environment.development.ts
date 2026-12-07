import { AppEnvironment } from './environment.model';

/**
 * `ng serve` talks to the Spring Boot API running locally (MomCravingsBanckend, port 8080).
 * Set useMockApi to true to work on the UI without the backend (localStorage demo data).
 */
export const environment: AppEnvironment = {
  production: false,
  appName: 'MomCravings (Dev)',
  apiBaseUrl: 'https://momcravingsbanckend.onrender.com/api/v1',
  useMockApi: true,
  mockLatencyMs: 400,
  storagePrefix: 'mc',
  siteUrl: '',
};
