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
