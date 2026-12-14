import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BusinessSettings, PickupLocation, Weekday } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { toApiError } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { applyServerErrors } from '../../../shared/form-errors';

const WEEKDAYS: { id: Weekday; label: string }[] = [
  { id: 'MON', label: 'Mon' },
  { id: 'TUE', label: 'Tue' },
  { id: 'WED', label: 'Wed' },
  { id: 'THU', label: 'Thu' },
  { id: 'FRI', label: 'Fri' },
  { id: 'SAT', label: 'Sat' },
  { id: 'SUN', label: 'Sun' },
];

@Component({
  selector: 'app-admin-settings',
  imports: [ReactiveFormsModule, LoaderComponent],
  templateUrl: './settings.component.html',
})
export class AdminSettingsComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly weekdays = WEEKDAYS;
  protected readonly points = signal<PickupLocation[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly workingDays = signal<Weekday[]>([]);
  protected readonly pickupIds = signal<string[]>([]);

  protected readonly form = this.fb.group({
    businessName: ['', [Validators.required, Validators.maxLength(120)]],
    tagline: ['', Validators.maxLength(200)],
    logoUrl: ['', Validators.maxLength(500)],
    contactNumber: ['', [Validators.required, Validators.maxLength(20)]],
    whatsappNumber: ['', [Validators.required, Validators.maxLength(20)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    address: ['', [Validators.required, Validators.maxLength(500)]],
    lunchFrom: ['', Validators.required],
    lunchTo: ['', Validators.required],
    lunchCutoff: ['', Validators.required],
    dinnerFrom: ['', Validators.required],
    dinnerTo: ['', Validators.required],
    dinnerCutoff: ['', Validators.required],
    deliveryCharge: [0, [Validators.required, Validators.min(0), Validators.max(10000)]],
    freeDeliveryAbove: [0, [Validators.required, Validators.min(0), Validators.max(100000)]],
    minimumOrderAmount: [0, [Validators.required, Validators.min(0), Validators.max(100000)]],
  });

  constructor() {
    // Fresh copy from the API, not the one loaded at startup.
    this.settingsService.load().subscribe((s) => {
      this.fill(s);
      this.loading.set(false);
    });
    this.admin.pickupLocations().subscribe({ next: (p) => this.points.set(p), error: () => undefined });
  }

  protected toggleDay(day: Weekday): void {
    this.workingDays.update((days) => (days.includes(day) ? days.filter((d) => d !== day) : WEEKDAYS.map((w) => w.id).filter((d) => d === day || days.includes(d))));
    this.form.markAsDirty();
  }

  protected togglePoint(id: string): void {
    this.pickupIds.update((ids) => (ids.includes(id) ? ids.filter((p) => p !== id) : [...ids, id]));
    this.form.markAsDirty();
  }

  protected problem(): string | null {
    const v = this.form.getRawValue();
    if (!this.workingDays().length) {
      return 'Choose at least one working day.';
    }
    if (v.lunchTo <= v.lunchFrom || v.dinnerTo <= v.dinnerFrom) {
      return 'Each meal must end after it starts.';
    }
    if (v.lunchCutoff > v.lunchTo || v.dinnerCutoff > v.dinnerTo) {
      return "A meal's order cut-off must be before it ends.";
    }
    return null;
  }

  protected reset(): void {
    this.fill(this.settingsService.settings());
  }

  protected save(): void {
    if (this.form.invalid || this.problem()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const settings: BusinessSettings = {
      ...v,
      businessName: v.businessName.trim(),
      tagline: v.tagline.trim(),
      email: v.email.trim(),
      address: v.address.trim(),
      deliveryCharge: Number(v.deliveryCharge),
      freeDeliveryAbove: Number(v.freeDeliveryAbove),
      minimumOrderAmount: Number(v.minimumOrderAmount),
      workingDays: this.workingDays(),
      pickupLocationIds: this.pickupIds(),
    };
    this.saving.set(true);
    this.formError.set(null);
    this.settingsService.update(settings).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.fill(saved);
        this.toast.success('Settings saved', 'The website uses the new settings straight away.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const error = toApiError(err);
        if (!applyServerErrors(this.form, error)) {
          this.formError.set(error.detail);
        }
      },
    });
  }

  private fill(s: BusinessSettings): void {
    const { workingDays, pickupLocationIds, ...rest } = s;
    this.form.reset(rest);
    this.workingDays.set(workingDays);
    this.pickupIds.set(pickupLocationIds);
  }
}
