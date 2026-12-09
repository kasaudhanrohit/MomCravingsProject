/** ISO-8601 date-time string, e.g. 2026-12-02T12:30:00.000Z. Matches Spring Boot's default Jackson output. */
export type IsoDateTime = string;
/** ISO-8601 calendar date, e.g. 2026-12-02. */
export type IsoDate = string;
/** 24h clock time, e.g. "10:30". */
export type TimeOfDay = string;

export type MealPeriod = 'LUNCH' | 'DINNER';
export type MealType = MealPeriod | 'BOTH';
export type DietType = 'VEG' | 'NON_VEG';

/** Generic page wrapper mirroring Spring Data's Page<T> fields the UI relies on. */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PageRequest {
  page: number;
  size: number;
  sort?: string;
  direction?: 'asc' | 'desc';
}

/** Standard error body expected from the backend (Spring ProblemDetail-compatible). */
export interface ApiError {
  status: number;
  title: string;
  detail: string;
  errors?: Record<string, string>;
  /** OTP verification: wrong codes left before the signup must start again (0 = start again). */
  attemptsLeft?: number;
  /** 429 responses: seconds to wait before retrying. */
  retryAfterSeconds?: number;
}

export interface Address {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  isDefault: boolean;
}
