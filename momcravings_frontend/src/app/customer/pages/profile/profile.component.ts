import { Component, computed, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ACCOUNT_NAV } from '../../../core/constants';
import { Address } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { toApiError } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { MOBILE_PATTERN, PASSWORD_MAX, PASSWORD_MIN, applyServerErrors, matchValidator } from '../../../shared/form-errors';
import { AddressDialogComponent } from '../../components/address-dialog/address-dialog.component';

/** Same limit as the API (AccountService.saveAddress). */
const MAX_ADDRESSES = 10;

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, LoaderComponent, AddressDialogComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  protected readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly accountNav = ACCOUNT_NAV.filter((l) => l.path !== '/profile');
  protected readonly user = this.auth.currentUser;
  protected readonly passwordMin = PASSWORD_MIN;
  protected readonly maxAddresses = MAX_ADDRESSES;
  protected readonly memberSince = computed(() => {
    const created = this.user()?.createdAt;
    return created ? new Date(created).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '';
  });

  // ---- Personal details ----
  protected readonly savingProfile = signal(false);
  protected readonly profileForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    mobile: ['', [Validators.required, Validators.pattern(MOBILE_PATTERN)]],
  });

  // ---- Password ----
  protected readonly savingPassword = signal(false);
  protected readonly showPasswords = signal(false);
  protected readonly passwordForm = this.fb.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(PASSWORD_MIN), Validators.maxLength(PASSWORD_MAX)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: matchValidator('newPassword', 'confirmPassword') },
  );

  // ---- Addresses ----
  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<Address | null>(null);
  /** Id of the address being deleted or made default. */
  protected readonly busyAddress = signal<string | null>(null);

  constructor() {
    // Fill the details form from the session, and again when it changes elsewhere (e.g. revalidation),
    // unless the user is in the middle of editing.
    effect(() => {
      const u = this.user();
      if (u && this.profileForm.pristine) {
        this.profileForm.reset({ fullName: u.fullName, mobile: u.mobile });
      }
    });
    // Pick up profile edits made elsewhere since the session started.
    this.auth.revalidate();
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    const { fullName, mobile } = this.profileForm.getRawValue();
    this.savingProfile.set(true);
    this.auth
      .updateProfile({ fullName: fullName.trim(), mobile })
      .pipe(finalize(() => this.savingProfile.set(false)))
      .subscribe({
        next: (u) => {
          this.profileForm.reset({ fullName: u.fullName, mobile: u.mobile });
          this.toast.success('Profile updated');
        },
        error: (err: unknown) => {
          const error = toApiError(err);
          if (!applyServerErrors(this.profileForm, error)) {
            this.toast.error('Profile not saved', error.detail);
          }
        },
      });
  }

  resetProfile(): void {
    const u = this.user();
    if (u) {
      this.profileForm.reset({ fullName: u.fullName, mobile: u.mobile });
    }
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.savingPassword.set(true);
    this.auth
      .changePassword({ currentPassword, newPassword })
      .pipe(finalize(() => this.savingPassword.set(false)))
      .subscribe({
        next: () => {
          this.passwordForm.reset();
          this.toast.success('Password changed', 'Use your new password next time you log in.');
        },
        error: (err: unknown) => {
          const error = toApiError(err);
          if (!applyServerErrors(this.passwordForm, error)) {
            this.toast.error('Password not changed', error.detail);
          }
        },
      });
  }

  addAddress(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  editAddress(address: Address): void {
    this.editing.set(address);
    this.dialogOpen.set(true);
  }

  onAddressSaved(): void {
    this.toast.success(this.editing() ? 'Address updated' : 'Address added');
    this.dialogOpen.set(false);
  }

  makeDefault(address: Address): void {
    this.busyAddress.set(address.id);
    this.auth
      .saveAddress({ ...address, isDefault: true })
      .pipe(finalize(() => this.busyAddress.set(null)))
      .subscribe({
        next: () => this.toast.success('Default address updated', `${address.label} is now your default address.`),
        error: (err: unknown) => this.toast.error('Not updated', toApiError(err).detail),
      });
  }

  async deleteAddress(address: Address): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete this address?',
      message: `${address.label}: ${address.line1}, ${address.city} will be removed from your saved addresses.`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.busyAddress.set(address.id);
    this.auth
      .deleteAddress(address.id)
      .pipe(finalize(() => this.busyAddress.set(null)))
      .subscribe({
        next: () => this.toast.info('Address deleted'),
        error: (err: unknown) => this.toast.error('Not deleted', toApiError(err).detail),
      });
  }
}
