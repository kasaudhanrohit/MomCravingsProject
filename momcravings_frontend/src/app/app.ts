import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog.component';
import { ToastContainerComponent } from './shared/components/toast-container.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastContainerComponent, ConfirmDialogComponent],
  template: `
    @if (navigating()) {
      <div class="route-progress" role="progressbar" aria-label="Loading page"></div>
    }
    <router-outlet />
    <app-toast-container />
    <app-confirm-dialog />
  `,
  styles: `
    .route-progress { position: fixed; top: 0; left: 0; right: 0; height: 3px; z-index: 2000; background: var(--mc-primary); transform-origin: left; animation: grow 1.2s ease-out forwards; }
    @keyframes grow { from { transform: scaleX(0.05); } to { transform: scaleX(0.9); } }
  `,
})
export class App {
  /** Thin top bar while lazy-loaded route chunks download. */
  protected readonly navigating = toSignal(
    inject(Router).events.pipe(
      filter((e) => e instanceof NavigationStart || e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError),
      map((e) => e instanceof NavigationStart),
    ),
    { initialValue: false },
  );
}
