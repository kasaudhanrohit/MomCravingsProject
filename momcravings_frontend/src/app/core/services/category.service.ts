import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { CategoryApi } from '../api/category.api';
import { Category, CategoryUpsertRequest } from '../models';

/** Categories rarely change, so they are cached for the session and exposed as signals. */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly api = inject(CategoryApi);
  private readonly _all = signal<Category[]>([]);
  private cache$?: Observable<Category[]>;

  readonly all = this._all.asReadonly();
  readonly active = computed(() => this._all().filter((c) => c.active));
  private readonly byId = computed(() => new Map(this._all().map((c) => [c.id, c])));

  load(force = false): Observable<Category[]> {
    if (!this.cache$ || force) {
      this.cache$ = this.api.list().pipe(
        tap((list) => this._all.set(list)),
        shareReplay(1),
      );
    }
    return this.cache$;
  }

  get(id: string): Category | undefined {
    return this.byId().get(id);
  }

  nameOf(id: string): string {
    return this.byId().get(id)?.name ?? '';
  }

  bySlug(slug: string): Category | undefined {
    return this._all().find((c) => c.slug === slug);
  }

  create(request: CategoryUpsertRequest): Observable<Category> {
    return this.api.create(request).pipe(tap(() => this.invalidate()));
  }

  update(id: string, request: CategoryUpsertRequest): Observable<Category> {
    return this.api.update(id, request).pipe(tap(() => this.invalidate()));
  }

  delete(id: string): Observable<void> {
    return this.api.delete(id).pipe(tap(() => this.invalidate()));
  }

  private invalidate(): void {
    this.cache$ = undefined;
    this.load().subscribe();
  }
}
