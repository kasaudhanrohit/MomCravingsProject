import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ContactMessage } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { ContactService } from '../../../core/services/contact.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { toApiError } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';

const MOBILE_PATTERN = /^[6-9]\d{9}$/;

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, PageHeaderComponent, LoaderComponent],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent {
  protected readonly settingsService = inject(SettingsService);
  protected readonly settings = this.settingsService.settings;
  private readonly contact = inject(ContactService);
  private readonly toast = inject(ToastService);
  private readonly user = inject(AuthService).currentUser();

  protected readonly sending = signal(false);
  protected readonly reference = signal('');
  protected readonly error = signal('');
  protected readonly subjects: { value: ContactMessage['subject']; label: string }[] = [
    { value: 'GENERAL', label: 'General enquiry' },
    { value: 'SUBSCRIPTION', label: 'Tiffin subscription' },
    { value: 'BULK_ORDER', label: 'Bulk / party order' },
    { value: 'FEEDBACK', label: 'Feedback' },
  ];

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [this.user?.fullName ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    email: [this.user?.email ?? '', [Validators.required, Validators.email]],
    mobile: [this.user?.mobile ?? '', [Validators.required, Validators.pattern(MOBILE_PATTERN)]],
    subject: ['GENERAL' as ContactMessage['subject'], Validators.required],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set('');
    this.contact
      .send(this.form.getRawValue())
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: ({ reference }) => {
          this.reference.set(reference);
          this.toast.success('Message sent', `We'll get back to you soon. Ref: ${reference}`);
          this.form.controls.message.reset();
        },
        error: (err: unknown) => this.error.set(toApiError(err).detail),
      });
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.touched && c.invalid;
  }
}
