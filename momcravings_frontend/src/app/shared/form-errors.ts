import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ApiError } from '../core/models';

/** Indian 10-digit mobile number; same rule as the API (Patterns.MOBILE). */
export const MOBILE_PATTERN = /^[6-9]\d{9}$/;
export const PINCODE_PATTERN = /^[1-9]\d{5}$/;
/** The API's password rule: 8 to 72 characters (BCrypt uses the first 72 bytes). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

/**
 * Shows the API's per-field messages (ApiError.errors) on the matching form controls as a `server`
 * error. Returns true if at least one field was marked, so the caller can skip a generic banner.
 */
export function applyServerErrors(form: FormGroup, error: ApiError): boolean {
  let marked = false;
  for (const [field, message] of Object.entries(error.errors ?? {})) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...control.errors, server: message });
      control.markAsTouched();
      marked = true;
    }
  }
  return marked;
}

/** Group validator: `confirmKey` must equal `key`. Puts a `mismatch` error on the confirm control. */
export function matchValidator(key: string, confirmKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const confirm = group.get(confirmKey);
    if (!confirm) {
      return null;
    }
    const mismatch = !!confirm.value && group.get(key)?.value !== confirm.value;
    const { mismatch: _, ...others } = confirm.errors ?? {};
    confirm.setErrors(mismatch ? { ...others, mismatch: true } : Object.keys(others).length ? others : null);
    return null;
  };
}
