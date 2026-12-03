import { Observable } from 'rxjs';
import { ContactMessage } from '../models';

export abstract class ContactApi {
  abstract send(message: ContactMessage): Observable<{ reference: string }>;
}
