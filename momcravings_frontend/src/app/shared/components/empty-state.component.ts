import { Component, input } from '@angular/core';

/** Friendly empty state. Project action buttons as content. */
@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty" [class.empty--compact]="compact()">
      <span class="empty__icon"><i class="bi {{ icon() }}"></i></span>
      <h3>{{ title() }}</h3>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <div class="empty__actions"><ng-content /></div>
    </div>
  `,
  styles: `
    .empty { text-align: center; padding: 56px 16px; max-width: 440px; margin: 0 auto; }
    .empty--compact { padding: 28px 16px; }
    .empty__icon { width: 72px; height: 72px; margin: 0 auto 16px; border-radius: 50%; display: grid; place-items: center; background: var(--mc-cream); color: var(--mc-primary); font-size: 1.9rem; }
    h3 { margin-bottom: 6px; }
    p { color: var(--mc-muted); margin-bottom: 20px; }
    .empty__actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
    .empty__actions:empty { display: none; }
  `,
})
export class EmptyStateComponent {
  readonly icon = input('bi-basket');
  readonly title = input.required<string>();
  readonly message = input('');
  readonly compact = input(false);
}
