import { Component, computed, input, model } from '@angular/core';

/** 1-based pagination with page-size selector. Bind with [(page)] and [(pageSize)]. */
@Component({
  selector: 'app-pagination',
  template: `
    @if (total() > 0) {
      <nav class="pg" aria-label="Pagination">
        <span class="pg__info">Showing {{ from() }}–{{ to() }} of {{ total() }}</span>
        <div class="pg__controls">
          <label class="pg__size">
            <span class="visually-hidden">Rows per page</span>
            <select class="select" [value]="pageSize()" (change)="changeSize($event)">
              @for (s of sizes(); track s) {
                <option [value]="s">{{ s }} / page</option>
              }
            </select>
          </label>
          <button type="button" class="btn btn-light btn-icon" [disabled]="page() <= 1" (click)="go(page() - 1)" aria-label="Previous page"><i class="bi bi-chevron-left"></i></button>
          @for (p of pages(); track $index) {
            @if (p === 0) {
              <span class="pg__gap">…</span>
            } @else {
              <button type="button" class="btn btn-icon" [class.btn-primary]="p === page()" [class.btn-light]="p !== page()" (click)="go(p)" [attr.aria-current]="p === page() ? 'page' : null">{{ p }}</button>
            }
          }
          <button type="button" class="btn btn-light btn-icon" [disabled]="page() >= pageCount()" (click)="go(page() + 1)" aria-label="Next page"><i class="bi bi-chevron-right"></i></button>
        </div>
      </nav>
    }
  `,
  styles: `
    .pg { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-top: 16px; }
    .pg__info { font-size: 0.85rem; color: var(--mc-muted); }
    .pg__controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .pg__size .select { min-height: 40px; width: auto; padding-block: 6px; font-size: 0.85rem; }
    .btn-icon { width: 38px; height: 38px; min-height: 38px; font-size: 0.85rem; }
    .pg__gap { padding: 0 4px; color: var(--mc-muted); }
  `,
})
export class PaginationComponent {
  readonly total = input.required<number>();
  readonly sizes = input<number[]>([10, 20, 50]);
  readonly page = model(1);
  readonly pageSize = model(10);

  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  protected readonly to = computed(() => Math.min(this.total(), this.page() * this.pageSize()));

  /** Compact page list with 0 as an ellipsis marker, e.g. [1, 0, 4, 5, 6, 0, 12]. */
  protected readonly pages = computed(() => {
    const count = this.pageCount();
    const current = this.page();
    if (count <= 7) {
      return Array.from({ length: count }, (_, i) => i + 1);
    }
    const set = new Set([1, count, current - 1, current, current + 1].filter((p) => p >= 1 && p <= count));
    const sorted = [...set].sort((a, b) => a - b);
    return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? [0, p] : [p]));
  });

  go(p: number): void {
    this.page.set(Math.min(this.pageCount(), Math.max(1, p)));
  }

  changeSize(event: Event): void {
    this.pageSize.set(Number((event.target as HTMLSelectElement).value));
    this.page.set(1);
  }
}
