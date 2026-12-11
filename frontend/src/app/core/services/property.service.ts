import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BEDROOM_OPTIONS, PRICE_RANGES, PROPERTIES_PAGE_SIZE } from '../config/property-options';
import { ApiResponse } from '../models/api.model';
import { PagedResult, Property, PropertyQuery, PropertySummary } from '../models/property.model';

/** Reads property data for the public site. */
@Injectable({ providedIn: 'root' })
export class PropertyService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl + '/properties';

  list(query: PropertyQuery): Observable<PagedResult<PropertySummary>> {
    return this.http
      .get<ApiResponse<PagedResult<PropertySummary>>>(this.base, { params: this.toParams(query) })
      .pipe(map((response) => response.data));
  }

  featured(): Observable<readonly PropertySummary[]> {
    return this.items(this.base + '/featured');
  }

  /** Distinct localities, for the location filter. */
  locations(): Observable<readonly string[]> {
    return this.http
      .get<ApiResponse<{ items: string[] }>>(this.base + '/locations')
      .pipe(map((response) => response.data.items));
  }

  bySlug(slug: string): Observable<Property> {
    return this.http
      .get<ApiResponse<{ property: Property }>>(this.base + '/' + encodeURIComponent(slug))
      .pipe(map((response) => response.data.property));
  }

  similar(slug: string): Observable<readonly PropertySummary[]> {
    return this.items(this.base + '/' + encodeURIComponent(slug) + '/similar');
  }

  private items(url: string): Observable<readonly PropertySummary[]> {
    return this.http
      .get<ApiResponse<{ items: PropertySummary[] }>>(url)
      .pipe(map((response) => response.data.items));
  }

  private toParams(query: PropertyQuery): HttpParams {
    const values: Record<string, string | number> = {
      page: query.page,
      limit: PROPERTIES_PAGE_SIZE,
      sort: query.sort
    };

    if (query.search.trim()) values['q'] = query.search.trim();
    if (query.location) values['location'] = query.location;
    if (query.propertyType) values['type'] = query.propertyType;
    if (query.status) values['status'] = query.status;

    const range = PRICE_RANGES.find((candidate) => candidate.key === query.priceRange);
    if (range?.min !== undefined) values['minPrice'] = range.min;
    if (range?.max !== undefined) values['maxPrice'] = range.max;

    if (query.bedrooms !== null) {
      const highest = BEDROOM_OPTIONS[BEDROOM_OPTIONS.length - 1];
      values[query.bedrooms >= highest ? 'bedsMin' : 'beds'] = query.bedrooms;
    }

    return new HttpParams({ fromObject: values });
  }
}
