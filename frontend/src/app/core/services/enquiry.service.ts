import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';

export interface EnquiryInput {
  name: string;
  phone: string;
  email: string;
  propertyId: string | null;
  locationPreference: string;
  message: string;
  /** Honeypot. Always empty for real visitors. */
  website: string;
}

@Injectable({ providedIn: 'root' })
export class EnquiryService {
  private readonly http = inject(HttpClient);

  /** Resolves with the confirmation message written by the API. */
  submit(input: EnquiryInput): Observable<string> {
    return this.http
      .post<ApiResponse<unknown>>(environment.apiUrl + '/enquiries', input)
      .pipe(map((response) => response.message));
  }
}
