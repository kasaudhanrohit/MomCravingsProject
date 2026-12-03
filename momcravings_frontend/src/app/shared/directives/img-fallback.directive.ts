import { Directive, ElementRef, inject, input } from '@angular/core';

export const FOOD_PLACEHOLDER = 'images/food-placeholder.svg';

/** Swaps a broken <img> for a branded placeholder so the UI never shows a broken image icon. */
@Directive({
  selector: 'img[appImgFallback]',
  host: { '(error)': 'onError()', loading: 'lazy', decoding: 'async' },
})
export class ImgFallbackDirective {
  readonly appImgFallback = input<string>('');
  private readonly el = inject<ElementRef<HTMLImageElement>>(ElementRef);

  onError(): void {
    const img = this.el.nativeElement;
    const fallback = this.appImgFallback() || FOOD_PLACEHOLDER;
    if (!img.src.endsWith(fallback)) {
      img.src = fallback;
    }
  }
}
