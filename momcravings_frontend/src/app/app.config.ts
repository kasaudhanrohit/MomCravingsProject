import { isPlatformBrowser, registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localeEnIn from '@angular/common/locales/en-IN';
import {
  ApplicationConfig,
  ApplicationRef,
  LOCALE_ID,
  PLATFORM_ID,
  REQUEST,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { TitleStrategy, provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { enableMockLatency } from './core/api/mock/mock-backend';
import { provideDataAccess } from './core/api/provide-data-access';
import { MockDbService } from './core/api/mock/mock-db.service';
import { authTokenInterceptor } from './core/interceptors/auth-token.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { serverUrlInterceptor } from './core/interceptors/server-url.interceptor';
import { PageTitleStrategy } from './core/services/page-title.strategy';
import { AuthService } from './core/services/auth.service';
import { SettingsService } from './core/services/settings.service';
import { environment } from '../environments/environment';

registerLocaleData(localeEnIn);

/** Longest the browser waits for the business settings at startup. */
const BROWSER_SETTINGS_WAIT_MS = 60_000;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    // Server-rendered HTML is reused instead of re-created; clicks made before the app
    // boots are replayed; HttpClient GET responses made on the server are reused (transfer cache).
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch(), withInterceptors([serverUrlInterceptor, authTokenInterceptor, errorInterceptor])),
    provideDataAccess(),
    { provide: TitleStrategy, useClass: PageTitleStrategy },
    { provide: LOCALE_ID, useValue: 'en-IN' },
    provideAppInitializer(() => {
      if (environment.useMockApi) {
        inject(MockDbService).ensureSeedVersion();
        // The mock API answers instantly until the page is hydrated, so SSR output is
        // reused without a spinner flash; afterwards the demo latency applies again.
        if (isPlatformBrowser(inject(PLATFORM_ID))) {
          void inject(ApplicationRef).whenStable().then(enableMockLatency);
        }
      }
      if (isPlatformBrowser(inject(PLATFORM_ID))) {
        // Not awaited: a sleeping API must not hold up the first render.
        inject(AuthService).revalidate();
      } else if (!inject(REQUEST, { optional: true })) {
        // Build time (route extraction / prerender): no incoming request, so the SSR API timeout
        // in serverUrlInterceptor does not apply and a sleeping API would stall the build.
        // Seed settings are used; real values load per request or in the browser.
        return;
      }
      // In the browser the splash screen (index.html) stays up until this resolves. A sleeping Render
      // instance can take close to a minute to answer; after BROWSER_SETTINGS_WAIT_MS the seed
      // settings are used. On the server, serverUrlInterceptor's shorter timeout applies.
      const browser = isPlatformBrowser(inject(PLATFORM_ID));
      return firstValueFrom(inject(SettingsService).load(browser ? BROWSER_SETTINGS_WAIT_MS : undefined));
    }),
  ],
};
