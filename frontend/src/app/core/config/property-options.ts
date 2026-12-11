import { PropertySort, PropertyStatus, PropertyType } from '../models/property.model';

/** Filter options live here so they can be changed in one place. */

export const PROPERTY_TYPES: readonly PropertyType[] = ['Apartment', 'Villa', 'Plot', 'Commercial'];

export const PROPERTY_STATUSES: readonly PropertyStatus[] = ['Available', 'Under Construction', 'Sold'];

export interface PriceRange {
  key: string;
  label: string;
  /** Inclusive lower bound in rupees. */
  min?: number;
  /** Exclusive upper bound in rupees. */
  max?: number;
}

const CRORE = 10_000_000;

export const PRICE_RANGES: readonly PriceRange[] = [
  { key: 'under-1cr', label: 'Under ₹1 Crore', max: CRORE },
  { key: '1cr-2cr', label: '₹1 – 2 Crore', min: CRORE, max: 2 * CRORE },
  { key: '2cr-3cr', label: '₹2 – 3 Crore', min: 2 * CRORE, max: 3 * CRORE },
  { key: 'above-3cr', label: 'Above ₹3 Crore', min: 3 * CRORE }
];

/** The last value is treated as "this many or more". */
export const BEDROOM_OPTIONS: readonly number[] = [1, 2, 3, 4];

export const SORT_OPTIONS: readonly { value: PropertySort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' }
];

export const PROPERTIES_PAGE_SIZE = 9;
