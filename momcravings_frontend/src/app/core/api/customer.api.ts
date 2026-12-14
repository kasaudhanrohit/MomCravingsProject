import { Observable } from 'rxjs';
import { AccountStatus, CustomerSummary, User } from '../models';

/** Admin: customer accounts. */
export abstract class CustomerApi {
  /** Newest customers first, with their order totals. Admin accounts aren't listed. */
  abstract list(): Observable<CustomerSummary[]>;
  /** A blocked customer can't sign in, and requests with a token they already hold are refused. */
  abstract setStatus(userId: string, status: AccountStatus): Observable<User>;
}
