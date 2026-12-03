import { Component, inject } from '@angular/core';
import { ToastKind, ToastService } from '../../core/services/toast.service';

const ICONS: Record<ToastKind, string> = {
  success: 'bi-check-circle-fill',
  error: 'bi-x-octagon-fill',
  info: 'bi-info-circle-fill',
  warning: 'bi-exclamation-triangle-fill',
};

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast toast--{{ t.kind }}" role="status">
          <i class="bi {{ icons[t.kind] }} toast__icon"></i>
          <div class="toast__body">
            <strong>{{ t.title }}</strong>
            @if (t.message) {
              <p>{{ t.message }}</p>
            }
          </div>
          <button type="button" class="toast__close" (click)="toast.dismiss(t.id)" aria-label="Dismiss notification">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts { position: fixed; z-index: 1100; right: 16px; bottom: 16px; left: 16px; display: flex; flex-direction: column; gap: 10px; align-items: flex-end; pointer-events: none; }
    .toast { pointer-events: auto; width: 100%; max-width: 380px; display: flex; gap: 12px; align-items: flex-start; padding: 14px 14px 14px 16px; background: #fff; border-radius: 14px; box-shadow: var(--mc-shadow-lg); border-left: 4px solid var(--tone); animation: slide-in 0.2s ease-out; }
    .toast--success { --tone: var(--mc-accent); }
    .toast--error { --tone: var(--mc-danger); }
    .toast--info { --tone: var(--mc-info); }
    .toast--warning { --tone: var(--mc-warning); }
    .toast__icon { color: var(--tone); font-size: 1.2rem; line-height: 1.4; }
    .toast__body { flex: 1; font-size: 0.9rem; }
    .toast__body p { margin: 2px 0 0; color: var(--mc-muted); }
    .toast__close { border: 0; background: none; cursor: pointer; color: var(--mc-muted); padding: 2px; }
    @keyframes slide-in { from { opacity: 0; transform: translateY(8px); } }
  `,
})
export class ToastContainerComponent {
  protected readonly toast = inject(ToastService);
  protected readonly icons = ICONS;
}
