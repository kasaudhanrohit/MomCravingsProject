import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { ContactMessage, ContactMessageRecord } from '../../models';
import { StorageService } from '../../services/storage.service';
import { newId, referenceNumber } from '../../utils';
import { ContactApi } from '../contact.api';
import { MockCollection, mockCall } from './mock-backend';

@Injectable()
export class MockContactApi extends ContactApi {
  private readonly messages = new MockCollection<ContactMessageRecord>(inject(StorageService), STORAGE_KEYS.contactMessages, () => []);

  send(message: ContactMessage): Observable<{ reference: string }> {
    return mockCall(() => {
      const reference = referenceNumber('ENQ');
      this.messages.insert({ ...message, id: newId('msg-'), reference, createdAt: new Date().toISOString() });
      return { reference };
    });
  }

  list(): Observable<ContactMessageRecord[]> {
    // Same limit and order as the API: the latest 200, newest first.
    return mockCall(() => [...this.messages.all()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200));
  }
}
