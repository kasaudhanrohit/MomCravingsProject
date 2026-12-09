import { Component, effect, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Address, User } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { toApiError } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PINCODE_PATTERN, applyServerErrors } from '../../../shared/form-errors';

const LABELS = ['Home', 'Work', 'Other'];

/** Add or edit one of the signed-in user's saved addresses. Saves through AuthService. */
@Component({
  selector: 'app-address-dialog',
  imports: [ReactiveFormsModule, ModalComponent, LoaderComponent],
  templateUrl: './address-dialog.component.html',
  styles: `
    .labels { display: flex; gap: 8px; flex-wrap: wrap; }
    .labels .btn.is-active { background: var(--mc-primary-soft); border-color: var(--mc-primary); color: var(--mc-primary-dark); }
    .alert { display: flex; gap: 8px; align-items: center; padding: 10px 14px; border-radius: 10px; background: var(--mc-danger-soft); color: var(--mc-danger); font-size: 0.9rem; margin-bottom: 16px; }
  `,
})
export class AddressDialogComponent {
  private readonly auth = inject(AuthService);

  readonly open = input(false);
  /** The address to edit; null to add a new one. */
  readonly address = input<Address | null>(null);
  readonly saved = output<{ user: User; address: Address }>();
  readonly closed = output<void>();

  protected readonly labels = LABELS;
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['Home', [Validators.required, Validators.maxLength(40)]],
    line1: ['', [Validators.required, Validators.maxLength(200)]],
    line2: ['', Validators.maxLength(200)],
    landmark: ['', Validators.maxLength(200)],
    city: ['Noida', [Validators.required, Validators.maxLength(80)]],
    state: ['Uttar Pradesh', [Validators.required, Validators.maxLength(80)]],
    pincode: ['', [Validators.required, Validators.pattern(PINCODE_PATTERN)]],
    isDefault: [false],
  });

  constructor() {
    // Refill the form each time the dialog opens.
    effect(() => {
      if (!this.open()) {
        return;
      }
      const a = this.address();
      const first = !this.auth.currentUser()?.addresses.length;
      this.errorMessage.set('');
      this.form.reset({
        label: a?.label ?? 'Home',
        line1: a?.line1 ?? '',
        line2: a?.line2 ?? '',
        landmark: a?.landmark ?? '',
        city: a?.city ?? 'Noida',
        state: a?.state ?? 'Uttar Pradesh',
        pincode: a?.pincode ?? '',
        isDefault: a?.isDefault ?? first,
      });
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const request: Address = {
      id: this.address()?.id ?? '',
      label: v.label.trim(),
      line1: v.line1.trim(),
      line2: v.line2.trim() || undefined,
      landmark: v.landmark.trim() || undefined,
      city: v.city.trim(),
      state: v.state.trim(),
      pincode: v.pincode,
      isDefault: v.isDefault,
    };
    const before = new Set(this.auth.currentUser()?.addresses.map((a) => a.id));
    this.saving.set(true);
    this.errorMessage.set('');
    this.auth
      .saveAddress(request)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (user) => {
          // The API assigns the id of a new address; find it as the one that wasn't there before.
          const address = request.id ? user.addresses.find((a) => a.id === request.id) : user.addresses.find((a) => !before.has(a.id));
          this.saved.emit({ user, address: address ?? user.addresses[user.addresses.length - 1] });
        },
        error: (err: unknown) => {
          const error = toApiError(err);
          if (!applyServerErrors(this.form, error)) {
            this.errorMessage.set(error.detail);
          }
        },
      });
  }
}
