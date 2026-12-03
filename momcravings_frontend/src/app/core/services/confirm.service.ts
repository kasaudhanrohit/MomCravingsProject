import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'primary' | 'danger';
  icon?: string;
}

interface ConfirmState extends Required<ConfirmOptions> {
  resolve: (confirmed: boolean) => void;
}

/** Promise-based confirmation dialog rendered once by <app-confirm-dialog> in the root component. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly _state = signal<ConfirmState | null>(null);
  readonly state = this._state.asReadonly();

  confirm(options: ConfirmOptions): Promise<boolean> {
    this._state()?.resolve(false);
    return new Promise<boolean>((resolve) => {
      this._state.set({
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        tone: 'primary',
        icon: options.tone === 'danger' ? 'bi-exclamation-triangle' : 'bi-question-circle',
        ...options,
        resolve,
      });
    });
  }

  close(confirmed: boolean): void {
    const current = this._state();
    if (current) {
      this._state.set(null);
      current.resolve(confirmed);
    }
  }
}
