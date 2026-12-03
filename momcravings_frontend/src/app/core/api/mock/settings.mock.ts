import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_SETTINGS } from '../../data/settings.data';
import { BusinessSettings } from '../../models';
import { StorageService } from '../../services/storage.service';
import { SettingsApi } from '../settings.api';
import { MockDocument, mockCall } from './mock-backend';

@Injectable()
export class MockSettingsApi extends SettingsApi {
  private readonly doc = new MockDocument<BusinessSettings>(inject(StorageService), STORAGE_KEYS.settings, () => SEED_SETTINGS);

  get(): Observable<BusinessSettings> {
    return mockCall(() => this.doc.read());
  }

  update(settings: BusinessSettings): Observable<BusinessSettings> {
    return mockCall(() => this.doc.write(settings));
  }
}
