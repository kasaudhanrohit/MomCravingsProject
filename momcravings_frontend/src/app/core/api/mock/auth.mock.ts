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
  RegisterRequest,
  UpdateProfileRequest,
  User,
} from '../../models';
import { StorageService } from '../../services/storage.service';
import { newId } from '../../utils';
import { AuthApi } from '../auth.api';
import { MockCollection, MockDocument, apiError, mockCall } from './mock-backend';

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

@Injectable()
export class MockAuthApi extends AuthApi {
  private readonly storage = inject(StorageService);
  private readonly users = new MockCollection<User>(this.storage, STORAGE_KEYS.users, () => SEED_USERS);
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

  register(request: RegisterRequest): Observable<AuthResponse> {
    return mockCall(() => {
      const email = request.email.trim().toLowerCase();
      if (this.users.all().some((u) => u.email === email)) {
        throw apiError(409, 'An account with this email already exists.', 'Registration failed', { email: 'Already registered' });
      }
      if (this.users.all().some((u) => u.mobile === request.mobile)) {
        throw apiError(409, 'An account with this mobile number already exists.', 'Registration failed', { mobile: 'Already registered' });
      }
      const user: User = {
        id: newId('u-'),
        fullName: request.fullName.trim(),
        email,
        mobile: request.mobile,
        role: 'CUSTOMER',
        status: 'ACTIVE',
        addresses: [],
        createdAt: new Date().toISOString(),
      };
      this.users.insert(user);
      this.passwords.write({ [email]: request.password });
      return this.issueToken(user);
    });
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
