import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { calculateEmi } from '../../../core/utils/emi';
import { formatRupees } from '../../../core/utils/format';

type FieldName = 'price' | 'downPayment' | 'annualRate' | 'years';

const DEFAULT_DOWN_PAYMENT_SHARE = 0.2;
const DEFAULT_RATE = 8.5;
const DEFAULT_YEARS = 20;
const MAX_RATE = 30;
const MAX_YEARS = 30;

/** Estimates loan repayments. Runs entirely in the browser. */
@Component({
  selector: 'app-emi-calculator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './emi-calculator.component.html',
  styleUrl: './emi-calculator.component.scss'
})
export class EmiCalculatorComponent {
  /** The property's price, used as the starting value. */
  readonly price = input(0);

  protected readonly maxRate = MAX_RATE;
  protected readonly maxYears = MAX_YEARS;

  protected readonly form = inject(NonNullableFormBuilder).group({
    price: [0, [Validators.required, Validators.min(1)]],
    downPayment: [0, [Validators.required, Validators.min(0)]],
    annualRate: [DEFAULT_RATE, [Validators.required, Validators.min(0), Validators.max(MAX_RATE)]],
    years: [DEFAULT_YEARS, [Validators.required, Validators.min(1), Validators.max(MAX_YEARS)]]
  });

  private readonly values = toSignal(this.form.valueChanges.pipe(startWith(this.form.getRawValue())), {
    initialValue: this.form.getRawValue()
  });

  /** The first problem with the inputs, or an empty string. */
  protected readonly problem = computed(() => {
    const { price, downPayment, annualRate, years } = this.numbers();
    if (!(price > 0)) return 'Enter the property price.';
    if (!(downPayment >= 0)) return 'Enter the down payment, or 0 if there is none.';
    if (downPayment >= price) return 'The down payment must be less than the property price.';
    if (!(annualRate >= 0 && annualRate <= MAX_RATE)) return 'Enter an interest rate between 0 and ' + MAX_RATE + '%.';
    if (!(years >= 1 && years <= MAX_YEARS)) return 'Enter a tenure between 1 and ' + MAX_YEARS + ' years.';
    return '';
  });

  protected readonly result = computed(() => {
    if (this.problem()) return null;
    const emi = calculateEmi(this.numbers());
    if (!emi) return null;
    return {
      monthlyEmi: formatRupees(emi.monthlyEmi),
      loanAmount: formatRupees(emi.loanAmount),
      totalInterest: formatRupees(emi.totalInterest),
      totalPayable: formatRupees(emi.totalPayable),
      // Share of the total repayment that is interest, for the bar.
      interestShare: emi.totalPayable > 0 ? Math.round((emi.totalInterest / emi.totalPayable) * 100) : 0
    };
  });

  constructor() {
    // Start from the property's own price whenever it changes.
    effect(() => {
      const price = Math.max(0, Math.round(this.price()));
      this.form.patchValue({ price, downPayment: Math.round(price * DEFAULT_DOWN_PAYMENT_SHARE) });
    });
  }

  protected invalid(name: FieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.dirty || control.touched);
  }

  /** Empty inputs arrive as null; treat them as not-a-number. */
  private numbers(): { price: number; downPayment: number; annualRate: number; years: number } {
    const value = this.values();
    const number = (input: number | null | undefined) => (typeof input === 'number' ? input : Number.NaN);
    return {
      price: number(value.price),
      downPayment: number(value.downPayment),
      annualRate: number(value.annualRate),
      years: number(value.years)
    };
  }
}
