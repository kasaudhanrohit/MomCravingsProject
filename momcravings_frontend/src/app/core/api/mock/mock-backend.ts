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

/**
 * A localStorage-backed table of records, seeded on first use. Rows are read from storage on every call,
 * so several mock services can share a table (e.g. users: auth, checkout and the admin customer list).
 */
export class MockCollection<T extends { id: string }> {
  constructor(
    private readonly storage: StorageService,
    private readonly key: string,
    seed: () => T[],
  ) {
    if (storage.get<T[]>(key) === null) {
      storage.set(key, seed());
    }
  }

  all(): T[] {
    return this.storage.get<T[]>(this.key) ?? [];
  }

  find(id: string): T | undefined {
    return this.all().find((r) => r.id === id);
  }

  get(id: string, entityName = 'Record'): T {
    const row = this.find(id);
    if (!row) {
      throw apiError(404, `${entityName} not found.`, 'Not found');
    }
    return row;
  }

  insert(row: T): T {
    this.storage.set(this.key, [row, ...this.all()]);
    return row;
  }

  update(id: string, changes: Partial<T>, entityName = 'Record'): T {
    const existing = this.get(id, entityName);
    const updated = { ...existing, ...changes, id } as T;
    this.storage.set(
      this.key,
      this.all().map((r) => (r.id === id ? updated : r)),
    );
    return updated;
  }

  remove(id: string, entityName = 'Record'): void {
    this.get(id, entityName);
    this.storage.set(
      this.key,
      this.all().filter((r) => r.id !== id),
    );
  }
}

/** A localStorage-backed single document (e.g. business settings), read from storage on every call. */
export class MockDocument<T extends object> {
  constructor(
    private readonly storage: StorageService,
    private readonly key: string,
    private readonly seed: () => T,
  ) {
    this.storage.set(this.key, this.read());
  }

  read(): T {
    return { ...this.seed(), ...(this.storage.get<T>(this.key) ?? {}) };
  }

  write(changes: Partial<T>): T {
    const value = { ...this.read(), ...changes };
    this.storage.set(this.key, value);
    return value;
  }
}
