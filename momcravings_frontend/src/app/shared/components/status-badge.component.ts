import { Component, computed, input } from '@angular/core';
import { ALL_STATUS_META, StatusMeta } from '../../core/constants';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge badge--{{ meta().tone }}"><i class="bi {{ meta().icon }}"></i>{{ meta().label }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  protected readonly meta = computed<StatusMeta>(
    () => ALL_STATUS_META[this.status()] ?? { label: this.status(), tone: 'muted', icon: 'bi-circle' },
  );
}
