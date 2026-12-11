import { ParamMap, Params } from '@angular/router';
import {
  BEDROOM_OPTIONS,
  PRICE_RANGES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  SORT_OPTIONS
} from '../../core/config/property-options';
import { PropertyQuery, PropertySort, PropertyStatus, PropertyType } from '../../core/models/property.model';

/**
 * The listing keeps its filters in the URL, so a filtered view can be
 * bookmarked, shared and rendered on the server.
 */

export const DEFAULT_QUERY: PropertyQuery = {
  search: '',
  location: '',
  propertyType: '',
  status: '',
  priceRange: '',
  bedrooms: null,
  sort: 'newest',
  page: 1
};

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | '' {
  return allowed.includes(value as T) ? (value as T) : '';
}

/** Reads a query from the URL, discarding anything unrecognised. */
export function queryFromParams(params: ParamMap): PropertyQuery {
  const bedrooms = Number(params.get('beds'));
  const page = Number(params.get('page'));
  const sort = oneOf<PropertySort>(params.get('sort'), SORT_OPTIONS.map((option) => option.value));

  return {
    search: (params.get('q') ?? '').slice(0, 80),
    location: (params.get('location') ?? '').slice(0, 80),
    propertyType: oneOf<PropertyType>(params.get('type'), PROPERTY_TYPES),
    status: oneOf<PropertyStatus>(params.get('status'), PROPERTY_STATUSES),
    priceRange: oneOf(params.get('price'), PRICE_RANGES.map((range) => range.key)),
    bedrooms: BEDROOM_OPTIONS.includes(bedrooms) ? bedrooms : null,
    sort: sort || DEFAULT_QUERY.sort,
    page: Number.isInteger(page) && page > 0 ? page : 1
  };
}

/** Writes a query to URL params, omitting defaults to keep links short. */
export function paramsFromQuery(query: PropertyQuery): Params {
  return {
    q: query.search.trim() || null,
    location: query.location || null,
    type: query.propertyType || null,
    status: query.status || null,
    price: query.priceRange || null,
    beds: query.bedrooms ?? null,
    sort: query.sort === DEFAULT_QUERY.sort ? null : query.sort,
    page: query.page > 1 ? query.page : null
  };
}

export function countActiveFilters(query: PropertyQuery): number {
  return [query.search.trim(), query.location, query.propertyType, query.status, query.priceRange, query.bedrooms].filter(
    (value) => value !== '' && value !== null
  ).length;
}
