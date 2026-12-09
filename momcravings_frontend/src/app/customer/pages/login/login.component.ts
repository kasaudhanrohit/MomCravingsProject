import { Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { toApiError } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { LogoComponent } from '../../../shared/components/logo.component';
import { environment } from '../../../../environments/environment';

interface DemoAccount {
  label: string;
  email: string;
  password: string;
  icon: string;
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, LoaderComponent, LogoComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** Bound from ?returnUrl= via withComponentInputBinding(). */
  readonly returnUrl = input<string | undefined>();
  /** Set by the registration page (?email=…&registered=true) after the account is verified. */
  readonly email = input<string | undefined>();
  readonly registered = input<string | undefined>();

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly showPassword = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  /** Mock-mode convenience only; hidden against the real API, where it would advertise credentials. */
  protected readonly showDemoAccounts = environment.useMockApi;
  protected readonly demoAccounts: DemoAccount[] = [
    { label: 'Customer', email: 'priya@example.com', password: 'Customer@123', icon: 'bi-person' },
    { label: 'Admin', email: 'admin@momcravings.in', password: 'Admin@123', icon: 'bi-shield-lock' },
  ];

  ngOnInit(): void {
    const email = this.email();
    if (email) {
      this.form.controls.email.setValue(email);
    }
  }

  fillDemo(account: DemoAccount): void {
    this.form.setValue({ email: account.email, password: account.password });
    this.errorMessage.set('');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set('');
    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (user) => {
          this.toast.success(`Welcome back, ${user.fullName.split(' ')[0]}!`);
          void this.router.navigateByUrl(this.auth.homeFor(user, this.returnUrl()));
        },
        error: (err: unknown) => this.errorMessage.set(toApiError(err).detail),
      });
  }
}
