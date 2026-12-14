import { IsoDateTime } from './common.model';
import { PaymentMethod } from './order.model';

export type PaymentStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'REFUNDED' | 'COD_PENDING' | 'COD_COLLECTED';
export type PaymentPurpose = 'ORDER' | 'SUBSCRIPTION';
/** The payment states in use while only cash / UPI on delivery is accepted. */
export type CodPaymentStatus = Extract<PaymentStatus, 'COD_PENDING' | 'COD_COLLECTED'>;

export interface Payment {
  id: string;
  transactionId: string;
  purpose: PaymentPurpose;
  /** Order id or customer-subscription id, depending on purpose. */
  referenceId: string;
  referenceNumber: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  failureReason?: string;
  createdAt: IsoDateTime;
}

/** Outcome chosen in the mock gateway; a real gateway decides this itself. */
export type MockPaymentOutcome = 'SUCCESS' | 'FAILURE';

export interface InitiatePaymentRequest {
  purpose: PaymentPurpose;
  referenceId: string;
  amount: number;
  method: PaymentMethod;
}
