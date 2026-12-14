import { Injectable, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Observable, catchError, of, tap, timeout } from 'rxjs';
import { SettingsApi } from '../api/settings.api';
import { SEED_SETTINGS } from '../data/settings.data';
import { BusinessSettings, PickupLocation } from '../models';
import { formatTime } from '../utils';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly api = inject(SettingsApi);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly _settings = signal<BusinessSettings>(SEED_SETTINGS);

  readonly settings = this._settings.asReadonly();
  readonly lunchWindow = computed(() => `${formatTime(this._settings().lunchFrom)} – ${formatTime(this._settings().lunchTo)}`);
  readonly dinnerWindow = computed(() => `${formatTime(this._settings().dinnerFrom)} – ${formatTime(this._settings().dinnerTo)}`);
  readonly telHref = computed(() => `tel:${this._settings().contactNumber.replace(/\s+/g, '')}`);
  readonly whatsappHref = computed(() => `https://wa.me/${this._settings().whatsappNumber.replace(/\D/g, '')}`);
  private readonly encodedAddress = computed(() => encodeURIComponent(this._settings().address));
  /** Google Maps search for the kitchen address. */
  readonly mapsHref = computed(() => `https://www.google.com/maps/search/?api=1&query=${this.encodedAddress()}`);
  /** Google Maps directions from the visitor's current location to the kitchen. */
  readonly directionsHref = computed(() => `https://www.google.com/maps/dir/?api=1&destination=${this.encodedAddress()}`);
  /** Keyless Google Maps embed; built only from the stored business address. */
  readonly mapEmbedUrl = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(`https://maps.google.com/maps?q=${this.encodedAddress()}&z=16&output=embed`),
  );

  /**
   * Called once at startup; falls back to seed defaults if loading fails or takes longer than
   * `maxWaitMs` (when given), so the splash screen can't stay up forever.
   */
  load(maxWaitMs?: number): Observable<BusinessSettings> {
    const request = this.api.get();
    return (maxWaitMs ? request.pipe(timeout(maxWaitMs)) : request).pipe(
      tap((s) => this._settings.set(s)),
      catchError(() => of(this._settings())),
    );
  }

  update(settings: BusinessSettings): Observable<BusinessSettings> {
    return this.api.update(settings).pipe(tap((s) => this._settings.set(s)));
  }

  pickupLocations(): Observable<PickupLocation[]> {
    return this.api.pickupLocations();
  }
}
