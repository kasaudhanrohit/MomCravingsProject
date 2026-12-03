import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ContactApi } from '../api/contact.api';
import { ContactMessage } from '../models';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly api = inject(ContactApi);

  send(message: ContactMessage): Observable<{ reference: string }> {
    return this.api.send({ ...message, name: message.name.trim(), email: message.email.trim().toLowerCase() });
  }
}
