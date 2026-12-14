import { EnvironmentProviders, Type, makeEnvironmentProviders } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthApi } from './auth.api';
import { CategoryApi } from './category.api';
import { ContactApi } from './contact.api';
import { CustomerApi } from './customer.api';
import { DeliveryApi } from './delivery.api';
import { CouponApi } from './coupon.api';
import { FoodApi } from './food.api';
import { MenuApi } from './menu.api';
import { OrderApi } from './order.api';
import { SettingsApi } from './settings.api';
import { SubscriptionApi } from './subscription.api';
import { HttpAuthApi } from './http/auth.http';
import { HttpCategoryApi } from './http/category.http';
import { HttpContactApi } from './http/contact.http';
import { HttpCustomerApi } from './http/customer.http';
import { HttpDeliveryApi } from './http/delivery.http';
import { HttpCouponApi } from './http/coupon.http';
import { HttpFoodApi } from './http/food.http';
import { HttpMenuApi } from './http/menu.http';
import { HttpOrderApi } from './http/order.http';
import { HttpSettingsApi } from './http/settings.http';
import { HttpSubscriptionApi } from './http/subscription.http';
import { MockAuthApi } from './mock/auth.mock';
import { MockCategoryApi } from './mock/category.mock';
import { MockContactApi } from './mock/contact.mock';
import { MockCustomerApi } from './mock/customer.mock';
import { MockDeliveryApi } from './mock/delivery.mock';
import { MockCouponApi } from './mock/coupon.mock';
import { MockFoodApi } from './mock/food.mock';
import { MockMenuApi } from './mock/menu.mock';
import { MockOrderApi } from './mock/order.mock';
import { MockSettingsApi } from './mock/settings.mock';
import { MockSubscriptionApi } from './mock/subscription.mock';

interface ApiBinding {
  contract: abstract new (...args: never[]) => unknown;
  mock: Type<unknown>;
  http: Type<unknown>;
}

/**
 * Single switch between the mock (localStorage) backend and the Spring Boot backend.
 * Components and domain services only ever inject the abstract *Api contracts.
 */
const BINDINGS: ApiBinding[] = [
  { contract: AuthApi, mock: MockAuthApi, http: HttpAuthApi },
  { contract: SettingsApi, mock: MockSettingsApi, http: HttpSettingsApi },
  { contract: FoodApi, mock: MockFoodApi, http: HttpFoodApi },
  { contract: CategoryApi, mock: MockCategoryApi, http: HttpCategoryApi },
  { contract: MenuApi, mock: MockMenuApi, http: HttpMenuApi },
  { contract: CouponApi, mock: MockCouponApi, http: HttpCouponApi },
  { contract: OrderApi, mock: MockOrderApi, http: HttpOrderApi },
  { contract: SubscriptionApi, mock: MockSubscriptionApi, http: HttpSubscriptionApi },
  { contract: ContactApi, mock: MockContactApi, http: HttpContactApi },
  { contract: CustomerApi, mock: MockCustomerApi, http: HttpCustomerApi },
  { contract: DeliveryApi, mock: MockDeliveryApi, http: HttpDeliveryApi },
];

export function provideDataAccess(useMock = environment.useMockApi): EnvironmentProviders {
  return makeEnvironmentProviders(
    BINDINGS.map((b) => ({ provide: b.contract, useClass: useMock ? b.mock : b.http })),
  );
}
