import { Observable } from 'rxjs';
import {
  AuthResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  Address,
  User,
} from '../models';

/** Auth & profile data-access contract. Implemented by MockAuthApi and HttpAuthApi. */
export abstract class AuthApi {
  abstract login(request: LoginRequest): Observable<AuthResponse>;
  abstract register(request: RegisterRequest): Observable<AuthResponse>;
  abstract forgotPassword(request: ForgotPasswordRequest): Observable<{ message: string }>;
  abstract updateProfile(userId: string, request: UpdateProfileRequest): Observable<User>;
  abstract changePassword(userId: string, request: ChangePasswordRequest): Observable<void>;
  abstract saveAddress(userId: string, address: Address): Observable<User>;
  abstract deleteAddress(userId: string, addressId: string): Observable<User>;
}
