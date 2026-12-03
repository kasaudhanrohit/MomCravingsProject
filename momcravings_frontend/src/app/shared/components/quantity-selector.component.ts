import { Component, input, model } from '@angular/core';

@Component({
  selector: 'app-quantity-selector',
  template: `
    <div class="qty" [class.qty--sm]="size() === 'sm'" role="group" [attr.aria-label]="'Quantity for ' + label()">
      <button type="button" (click)="step(-1)" [disabled]="disabled() || value() <= min()" aria-label="Decrease quantity"><i class="bi bi-dash-lg"></i></button>
      <output aria-live="polite">{{ value() }}</output>
      <button type="button" (click)="step(1)" [disabled]="disabled() || value() >= max()" aria-label="Increase quantity"><i class="bi bi-plus-lg"></i></button>
    </div>
  `,
  styles: `
    .qty { display: inline-flex; align-items: center; border: 1.5px solid var(--mc-border); border-radius: 999px; background: #fff; overflow: hidden; }
    button { width: 40px; height: 40px; border: 0; background: none; cursor: pointer; color: var(--mc-primary-dark); display: grid; place-items: center; transition: background 0.15s; }
    button:hover:not(:disabled) { background: var(--mc-primary-soft); }
    button:disabled { color: #c9c2bb; cursor: not-allowed; }
    output { min-width: 28px; text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    .qty--sm button { width: 32px; height: 32px; }
  `,
})
export class QuantitySelectorComponent {
  readonly value = model(1);
  readonly min = input(1);
  readonly max = input(20);
  readonly disabled = input(false);
  readonly size = input<'md' | 'sm'>('md');
  readonly label = input('item');

  step(delta: number): void {
    const next = Math.min(this.max(), Math.max(this.min(), this.value() + delta));
    this.value.set(next);
  }
}
