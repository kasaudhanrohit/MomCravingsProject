import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiError, OtpChallenge } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { toApiError } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { LogoComponent } from '../../../shared/components/logo.component';
import { MOBILE_PATTERN, PASSWORD_MAX, PASSWORD_MIN, applyServerErrors, matchValidator } from '../../../shared/form-errors';

const OTP_PATTERN = /^\d{6}$/;

/**
 * Two-step signup: the details form asks the API to email a 6-digit code; the account is created
 * only when the right code is entered. After 3 wrong codes (or an expired code) the API discards the
 * signup and the form starts over. A new account then logs in; no session is started here.
 */
@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, LoaderComponent, LogoComponent],
  templateUrl: './register.component.html',
  styleUrls: ['../login/login.component.scss', './register.component.scss'],
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Bound from ?returnUrl= (e.g. /checkout) via withComponentInputBinding(); passed on to login. */
  readonly returnUrl = input<string | undefined>();

  protected readonly passwordMin = PASSWORD_MIN;
  protected readonly step = signal<'details' | 'otp'>('details');
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
      mobile: ['', [Validators.required, Validators.pattern(MOBILE_PATTERN)]],
      password: ['', [Validators.required, Validators.minLength(PASSWORD_MIN), Validators.maxLength(PASSWORD_MAX)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: matchValidator('password', 'confirmPassword') },
  );

  // ---- Code step ----
  protected readonly otp = this.fb.control('', [Validators.required, Validators.pattern(OTP_PATTERN)]);
  protected readonly otpForm = this.fb.group({ code: this.otp });
  protected readonly challenge = signal<OtpChallenge | null>(null);
  protected readonly attemptsLeft = signal(0);
  protected readonly otpError = signal('');
  protected readonly verifying = signal(false);
  protected readonly resending = signal(false);
  private readonly sentAt = signal(0);
  /** Ticks every second while the page is open, for the expiry and resend countdowns. */
  private readonly now = signal(Date.now());

  protected readonly expiresIn = computed(() => Math.max(0, Math.ceil(((this.challenge()?.expiresAt ?? 0) - this.now()) / 1000)));
  protected readonly resendIn = computed(() => {
    const c = this.challenge();
    return c ? Math.max(0, Math.ceil((this.sentAt() + c.resendAfterSeconds * 1000 - this.now()) / 1000)) : 0;
  });

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const timer = setInterval(() => this.now.set(Date.now()), 1000);
      inject(DestroyRef).onDestroy(() => clearInterval(timer));
    }
  }

  /** Step 1: validate the details and ask for a code. */
  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.requestCode(() => this.submitting.set(false));
  }

  resend(): void {
    if (this.resendIn() > 0 || this.resending()) {
      return;
    }
    this.resending.set(true);
    this.requestCode(() => this.resending.set(false));
  }

  private requestCode(done: () => void): void {
    const { fullName, email, mobile, password } = this.form.getRawValue();
    this.errorMessage.set('');
    this.otpError.set('');
    this.auth
      .requestRegistrationOtp({ fullName: fullName.trim(), email: email.trim(), mobile, password })
      .pipe(finalize(done))
      .subscribe({
        next: (challenge) => {
          this.challenge.set(challenge);
          this.attemptsLeft.set(challenge.attemptsLeft);
          this.sentAt.set(Date.now());
          this.now.set(Date.now());
          this.otp.reset();
          this.step.set('otp');
          this.toast.info('Verification code sent', `Check ${challenge.destination} for your 6-digit code.`);
        },
        error: (err: unknown) => {
          const error = toApiError(err);
          if (error.status === 409) {
            // Email or mobile already registered: fix it on the details form.
            this.step.set('details');
            applyServerErrors(this.form, error);
          }
          if (this.step() === 'otp') {
            this.otpError.set(error.detail);
          } else {
            this.errorMessage.set(error.detail);
          }
        },
      });
  }

  /** Step 2: check the code. */
  verify(): void {
    const challenge = this.challenge();
    if (!challenge || this.verifying()) {
      return;
    }
    if (this.otp.invalid) {
      this.otp.markAsTouched();
      this.otpError.set('Enter the 6-digit code from the email.');
      return;
    }
    this.verifying.set(true);
    this.otpError.set('');
    this.auth
      .verifyRegistrationOtp({ verificationId: challenge.verificationId, code: this.otp.value })
      .pipe(finalize(() => this.verifying.set(false)))
      .subscribe({
        next: (user) => {
          this.toast.success('Account created!', `Welcome to MomCravings, ${user.fullName.split(' ')[0]}. Please log in to continue.`);
          const queryParams: Record<string, string> = { email: user.email, registered: 'true' };
          const returnUrl = this.returnUrl();
          if (returnUrl) {
            queryParams['returnUrl'] = returnUrl;
          }
          void this.router.navigate(['/login'], { queryParams });
        },
        error: (err: unknown) => this.onVerifyError(toApiError(err)),
      });
  }

  private onVerifyError(error: ApiError): void {
    if (error.status === 410) {
      // Third wrong code, or the code expired: the API discarded the signup.
      this.startOver(error.detail);
    } else if (error.status === 409) {
      this.step.set('details');
      applyServerErrors(this.form, error);
      this.errorMessage.set(error.detail);
    } else if (error.status === 400 && error.attemptsLeft !== undefined) {
      this.attemptsLeft.set(error.attemptsLeft);
      this.otpError.set(error.detail);
      this.otp.reset();
    } else {
      this.otpError.set(error.detail);
    }
  }

  /** Back to the details form, keeping what was typed (e.g. to fix a mistyped email). */
  editDetails(): void {
    this.step.set('details');
    this.otpError.set('');
  }

  /** Clears everything and shows why. */
  private startOver(reason: string): void {
    this.form.reset();
    this.otp.reset();
    this.challenge.set(null);
    this.attemptsLeft.set(0);
    this.otpError.set('');
    this.step.set('details');
    this.errorMessage.set(reason);
  }

  protected countdown(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  /** Keeps only digits in the code box (paste-friendly). */
  protected onOtpInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 6);
    if (value !== this.otp.value) {
      this.otp.setValue(value);
    }
    if (value.length === 6) {
      this.otpError.set('');
    }
  }
}
