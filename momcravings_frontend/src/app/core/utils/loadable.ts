import { DestroyRef, WritableSignal, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { toApiError } from './errors';

/**
 * Loading / error / data triple for a page section. Create it as a field (injection context);
 * calling load() again cancels the previous request, like switchMap.
 */
export class Loadable<T> {
  readonly data: WritableSignal<T>;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private sub?: Subscription;
  private last?: () => Observable<T>;

  constructor(initial: T) {
    this.data = signal<T>(initial);
    inject(DestroyRef).onDestroy(() => this.sub?.unsubscribe());
  }

  load(source: () => Observable<T>): void {
    this.last = source;
    this.sub?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.sub = source().subscribe({
      next: (value) => {
        this.data.set(value);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).detail);
        this.loading.set(false);
      },
    });
  }

  reload(): void {
    if (this.last) {
      this.load(this.last);
    }
  }
}
