import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { ContactMessage } from '../../models';
import { StorageService } from '../../services/storage.service';
import { newId, referenceNumber } from '../../utils';
import { ContactApi } from '../contact.api';
import { MockCollection, mockCall } from './mock-backend';

type StoredMessage = ContactMessage & { id: string; reference: string; createdAt: string };

@Injectable()
export class MockContactApi extends ContactApi {
  private readonly messages = new MockCollection<StoredMessage>(inject(StorageService), STORAGE_KEYS.contactMessages, () => []);

  send(message: ContactMessage): Observable<{ reference: string }> {
    return mockCall(() => {
      const reference = referenceNumber('ENQ');
      this.messages.insert({ ...message, id: newId('msg-'), reference, createdAt: new Date().toISOString() });
      return { reference };
    });
  }
}
