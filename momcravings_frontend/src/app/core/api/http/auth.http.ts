import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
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
import { AuthApi } from '../auth.api';
import { backgroundRequest } from './http-context';

/** Spring Boot implementation. Active only when environment.useMockApi is false. */
@Injectable()
export class HttpAuthApi extends AuthApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(this.base + API.auth.login, request);
  }

  requestRegistrationOtp(request: RegisterRequest): Observable<OtpChallenge> {
    return this.http.post<OtpChallenge>(this.base + API.auth.registerRequestOtp, request);
  }

  verifyRegistrationOtp(request: VerifyOtpRequest): Observable<User> {
    return this.http.post<User>(this.base + API.auth.registerVerifyOtp, request);
  }

  forgotPassword(request: ForgotPasswordRequest): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(this.base + API.auth.forgotPassword, request);
  }

  me(_userId: string): Observable<User> {
    return this.http.get<User>(this.base + API.auth.me, { context: backgroundRequest() });
  }

  updateProfile(_userId: string, request: UpdateProfileRequest): Observable<User> {
    return this.http.put<User>(this.base + API.users.profile, request);
  }

  changePassword(_userId: string, request: ChangePasswordRequest): Observable<void> {
    return this.http.put<void>(this.base + API.users.password, request);
  }

  saveAddress(_userId: string, address: Address): Observable<User> {
    return address.id
      ? this.http.put<User>(`${this.base}${API.users.addresses}/${address.id}`, address)
      : this.http.post<User>(this.base + API.users.addresses, address);
  }

  deleteAddress(_userId: string, addressId: string): Observable<User> {
    return this.http.delete<User>(`${this.base}${API.users.addresses}/${addressId}`);
  }
}
