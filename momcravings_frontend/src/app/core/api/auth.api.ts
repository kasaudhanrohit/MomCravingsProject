import { Observable } from 'rxjs';
import {
  AuthResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  OtpChallenge,
  VerifyOtpRequest,
  RegisterRequest,
  UpdateProfileRequest,
  Address,
  User,
} from '../models';

/** Auth & profile data-access contract. Implemented by MockAuthApi and HttpAuthApi. */
export abstract class AuthApi {
  abstract login(request: LoginRequest): Observable<AuthResponse>;
  /**
   * Registration step 1: checks the details (409 with the field if the email or mobile is taken) and
   * emails a 6-digit code. 429 with retryAfterSeconds if a code was sent less than a minute ago.
   */
  abstract requestRegistrationOtp(request: RegisterRequest): Observable<OtpChallenge>;
  /**
   * Registration step 2: creates the account if the code is right. No session is started; the user
   * logs in next. A wrong code fails with 400 and attemptsLeft; the last wrong attempt, or an expired
   * code, fails with 410 and the signup must start again.
   */
  abstract verifyRegistrationOtp(request: VerifyOtpRequest): Observable<User>;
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
