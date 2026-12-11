import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, map, switchMap } from 'rxjs';
import { prepareImage } from '../../../core/utils/prepare-image';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api.model';
import { Founder, Partner, SiteContent, StoredImage } from '../../../core/models/site.model';

export interface MailStatus {
  enabled: boolean;
  /** The Gmail address emails are sent from. Empty when not set up. */
  gmailUser: string;
  from: string;
  inbox: string[];
}

export interface MailSettingsInput {
  gmailUser: string;
  /** Leave empty to keep the app password already saved. */
  appPassword: string;
  inbox: string[];
}

/** Site content management. Every write requires a signed-in admin. */
@Injectable({ providedIn: 'root' })
export class AdminSiteService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl + '/site';

  get(): Observable<SiteContent> {
    return this.http.get<ApiResponse<SiteContent>>(this.base).pipe(map((response) => response.data));
  }

  saveFounder(founder: Founder): Observable<SiteContent> {
    return this.http.put<ApiResponse<SiteContent>>(this.base + '/founder', founder).pipe(map((response) => response.data));
  }

  savePartners(partners: Partner[]): Observable<SiteContent> {
    return this.http
      .put<ApiResponse<SiteContent>>(this.base + '/partners', { partners })
      .pipe(map((response) => response.data));
  }

  mailStatus(): Observable<MailStatus> {
    return this.http.get<ApiResponse<MailStatus>>(this.base + '/mail').pipe(map((response) => response.data));
  }

  saveMail(settings: MailSettingsInput): Observable<MailStatus> {
    return this.http.put<ApiResponse<MailStatus>>(this.base + '/mail', settings).pipe(map((response) => response.data));
  }

  turnOffMail(): Observable<MailStatus> {
    return this.http.delete<ApiResponse<MailStatus>>(this.base + '/mail').pipe(map((response) => response.data));
  }

  sendTestEmail(): Observable<string> {
    return this.http.post<ApiResponse<unknown>>(this.base + '/mail/test', {}).pipe(map((response) => response.message));
  }

  /** Uploads one image to the site area of the image storage. */
  uploadImage(file: File): Observable<StoredImage> {
    return from(prepareImage(file)).pipe(
      switchMap((prepared) => {
        const form = new FormData();
        form.append('images', prepared, prepared.name);
        return this.http.post<ApiResponse<{ images: StoredImage[] }>>(environment.apiUrl + '/uploads/images?area=site', form);
      }),
      map((response) => ({ url: response.data.images[0].url, publicId: response.data.images[0].publicId })));
  }
}
