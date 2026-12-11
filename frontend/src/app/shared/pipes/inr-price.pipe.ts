import { Pipe, PipeTransform } from '@angular/core';
import { formatInrPrice } from '../../core/utils/format';

/** Formats rupees the way property prices are quoted in India. */
@Pipe({ name: 'inrPrice' })
export class InrPricePipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatInrPrice(value);
  }
}
