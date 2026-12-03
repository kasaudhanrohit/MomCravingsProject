import { Pipe, PipeTransform } from '@angular/core';
import { ALL_STATUS_META } from '../../core/constants';

/** OUT_FOR_DELIVERY -> "Out for Delivery". Falls back to title-casing unknown enums. */
@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    return (
      ALL_STATUS_META[value]?.label ??
      value
        .toLowerCase()
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    );
  }
}
