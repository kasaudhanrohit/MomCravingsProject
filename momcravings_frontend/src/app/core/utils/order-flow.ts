import { FulfilmentType, OrderStatus } from '../models';

/**
 * The kitchen's steps for an order. Same rules as the API's OrderFlow.java: an order moves forward to any
 * later step of its flow (skipping steps is allowed) or is cancelled until it is delivered. Never back.
 */
const STEPS: Record<FulfilmentType, OrderStatus[]> = {
  DELIVERY: ['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'],
  PICKUP: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED'],
};

export function orderSteps(type: FulfilmentType): OrderStatus[] {
  return STEPS[type];
}

export function isOrderFinished(status: OrderStatus): boolean {
  return status === 'DELIVERED' || status === 'CANCELLED';
}

/** Where the kitchen can move an order next, in flow order, with CANCELLED last. Empty once finished. */
export function nextOrderStatuses(type: FulfilmentType, status: OrderStatus): OrderStatus[] {
  if (isOrderFinished(status)) {
    return [];
  }
  const steps = STEPS[type];
  return [...steps.slice(steps.indexOf(status) + 1), 'CANCELLED'];
}
