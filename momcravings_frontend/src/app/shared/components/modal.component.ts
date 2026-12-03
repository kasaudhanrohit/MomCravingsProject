import { Component, input, output } from '@angular/core';

/** Accessible modal shell. Content is projected; footer actions go in [modal-footer]. */
@Component({
  selector: 'app-modal',
  host: { '(document:keydown.escape)': 'open() && closed.emit()' },
  template: `
    @if (open()) {
      <div class="backdrop" (click)="closeOnBackdrop() && closed.emit()"></div>
      <div class="modal modal--{{ size() }}" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <header class="modal__head">
          <h3>{{ title() }}</h3>
          <button type="button" class="btn btn-ghost btn-icon" (click)="closed.emit()" aria-label="Close dialog">
            <i class="bi bi-x-lg"></i>
          </button>
        </header>
        <div class="modal__body"><ng-content /></div>
        <footer class="modal__foot"><ng-content select="[modal-footer]" /></footer>
      </div>
    }
  `,
  styles: `
    .backdrop { position: fixed; inset: 0; background: rgba(41, 37, 36, 0.45); z-index: 1000; animation: fade 0.15s; }
    .modal { position: fixed; z-index: 1001; left: 50%; top: 50%; transform: translate(-50%, -50%); width: calc(100% - 32px); max-height: calc(100vh - 32px); display: flex; flex-direction: column; background: #fff; border-radius: var(--mc-radius-lg); box-shadow: var(--mc-shadow-lg); animation: pop 0.18s ease-out; }
    .modal--sm { max-width: 420px; }
    .modal--md { max-width: 600px; }
    .modal--lg { max-width: 880px; }
    .modal__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 20px; border-bottom: 1px solid var(--mc-border); }
    .modal__head h3 { margin: 0; font-size: 1.1rem; }
    .modal__body { padding: 20px; overflow-y: auto; }
    .modal__foot { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--mc-border); }
    .modal__foot:empty { display: none; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pop { from { opacity: 0; transform: translate(-50%, -48%); } }
  `,
})
export class ModalComponent {
  readonly open = input(false);
  readonly title = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly closeOnBackdrop = input(true);
  readonly closed = output<void>();
}
