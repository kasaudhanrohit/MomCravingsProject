import { Address, IsoDateTime } from './common.model';

export type UserRole = 'CUSTOMER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'BLOCKED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  role: UserRole;
  status: AccountStatus;
  avatarUrl?: string;
  addresses: Address[];
  createdAt: IsoDateTime;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  /** Epoch milliseconds when the token expires. */
  expiresAt: number;
  user: User;
}

/** Where a one-time code was sent. Email now; SMS (mobile OTP) is planned. */
export type OtpChannel = 'EMAIL' | 'SMS';

/** Answer to registration step 1 (POST /auth/register/request-otp). No account exists yet. */
export interface OtpChallenge {
  verificationId: string;
  channel: OtpChannel;
  /** The email address (or, later, mobile number) the code was sent to. */
  destination: string;
  /** Epoch milliseconds when the code stops working. */
  expiresAt: number;
  attemptsLeft: number;
  /** A new code can be requested after this many seconds. */
  resendAfterSeconds: number;
  /** Mock backend only: the code, since no email is sent. Never set by the real API. */
  demoCode?: string;
}

export interface VerifyOtpRequest {
  verificationId: string;
  /** The 6-digit code. */
  code: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  mobile: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** A customer as the admin customer list shows it (GET /admin/customers). */
export interface CustomerSummary {
  user: User;
  /** Every order, cancelled ones included. */
  orders: number;
  /** Total of the orders that weren't cancelled. */
  spent: number;
  lastOrderAt?: IsoDateTime;
  /** Active or paused subscriptions. */
  liveSubscriptions: number;
}
