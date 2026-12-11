export type PropertyType = 'Apartment' | 'Villa' | 'Plot' | 'Commercial';

export type PropertyStatus = 'Available' | 'Under Construction' | 'Sold';

export type PropertySort = 'newest' | 'price-asc' | 'price-desc';

/** The fields a property card needs. */
export interface PropertySummary {
  id: string;
  slug: string;
  name: string;
  location: string;
  city: string;
  /** Price in rupees. */
  price: number;
  propertyType: PropertyType;
  status: PropertyStatus;
  bedrooms: number | null;
  bathrooms: number | null;
  /** Area in square feet. */
  area: number;
  coverImage: string;
  featured: boolean;
  /** True for demonstration data that is not a real listing. */
  isSample: boolean;
}

export interface PropertyImage {
  url: string;
  /** Identifies the stored file so it can be deleted. Empty for pasted links. */
  publicId: string;
  alt: string;
}

export interface Property extends PropertySummary {
  state: string;
  description: string;
  amenities: string[];
  features: string[];
  images: PropertyImage[];
  mapUrl: string;
  createdAt: string;
  updatedAt: string;
}

/** What the admin form sends when creating or editing a property. */
export type PropertyInput = Omit<Property, 'id' | 'slug' | 'isSample' | 'createdAt' | 'updatedAt'>;

/** Filters for the listing. Empty strings and nulls mean "no filter". */
export interface PropertyQuery {
  search: string;
  location: string;
  propertyType: PropertyType | '';
  status: PropertyStatus | '';
  /** Key of an entry in PRICE_RANGES. */
  priceRange: string;
  /** Exact bedroom count; the highest option means "that many or more". */
  bedrooms: number | null;
  sort: PropertySort;
  page: number;
}

export interface PagedResult<T> {
  items: readonly T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
