import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

/** Fades out the splash screen from index.html once the app has started (or failed to). */
function hideSplash(): void {
  const splash = document.getElementById('mc-splash');
  if (!splash) {
    return;
  }
  splash.classList.add('mc-splash--done');
  setTimeout(() => splash.remove(), 400);
}

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err))
  .finally(hideSplash);
