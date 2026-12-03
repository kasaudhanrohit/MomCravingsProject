import { Component, computed, input } from '@angular/core';
import { DietType } from '../../core/models';

/** FSSAI-style veg (green dot) / non-veg (brown triangle) mark. */
@Component({
  selector: 'app-diet-indicator',
  template: `
    <span class="diet" [class.diet--nonveg]="type() === 'NON_VEG'" [attr.title]="label()" role="img" [attr.aria-label]="label()">
      <span class="diet__mark"></span>
    </span>
    @if (showLabel()) {
      <span class="diet__text">{{ label() }}</span>
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem; font-weight: 600; }
    .diet { width: 16px; height: 16px; border: 1.6px solid #1f8a3b; border-radius: 3px; display: grid; place-items: center; background: #fff; flex-shrink: 0; }
    .diet__mark { width: 8px; height: 8px; border-radius: 50%; background: #1f8a3b; }
    .diet--nonveg { border-color: #8b3a1a; }
    .diet--nonveg .diet__mark { border-radius: 0; width: 0; height: 0; background: none; border-left: 5px solid transparent; border-right: 5px solid transparent; border-bottom: 8px solid #8b3a1a; }
    .diet__text { color: var(--mc-muted); }
  `,
})
export class DietIndicatorComponent {
  readonly type = input.required<DietType>();
  readonly showLabel = input(false);
  protected readonly label = computed(() => (this.type() === 'VEG' ? 'Vegetarian' : 'Non-Vegetarian'));
}
