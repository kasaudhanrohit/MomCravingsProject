import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  template: `
    <div class="error" role="alert">
      <span class="error__icon"><i class="bi bi-cloud-slash"></i></span>
      <h3>{{ title() }}</h3>
      <p>{{ message() }}</p>
      <button type="button" class="btn btn-outline btn-sm" (click)="retry.emit()"><i class="bi bi-arrow-clockwise"></i> Try again</button>
    </div>
  `,
  styles: `
    .error { text-align: center; padding: 48px 16px; max-width: 440px; margin: 0 auto; }
    .error__icon { width: 64px; height: 64px; margin: 0 auto 14px; border-radius: 50%; display: grid; place-items: center; background: var(--mc-danger-soft); color: var(--mc-danger); font-size: 1.6rem; }
    p { color: var(--mc-muted); }
  `,
})
export class ErrorStateComponent {
  readonly title = input('Something went wrong');
  readonly message = input('We could not load this section. Please try again.');
  readonly retry = output<void>();
}
