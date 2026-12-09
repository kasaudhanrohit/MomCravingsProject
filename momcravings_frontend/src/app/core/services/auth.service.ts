import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { AuthApi } from '../api/auth.api';
import { STORAGE_KEYS } from '../constants';
import {
  Address,
  ApiError,
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  OtpChallenge,
  RegisterRequest,
  UpdateProfileRequest,
  User,
  UserRole,
  VerifyOtpRequest,
} from '../models';
import { StorageService } from './storage.service';

interface Session {
  accessToken: string;
  expiresAt: number;
  user: User;
}

/**
 * Holds the signed-in user and token. Role checks here drive UI-level guards only;
 * real authorization must be enforced by the Spring Boot API.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  private readonly session = signal<Session | null>(this.restoreSession());

  readonly currentUser = computed(() => this.session()?.user ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly role = computed<UserRole | null>(() => this.session()?.user.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly firstName = computed(() => this.currentUser()?.fullName.split(' ')[0] ?? '');

  token(): string | null {
    const s = this.session();
    if (s && s.expiresAt <= Date.now()) {
      this.clearSession();
      return null;
    }
    return s?.accessToken ?? null;
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  login(request: LoginRequest): Observable<User> {
    return this.api.login(request).pipe(tap((res) => this.startSession(res)), map((res) => res.user));
  }

  /** Registration step 1: emails a one-time code. */
  requestRegistrationOtp(request: RegisterRequest): Observable<OtpChallenge> {
    return this.api.requestRegistrationOtp(request);
  }

  /** Registration step 2: creates the account. Does not sign in: the user logs in afterwards. */
  verifyRegistrationOtp(request: VerifyOtpRequest): Observable<User> {
    return this.api.verifyRegistrationOtp(request);
  }

  forgotPassword(email: string): Observable<string> {
    return this.api.forgotPassword({ email }).pipe(map((r) => r.message));
  }

  updateProfile(request: UpdateProfileRequest): Observable<User> {
    return this.api.updateProfile(this.requireUser().id, request).pipe(tap((u) => this.replaceUser(u)));
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.api.changePassword(this.requireUser().id, request);
  }

  saveAddress(address: Address): Observable<User> {
    return this.api.saveAddress(this.requireUser().id, address).pipe(tap((u) => this.replaceUser(u)));
  }

  deleteAddress(addressId: string): Observable<User> {
    return this.api.deleteAddress(this.requireUser().id, addressId).pipe(tap((u) => this.replaceUser(u)));
  }

  /**
   * Re-reads the saved user from the API so profile edits, role changes and blocked accounts made
   * elsewhere take effect. Runs in the background: if the token is rejected (401) or the account is
   * blocked (403) the user is signed out; any other failure (offline, API waking up) keeps the session.
   */
  revalidate(): void {
    const user = this.currentUser();
    if (!user || !this.token()) {
      return;
    }
    this.api.me(user.id).subscribe({
      next: (fresh) => {
        this.replaceUser(fresh);
        if (fresh.role !== 'ADMIN' && this.router.url.startsWith('/admin')) {
          void this.router.navigateByUrl('/');
        }
      },
      error: (e: ApiError) => {
        if (e.status === 401 || e.status === 403) {
          const url = this.router.url;
          this.logout(false);
          if (url.startsWith('/admin')) {
            void this.router.navigate(['/login'], { queryParams: { returnUrl: url } });
          }
        }
      },
    });
  }

  /** Where to send a user right after login, honouring a saved return URL. */
  homeFor(user: User, returnUrl?: string | null): string {
    if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')) {
      if (!returnUrl.startsWith('/admin') || user.role === 'ADMIN') {
        return returnUrl;
      }
    }
    return user.role === 'ADMIN' ? '/admin/dashboard' : '/';
  }

  logout(redirect = true): void {
    this.clearSession();
    if (redirect) {
      void this.router.navigateByUrl('/login');
    }
  }

  private requireUser(): User {
    const user = this.currentUser();
    if (!user) {
      throw new Error('No signed-in user');
    }
    return user;
  }

  private startSession(res: AuthResponse): void {
    const session: Session = { accessToken: res.accessToken, expiresAt: res.expiresAt, user: res.user };
    this.storage.set(STORAGE_KEYS.session, session);
    this.session.set(session);
  }

  private replaceUser(user: User): void {
    const current = this.session();
    if (current) {
      this.startSession({ ...current, user });
    }
  }

  private clearSession(): void {
    this.storage.remove(STORAGE_KEYS.session);
    this.session.set(null);
  }

  private restoreSession(): Session | null {
    const saved = this.storage.get<Session>(STORAGE_KEYS.session);
    if (!saved || saved.expiresAt <= Date.now()) {
      this.storage.remove(STORAGE_KEYS.session);
      return null;
    }
    return saved;
  }
}
