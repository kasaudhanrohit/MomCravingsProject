import { Component, RESPONSE_INIT, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from './empty-state.component';

@Component({
  selector: 'app-not-found',
  imports: [EmptyStateComponent, RouterLink],
  template: `
    <div class="container">
      <app-empty-state icon="bi-signpost-split" title="Page not found" message="Looks like this dish isn't on our menu. Let's get you back to something tasty.">
        <a routerLink="/" class="btn btn-primary"><i class="bi bi-house"></i> Go home</a>
        <a routerLink="/menu" class="btn btn-outline">Browse menu</a>
      </app-empty-state>
    </div>
  `,
})
export class NotFoundComponent {
  constructor() {
    // Send a real 404 status during SSR so search engines drop the URL (no "soft 404").
    const response = inject(RESPONSE_INIT, { optional: true });
    if (response) {
      response.status = 404;
    }
  }
}
