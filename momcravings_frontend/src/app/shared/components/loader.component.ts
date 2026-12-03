import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loader',
  template: `
    <div class="loader" [class.loader--inline]="inline()" role="status" aria-live="polite">
      <span class="spinner" aria-hidden="true"></span>
      @if (label()) {
        <span class="loader__label">{{ label() }}</span>
      } @else {
        <span class="visually-hidden">Loading</span>
      }
    </div>
  `,
  styles: `
    .loader { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 48px 16px; color: var(--mc-muted); }
    .loader--inline { flex-direction: row; padding: 0; display: inline-flex; gap: 8px; }
    .spinner { width: 36px; height: 36px; border-radius: 50%; border: 3px solid var(--mc-primary-soft); border-top-color: var(--mc-primary); animation: spin 0.8s linear infinite; }
    .loader--inline .spinner { width: 18px; height: 18px; border-width: 2px; }
    .loader__label { font-size: 0.9rem; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class LoaderComponent {
  readonly label = input('');
  readonly inline = input(false);
}
