import { Observable } from 'rxjs';
import { ContactMessage, ContactMessageRecord } from '../models';

export abstract class ContactApi {
  abstract send(message: ContactMessage): Observable<{ reference: string }>;
  /** Admin: the latest messages, newest first. */
  abstract list(): Observable<ContactMessageRecord[]>;
}
