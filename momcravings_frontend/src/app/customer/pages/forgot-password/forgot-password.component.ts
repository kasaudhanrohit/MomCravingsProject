import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { SettingsService } from '../../../core/services/settings.service';
import { toApiError } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { LogoComponent } from '../../../shared/components/logo.component';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, LoaderComponent, LogoComponent],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['../login/login.component.scss', './forgot-password.component.scss'],
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthService);
  protected readonly settings = inject(SettingsService);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  /** The API's answer. It is the same whether or not the email is registered. */
  protected readonly sentMessage = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set('');
    this.auth
      .forgotPassword(this.form.getRawValue().email.trim())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (message) => this.sentMessage.set(message),
        error: (err: unknown) => this.errorMessage.set(toApiError(err).detail),
      });
  }

  tryAgain(): void {
    this.sentMessage.set('');
    this.form.reset();
  }
}
