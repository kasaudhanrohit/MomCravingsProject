import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  appName: 'MomCravings (Dev)',
  apiBaseUrl: 'http://localhost:8080/api/v1',
  useMockApi: true,
  mockLatencyMs: 400,
  storagePrefix: 'mc',
  siteUrl: '',
};
