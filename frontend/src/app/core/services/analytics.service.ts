import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

type AnalyticsEvent = 'page_view' | 'property_view';

const SESSION_KEY = 'ps_session';

/**
 * Lightweight first-party analytics.
 *
 * Sends only the event type, the page path and, for a property, its id.
 * The session identifier is a random value kept for the browser tab's
 * lifetime; it is not linked to a person and no cookie is set. Visitors who
 * have asked not to be tracked are not counted.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  trackPageView(path: string): void {
    this.send('page_view', path, null);
  }

  trackPropertyView(path: string, propertyId: string): void {
    this.send('property_view', path, propertyId);
  }

  private send(eventType: AnalyticsEvent, path: string, propertyId: string | null): void {
    // Pages rendered on the server are counted when they reach a browser.
    if (!this.isBrowser || this.optedOut()) return;

    const body = { eventType, page: path.split(/[?#]/)[0], propertyId, sessionId: this.sessionId() };

    // Analytics must never affect the page, so failures are ignored.
    this.http.post(environment.apiUrl + '/analytics/track', body).subscribe({ error: () => undefined });
  }

  private optedOut(): boolean {
    return navigator.doNotTrack === '1' || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  }

  private sessionId(): string | undefined {
    try {
      let id = sessionStorage.getItem(SESSION_KEY);
      if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
        id = crypto.randomUUID().replace(/-/g, '');
        sessionStorage.setItem(SESSION_KEY, id);
      }
      return id;
    } catch {
      // Storage can be unavailable, for example in private browsing.
      return undefined;
    }
  }
}
