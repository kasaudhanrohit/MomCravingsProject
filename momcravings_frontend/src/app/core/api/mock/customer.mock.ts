import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_USERS } from '../../data/users.data';
import { AccountStatus, CustomerSubscription, CustomerSummary, Order, User } from '../../models';
import { StorageService } from '../../services/storage.service';
import { CustomerApi } from '../customer.api';
import { MockCollection, apiError, mockCall } from './mock-backend';

/** Same answers as the API's CustomerAdminController. Shares the users table with MockAuthApi. */
@Injectable()
export class MockCustomerApi extends CustomerApi {
  private readonly storage = inject(StorageService);
  private readonly users = new MockCollection<User>(this.storage, STORAGE_KEYS.users, () => SEED_USERS);

  list(): Observable<CustomerSummary[]> {
    return mockCall(() => {
      const orders = this.storage.get<Order[]>(STORAGE_KEYS.orders) ?? [];
      const subs = this.storage.get<CustomerSubscription[]>(STORAGE_KEYS.subscriptions) ?? [];
      return this.users
        .all()
        .filter((u) => u.role === 'CUSTOMER')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((user): CustomerSummary => {
          const own = orders.filter((o) => o.customerId === user.id);
          const last = own.map((o) => o.createdAt).sort().pop();
          return {
            user,
            orders: own.length,
            spent: own.filter((o) => o.status !== 'CANCELLED').reduce((sum, o) => sum + o.total, 0),
            lastOrderAt: last,
            liveSubscriptions: subs.filter((s) => s.customerId === user.id && (s.status === 'ACTIVE' || s.status === 'PAUSED')).length,
          };
        });
    });
  }

  setStatus(userId: string, status: AccountStatus): Observable<User> {
    return mockCall(() => {
      const user = this.users.find(userId);
      if (!user || user.role !== 'CUSTOMER') {
        throw apiError(404, 'Customer not found.', 'Not found');
      }
      return this.users.update(userId, { status });
    });
  }
}
