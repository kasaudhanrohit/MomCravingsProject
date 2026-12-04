import { Observable, defer, delay, of, throwError, timer, mergeMap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiError } from '../../models';
import { isApiError } from '../../utils';
import { StorageService } from '../../services/storage.service';

/** Zero until the app is hydrated (and always on the server); see enableMockLatency(). */
let latencyMs = 0;

/** Turn on the artificial demo latency. Called in the browser once the app is stable. */
export function enableMockLatency(): void {
  latencyMs = environment.mockLatencyMs;
}

/**
 * Run `work` lazily on subscribe and emit its (deep-cloned) result after the configured
 * mock latency. Thrown ApiErrors are re-emitted as Observable errors, mirroring how the
 * HTTP error interceptor surfaces backend errors.
 */
export function mockCall<T>(work: () => T): Observable<T> {
  return defer(() => {
    try {
      const result = structuredClone(work());
      return latencyMs ? of(result).pipe(delay(latencyMs)) : of(result);
    } catch (error) {
      const apiError: ApiError = isApiError(error)
        ? error
        : { status: 500, title: 'Mock error', detail: error instanceof Error ? error.message : String(error) };
      return latencyMs ? timer(latencyMs).pipe(mergeMap(() => throwError(() => apiError))) : throwError(() => apiError);
    }
  });
}

export function apiError(status: number, detail: string, title = 'Request failed', errors?: Record<string, string>): ApiError {
  return { status, title, detail, errors };
}

/** A localStorage-backed table of records, seeded on first use. */
export class MockCollection<T extends { id: string }> {
  private rows: T[];

  constructor(
    private readonly storage: StorageService,
    private readonly key: string,
    seed: () => T[],
  ) {
    this.rows = storage.get<T[]>(key) ?? seed();
    this.persist();
  }

  all(): T[] {
    return this.rows;
  }

  find(id: string): T | undefined {
    return this.rows.find((r) => r.id === id);
  }

  get(id: string, entityName = 'Record'): T {
    const row = this.find(id);
    if (!row) {
      throw apiError(404, `${entityName} not found.`, 'Not found');
    }
    return row;
  }

  insert(row: T): T {
    this.rows = [row, ...this.rows];
    this.persist();
    return row;
  }

  update(id: string, changes: Partial<T>, entityName = 'Record'): T {
    const existing = this.get(id, entityName);
    const updated = { ...existing, ...changes, id } as T;
    this.rows = this.rows.map((r) => (r.id === id ? updated : r));
    this.persist();
    return updated;
  }

  remove(id: string, entityName = 'Record'): void {
    this.get(id, entityName);
    this.rows = this.rows.filter((r) => r.id !== id);
    this.persist();
  }

  private persist(): void {
    this.storage.set(this.key, this.rows);
  }
}

/** A localStorage-backed single document (e.g. business settings). */
export class MockDocument<T extends object> {
  private value: T;

  constructor(
    private readonly storage: StorageService,
    private readonly key: string,
    seed: () => T,
  ) {
    this.value = { ...seed(), ...(storage.get<T>(key) ?? {}) };
    this.storage.set(this.key, this.value);
  }

  read(): T {
    return this.value;
  }

  write(changes: Partial<T>): T {
    this.value = { ...this.value, ...changes };
    this.storage.set(this.key, this.value);
    return this.value;
  }
}
