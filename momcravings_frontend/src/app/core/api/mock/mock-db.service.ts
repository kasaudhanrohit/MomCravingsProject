import { DOCUMENT, Injectable, inject } from '@angular/core';
import { SEED_VERSION, STORAGE_KEYS } from '../../constants';
import { StorageService } from '../../services/storage.service';

/** Owns the demo database lifecycle: version checks and resets. */
@Injectable({ providedIn: 'root' })
export class MockDbService {
  private readonly storage = inject(StorageService);
  private readonly doc = inject(DOCUMENT);

  /** Clear stored demo data if it was created by an older seed version. */
  ensureSeedVersion(): void {
    if (this.storage.get<number>(STORAGE_KEYS.seedVersion) !== SEED_VERSION) {
      this.storage.removeWhere('db.');
      this.storage.set(STORAGE_KEYS.seedVersion, SEED_VERSION);
    }
  }

  /** Wipe all demo data, session and cart; the page reload re-seeds everything. */
  resetAll(): void {
    this.storage.removeWhere('');
    this.doc.location.assign(this.doc.baseURI);
  }
}
