import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CustomerApi } from '../api/customer.api';
import { DeliveryApi } from '../api/delivery.api';
import { OrderApi } from '../api/order.api';
import { SubscriptionAdminAction, SubscriptionApi } from '../api/subscription.api';
import {
  AccountStatus,
  CodPaymentStatus,
  CustomerSubscription,
  CustomerSummary,
  DeliveryPerson,
  DeliveryPersonUpsertRequest,
  Order,
  OrderQuery,
  OrderStatus,
  PickupLocation,
  PickupLocationUpsertRequest,
  SubscriptionStatus,
  User,
} from '../models';

/**
 * Kitchen operations for the admin screens: every customer's orders and subscriptions, customers, riders
 * and pickup points. The catalogue, menus, coupons, plans and settings keep their own services.
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly orderApi = inject(OrderApi);
  private readonly subscriptionApi = inject(SubscriptionApi);
  private readonly customerApi = inject(CustomerApi);
  private readonly deliveryApi = inject(DeliveryApi);

  // ---- Orders

  orders(query: OrderQuery): Observable<Order[]> {
    return this.orderApi.list(query);
  }

  order(id: string): Observable<Order> {
    return this.orderApi.getById(id);
  }

  updateOrderStatus(id: string, status: OrderStatus, note?: string): Observable<Order> {
    return this.orderApi.updateStatus(id, status, note);
  }

  assignRider(orderId: string, deliveryPersonId: string | null): Observable<Order> {
    return this.orderApi.assignDeliveryPerson(orderId, deliveryPersonId);
  }

  setOrderPayment(id: string, paymentStatus: CodPaymentStatus): Observable<Order> {
    return this.orderApi.setPaymentStatus(id, paymentStatus);
  }

  // ---- Subscriptions

  subscriptions(status?: SubscriptionStatus): Observable<CustomerSubscription[]> {
    return this.subscriptionApi.listAll(status);
  }

  subscriptionAction(id: string, action: SubscriptionAdminAction): Observable<CustomerSubscription> {
    return this.subscriptionApi.adminAction(id, action);
  }

  setSubscriptionPayment(id: string, paymentStatus: CodPaymentStatus): Observable<CustomerSubscription> {
    return this.subscriptionApi.setPaymentStatus(id, paymentStatus);
  }

  // ---- Customers

  customers(): Observable<CustomerSummary[]> {
    return this.customerApi.list();
  }

  setCustomerStatus(userId: string, status: AccountStatus): Observable<User> {
    return this.customerApi.setStatus(userId, status);
  }

  // ---- Riders and pickup points

  riders(): Observable<DeliveryPerson[]> {
    return this.deliveryApi.listPersons();
  }

  saveRider(id: string | null, request: DeliveryPersonUpsertRequest): Observable<DeliveryPerson> {
    return id ? this.deliveryApi.updatePerson(id, request) : this.deliveryApi.createPerson(request);
  }

  deleteRider(id: string): Observable<void> {
    return this.deliveryApi.deletePerson(id);
  }

  pickupLocations(): Observable<PickupLocation[]> {
    return this.deliveryApi.listPickupLocations();
  }

  savePickupLocation(id: string | null, request: PickupLocationUpsertRequest): Observable<PickupLocation> {
    return id ? this.deliveryApi.updatePickupLocation(id, request) : this.deliveryApi.createPickupLocation(request);
  }

  deletePickupLocation(id: string): Observable<void> {
    return this.deliveryApi.deletePickupLocation(id);
  }
}
