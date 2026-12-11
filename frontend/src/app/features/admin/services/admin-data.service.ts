import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api.model';
import { PagedResult } from '../../../core/models/property.model';

export type EnquiryStatus = 'new' | 'contacted' | 'closed';

export const ENQUIRY_STATUSES: readonly { value: EnquiryStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' }
];

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  propertyId: string | null;
  propertyName: string;
  locationPreference: string;
  message: string;
  status: EnquiryStatus;
  /** Whether the notification email reached the mail server. */
  emailStatus?: 'pending' | 'sent' | 'failed' | 'off';
  createdAt: string;
}

export interface Dashboard {
  totals: {
    visits: number;
    propertyViews: number;
    enquiries: number;
    newEnquiries: number;
    properties: number;
    featured: number;
  };
  recentEnquiries: Enquiry[];
  propertyPerformance: { propertyId: string; name: string; slug: string; views: number; enquiries: number }[];
}

export interface EnquiryQuery {
  status: EnquiryStatus | '';
  search: string;
  page: number;
}

/** Enquiries and dashboard figures. Every call requires a signed-in admin. */
@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private readonly http = inject(HttpClient);

  dashboard(): Observable<Dashboard> {
    return this.http
      .get<ApiResponse<Dashboard>>(environment.apiUrl + '/analytics/dashboard')
      .pipe(map((response) => response.data));
  }

  enquiries(query: EnquiryQuery): Observable<PagedResult<Enquiry>> {
    let params = new HttpParams().set('page', query.page);
    if (query.status) params = params.set('status', query.status);
    if (query.search.trim()) params = params.set('q', query.search.trim());

    return this.http
      .get<ApiResponse<PagedResult<Enquiry>>>(environment.apiUrl + '/enquiries', { params })
      .pipe(map((response) => response.data));
  }

  setEnquiryStatus(id: string, status: EnquiryStatus): Observable<Enquiry> {
    return this.http
      .put<ApiResponse<{ enquiry: Enquiry }>>(environment.apiUrl + '/enquiries/' + id, { status })
      .pipe(map((response) => response.data.enquiry));
  }
}
