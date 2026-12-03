import { Pipe, PipeTransform } from '@angular/core';
import { formatTime } from '../../core/utils';

/** "17:30" -> "5:30 PM" */
@Pipe({ name: 'time12' })
export class Time12Pipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? formatTime(value) : '';
  }
}
