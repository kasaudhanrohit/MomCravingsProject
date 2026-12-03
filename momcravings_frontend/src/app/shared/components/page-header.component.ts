import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Crumb {
  label: string;
  link?: string;
}

/** Cream banner used at the top of customer pages. Extra actions can be projected. */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink],
  template: `
    <section class="ph">
      <div class="container ph__inner">
        <div>
          @if (crumbs().length) {
            <nav class="ph__crumbs" aria-label="Breadcrumb">
              <a routerLink="/">Home</a>
              @for (c of crumbs(); track c.label) {
                <i class="bi bi-chevron-right"></i>
                @if (c.link) {
                  <a [routerLink]="c.link">{{ c.label }}</a>
                } @else {
                  <span aria-current="page">{{ c.label }}</span>
                }
              }
            </nav>
          }
          <h1>{{ title() }}</h1>
          @if (subtitle()) {
            <p>{{ subtitle() }}</p>
          }
        </div>
        <div class="ph__actions"><ng-content /></div>
      </div>
    </section>
  `,
  styles: `
    .ph { background: var(--mc-cream); border-bottom: 1px solid var(--mc-border); padding: 32px 0 28px; }
    .ph__inner { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    h1 { font-size: clamp(1.6rem, 3vw, 2.2rem); margin-bottom: 4px; }
    p { margin: 0; color: var(--mc-muted); max-width: 640px; }
    .ph__crumbs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.82rem; color: var(--mc-muted); margin-bottom: 8px; }
    .ph__crumbs .bi { font-size: 0.65rem; }
    .ph__crumbs a { color: var(--mc-muted); }
    .ph__actions:empty { display: none; }
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly crumbs = input<Crumb[]>([]);
}
