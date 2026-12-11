export interface EmiInput {
  /** Property price in rupees. */
  price: number;
  /** Amount paid up front, in rupees. */
  downPayment: number;
  /** Annual interest rate, as a percentage. */
  annualRate: number;
  /** Loan tenure in years. */
  years: number;
}

export interface EmiResult {
  loanAmount: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayable: number;
}

/**
 * Standard reducing-balance EMI:
 *
 *   EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
 *
 * where P is the loan amount, r the monthly rate and n the number of
 * monthly instalments. Returns null when the inputs cannot produce a loan.
 */
export function calculateEmi(input: EmiInput): EmiResult | null {
  const { price, downPayment, annualRate, years } = input;
  const values = [price, downPayment, annualRate, years];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) return null;

  const loanAmount = price - downPayment;
  const months = Math.round(years * 12);
  if (loanAmount <= 0 || months <= 0) return null;

  const monthlyRate = annualRate / 12 / 100;

  // With no interest the loan is simply split evenly.
  const monthlyEmi =
    monthlyRate === 0
      ? loanAmount / months
      : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);

  const totalPayable = monthlyEmi * months;

  return {
    loanAmount,
    monthlyEmi,
    totalInterest: totalPayable - loanAmount,
    totalPayable
  };
}
