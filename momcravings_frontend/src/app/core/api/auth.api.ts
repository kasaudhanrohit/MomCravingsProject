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
  /**
   * The signed-in user as the server sees it now. Fails with 401 when the token is no longer
   * valid and 403 when the account is blocked. Errors are not handled globally (no toast/redirect).
   */
  abstract me(userId: string): Observable<User>;
  abstract updateProfile(userId: string, request: UpdateProfileRequest): Observable<User>;
  abstract changePassword(userId: string, request: ChangePasswordRequest): Observable<void>;
  abstract saveAddress(userId: string, address: Address): Observable<User>;
  abstract deleteAddress(userId: string, addressId: string): Observable<User>;
}
