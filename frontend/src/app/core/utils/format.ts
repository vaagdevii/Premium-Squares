const CRORE = 10_000_000;
const LAKH = 100_000;

function trim(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, '');
}

/** Formats rupees the way property prices are quoted in India. */
export function formatInrPrice(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) {
    return 'Price on request';
  }
  if (value >= CRORE) return '₹' + trim(value / CRORE) + ' Crore';
  if (value >= LAKH) return '₹' + trim(value / LAKH) + ' Lakh';
  return '₹' + Math.round(value).toLocaleString('en-IN');
}

/** Whole rupees with Indian digit grouping, for example ₹1,25,00,000. */
export function formatRupees(value: number): string {
  return '₹' + Math.round(value).toLocaleString('en-IN');
}
