import { Directive, ElementRef, inject, output } from '@angular/core';

/** Emits when a click lands outside the host element (used to close dropdowns). */
@Directive({
  selector: '[appClickOutside]',
  host: { '(document:click)': 'onDocumentClick($event)' },
})
export class ClickOutsideDirective {
  readonly appClickOutside = output<void>();
  private readonly el = inject(ElementRef<HTMLElement>);

  onDocumentClick(event: MouseEvent): void {
    if (!this.el.nativeElement.contains(event.target as Node)) {
      this.appClickOutside.emit();
    }
  }
}
