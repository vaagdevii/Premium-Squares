import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, map, switchMap } from 'rxjs';
import { prepareImage } from '../../../core/utils/prepare-image';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api.model';
import {
  PagedResult,
  Property,
  PropertyImage,
  PropertyInput,
  PropertySummary
} from '../../../core/models/property.model';

export interface AdminPropertyQuery {
  search: string;
  page: number;
}

const ADMIN_PAGE_SIZE = 12;

/** Property management calls. Every one requires a signed-in admin. */
@Injectable({ providedIn: 'root' })
export class AdminPropertyService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl + '/properties';

  list(query: AdminPropertyQuery): Observable<PagedResult<PropertySummary>> {
    let params = new HttpParams().set('page', query.page).set('limit', ADMIN_PAGE_SIZE);
    if (query.search.trim()) params = params.set('q', query.search.trim());

    return this.http
      .get<ApiResponse<PagedResult<PropertySummary>>>(this.base, { params })
      .pipe(map((response) => response.data));
  }

  featured(): Observable<PropertySummary[]> {
    return this.http
      .get<ApiResponse<{ items: PropertySummary[] }>>(this.base + '/featured')
      .pipe(map((response) => response.data.items));
  }

  byId(id: string): Observable<Property> {
    return this.http
      .get<ApiResponse<{ property: Property }>>(this.base + '/id/' + id)
      .pipe(map((response) => response.data.property));
  }

  create(input: PropertyInput): Observable<Property> {
    return this.http
      .post<ApiResponse<{ property: Property }>>(this.base, input)
      .pipe(map((response) => response.data.property));
  }

  update(id: string, input: Partial<PropertyInput>): Observable<Property> {
    return this.http
      .put<ApiResponse<{ property: Property }>>(this.base + '/' + id, input)
      .pipe(map((response) => response.data.property));
  }

  remove(id: string): Observable<void> {
    return this.http.delete<ApiResponse<unknown>>(this.base + '/' + id).pipe(map(() => undefined));
  }

  reorderFeatured(ids: string[]): Observable<PropertySummary[]> {
    return this.http
      .put<ApiResponse<{ items: PropertySummary[] }>>(this.base + '/featured/order', { ids })
      .pipe(map((response) => response.data.items));
  }

  /**
   * Uploads one image. Large photos are shrunk in the browser first, and
   * each image travels in its own request, so no request is too big for
   * the hosting platform.
   */
  uploadImage(file: File): Observable<PropertyImage> {
    return from(prepareImage(file)).pipe(
      switchMap((prepared) => {
        const form = new FormData();
        form.append('images', prepared, prepared.name);
        return this.http.post<ApiResponse<{ images: PropertyImage[] }>>(environment.apiUrl + '/uploads/images', form);
      }),
      map((response) => response.data.images[0])
    );
  }
}
