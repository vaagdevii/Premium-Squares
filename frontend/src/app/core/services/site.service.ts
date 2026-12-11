import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { EMPTY_SITE, SiteContent } from '../models/site.model';

/**
 * Site content managed in the admin portal: the founder, the partners and
 * public settings such as the WhatsApp number. Loaded once for the visit.
 */
@Injectable({ providedIn: 'root' })
export class SiteService {
  private readonly http = inject(HttpClient);

  private readonly content = signal<SiteContent>(EMPTY_SITE);
  private requested = false;

  readonly founder = computed(() => this.content().founder);
  readonly partners = computed(() => this.content().partners);
  readonly whatsappNumber = computed(() => this.content().whatsappNumber);

  readonly hasFounder = computed(() => {
    const founder = this.founder();
    return Boolean(founder.name || founder.message);
  });
  readonly hasPartners = computed(() => this.partners().length > 0);

  /** Safe to call from several places; the request is made only once. */
  load(): void {
    if (this.requested) return;
    this.requested = true;

    this.http
      .get<ApiResponse<SiteContent>>(environment.apiUrl + '/site')
      .pipe(
        map((response) => response.data),
        // The pages work without this content; its sections are left out.
        catchError(() => {
          this.requested = false;
          return of(EMPTY_SITE);
        })
      )
      .subscribe((content) => this.content.set(content));
  }

  /** Lets the admin portal show a change on the website straight away. */
  set(content: SiteContent): void {
    this.content.set(content);
  }
}
