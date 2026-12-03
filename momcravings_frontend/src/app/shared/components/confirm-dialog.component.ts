import { Component, inject } from '@angular/core';
import { ConfirmService } from '../../core/services/confirm.service';
import { ModalComponent } from './modal.component';

@Component({
  selector: 'app-confirm-dialog',
  imports: [ModalComponent],
  template: `
    @let s = confirm.state();
    <app-modal [open]="!!s" [title]="s?.title ?? ''" size="sm" (closed)="confirm.close(false)">
      @if (s) {
        <div class="confirm">
          <span class="confirm__icon confirm__icon--{{ s.tone }}"><i class="bi {{ s.icon }}"></i></span>
          <p>{{ s.message }}</p>
        </div>
      }
      @if (s) {
        <div modal-footer>
          <button type="button" class="btn btn-light" (click)="confirm.close(false)">{{ s.cancelText }}</button>
          <button type="button" class="btn" [class.btn-danger]="s.tone === 'danger'" [class.btn-primary]="s.tone !== 'danger'" (click)="confirm.close(true)">
            {{ s.confirmText }}
          </button>
        </div>
      }
    </app-modal>
  `,
  styles: `
    .confirm { display: flex; gap: 14px; align-items: flex-start; }
    .confirm p { margin: 6px 0 0; color: var(--mc-muted); }
    .confirm__icon { flex-shrink: 0; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 1.2rem; }
    .confirm__icon--primary { background: var(--mc-primary-soft); color: var(--mc-primary-dark); }
    .confirm__icon--danger { background: var(--mc-danger-soft); color: var(--mc-danger); }
  `,
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);
}
