import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_PASSWORDS, SEED_USERS } from '../../data/users.data';
import {
  Address,
  AuthResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  OtpChallenge,
  RegisterRequest,
  UpdateProfileRequest,
  User,
  VerifyOtpRequest,
} from '../../models';
import { StorageService } from '../../services/storage.service';
import { newId } from '../../utils';
import { AuthApi } from '../auth.api';
import { MockCollection, MockDocument, apiError, mockCall } from './mock-backend';

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
// Same rules as the API's RegistrationService.
const OTP_MAX_ATTEMPTS = 3;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;

interface PendingSignup {
  id: string;
  request: RegisterRequest;
  code: string;
  attempts: number;
  createdAt: number;
  expiresAt: number;
}

@Injectable()
export class MockAuthApi extends AuthApi {
  private readonly storage = inject(StorageService);
  private readonly users = new MockCollection<User>(this.storage, STORAGE_KEYS.users, () => SEED_USERS);
  /** Signups waiting for their code, by email. In memory: a page reload discards them. */
  private readonly pending = new Map<string, PendingSignup>();
  private readonly passwords = new MockDocument<Record<string, string>>(this.storage, STORAGE_KEYS.passwords, () => SEED_PASSWORDS);

  login(request: LoginRequest): Observable<AuthResponse> {
    return mockCall(() => {
      const email = request.email.trim().toLowerCase();
      const user = this.users.all().find((u) => u.email === email);
      if (!user || this.passwords.read()[email] !== request.password) {
        throw apiError(401, 'Invalid email or password.', 'Login failed');
      }
      if (user.status === 'BLOCKED') {
        throw apiError(403, 'Your account has been blocked. Please contact support.', 'Account blocked');
      }
      return this.issueToken(user);
    });
  }

  requestRegistrationOtp(request: RegisterRequest): Observable<OtpChallenge> {
    return mockCall(() => {
      const email = request.email.trim().toLowerCase();
      this.requireAvailable(email, request.mobile);
      const now = Date.now();
      const previous = this.pending.get(email);
      if (previous && previous.createdAt + OTP_RESEND_MS > now) {
        const wait = Math.ceil((previous.createdAt + OTP_RESEND_MS - now) / 1000);
        throw { ...apiError(429, `A code was just sent to ${email}. You can ask for a new one in ${wait} seconds.`, 'Please wait'), retryAfterSeconds: wait };
      }
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
      const entry: PendingSignup = { id: newId('otp-'), request: { ...request, email }, code, attempts: 0, createdAt: now, expiresAt: now + OTP_TTL_MS };
      this.pending.set(email, entry);
      return {
        verificationId: entry.id,
        channel: 'EMAIL',
        destination: email,
        expiresAt: entry.expiresAt,
        attemptsLeft: OTP_MAX_ATTEMPTS,
        resendAfterSeconds: OTP_RESEND_MS / 1000,
        demoCode: code,
      } satisfies OtpChallenge;
    });
  }

  verifyRegistrationOtp(request: VerifyOtpRequest): Observable<User> {
    return mockCall(() => {
      const restart = (detail: string) => ({ ...apiError(410, detail, 'Verification failed'), attemptsLeft: 0 });
      const entry = [...this.pending.values()].find((p) => p.id === request.verificationId);
      if (!entry) {
        throw restart('This verification code is no longer valid. Please fill in the form again to get a new code.');
      }
      if (Date.now() >= entry.expiresAt) {
        this.pending.delete(entry.request.email);
        throw restart('Your code has expired. Please fill in the form again to get a new code.');
      }
      if (request.code !== entry.code) {
        entry.attempts++;
        const left = OTP_MAX_ATTEMPTS - entry.attempts;
        if (left <= 0) {
          this.pending.delete(entry.request.email);
          throw restart(`Incorrect code entered ${OTP_MAX_ATTEMPTS} times. For your security, please fill in the form again to get a new code.`);
        }
        throw {
          ...apiError(400, `That code is incorrect. You have ${left} ${left === 1 ? 'attempt' : 'attempts'} left.`, 'Incorrect code', { code: 'Incorrect code' }),
          attemptsLeft: left,
        };
      }
      this.pending.delete(entry.request.email);
      const { fullName, email, mobile, password } = entry.request;
      this.requireAvailable(email, mobile);
      const user: User = {
        id: newId('u-'),
        fullName: fullName.trim(),
        email,
        mobile,
        role: 'CUSTOMER',
        status: 'ACTIVE',
        addresses: [],
        createdAt: new Date().toISOString(),
      };
      this.users.insert(user);
      this.passwords.write({ [email]: password });
      return user;
    });
  }

  private requireAvailable(email: string, mobile: string): void {
    if (this.users.all().some((u) => u.email === email)) {
      throw apiError(409, 'An account with this email already exists.', 'Registration failed', { email: 'Already registered' });
    }
    if (this.users.all().some((u) => u.mobile === mobile)) {
      throw apiError(409, 'An account with this mobile number already exists.', 'Registration failed', { mobile: 'Already registered' });
    }
  }

  forgotPassword(request: ForgotPasswordRequest): Observable<{ message: string }> {
    // Always succeed to avoid revealing which emails are registered (same as a real backend should).
    return mockCall(() => ({
      message: `If an account exists for ${request.email}, a reset link has been sent. (Demo: no email is actually sent.)`,
    }));
  }

  me(userId: string): Observable<User> {
    return mockCall(() => {
      const user = this.users.find(userId);
      if (!user) {
        throw apiError(401, 'Please sign in again.', 'Unauthorized');
      }
      if (user.status === 'BLOCKED') {
        throw apiError(403, 'Your account has been blocked. Please contact support.', 'Account blocked');
      }
      return user;
    });
  }

  updateProfile(userId: string, request: UpdateProfileRequest): Observable<User> {
    return mockCall(() => {
      const clash = this.users.all().find((u) => u.mobile === request.mobile && u.id !== userId);
      if (clash) {
        throw apiError(409, 'This mobile number is used by another account.', 'Update failed', { mobile: 'Already in use' });
      }
      return this.users.update(userId, { fullName: request.fullName.trim(), mobile: request.mobile }, 'User');
    });
  }

  changePassword(userId: string, request: ChangePasswordRequest): Observable<void> {
    return mockCall(() => {
      const user = this.users.get(userId, 'User');
      if (this.passwords.read()[user.email] !== request.currentPassword) {
        throw apiError(400, 'Current password is incorrect.', 'Password not changed', { currentPassword: 'Incorrect' });
      }
      this.passwords.write({ [user.email]: request.newPassword });
    });
  }

  saveAddress(userId: string, address: Address): Observable<User> {
    return mockCall(() => {
      const user = this.users.get(userId, 'User');
      const saved: Address = { ...address, id: address.id || newId('a-') };
      let addresses = user.addresses.some((a) => a.id === saved.id)
        ? user.addresses.map((a) => (a.id === saved.id ? saved : a))
        : [...user.addresses, saved];
      if (saved.isDefault || addresses.length === 1) {
        addresses = addresses.map((a) => ({ ...a, isDefault: a.id === saved.id }));
      }
      return this.users.update(userId, { addresses }, 'User');
    });
  }

  deleteAddress(userId: string, addressId: string): Observable<User> {
    return mockCall(() => {
      const user = this.users.get(userId, 'User');
      let addresses = user.addresses.filter((a) => a.id !== addressId);
      if (addresses.length && !addresses.some((a) => a.isDefault)) {
        addresses = addresses.map((a, i) => ({ ...a, isDefault: i === 0 }));
      }
      return this.users.update(userId, { addresses }, 'User');
    });
  }

  /** Not a real JWT – just an opaque string so the token interceptor has something to send. */
  private issueToken(user: User): AuthResponse {
    const expiresAt = Date.now() + TOKEN_TTL_MS;
    const accessToken = `mock.${btoa(JSON.stringify({ sub: user.id, role: user.role, exp: expiresAt }))}`;
    return { accessToken, expiresAt, user };
  }
}
