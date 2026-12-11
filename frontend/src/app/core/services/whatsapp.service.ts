import { Injectable, computed, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { SITE } from '../config/site.config';
import { formatInrPrice } from '../utils/format';
import { SiteService } from './site.service';

export interface WhatsAppProperty {
  name: string;
  location: string;
  city: string;
  price: number;
}

/**
 * The one place WhatsApp links are built.
 *
 * The number is set once, as WHATSAPP_NUMBER in the server settings, and
 * reaches the website through the API. A value in the environment file is
 * used only as a fallback.
 */
@Injectable({ providedIn: 'root' })
export class WhatsAppService {
  private readonly site = inject(SiteService);

  private readonly number = computed(() =>
    String(this.site.whatsappNumber() || environment.whatsappNumber || '').replace(/\D/g, '')
  );

  /** False until a number has been configured. */
  readonly isConfigured = computed(() => /^\d{10,15}$/.test(this.number()));

  /** A link that opens WhatsApp with an enquiry about the property filled in. */
  propertyEnquiryUrl(property: WhatsAppProperty): string {
    return this.url(
      [
        'Hello ' + SITE.name + ',',
        '',
        'I am interested in:',
        '',
        'Property: ' + property.name,
        'Location: ' + property.location + ', ' + property.city,
        'Price: ' + formatInrPrice(property.price),
        '',
        'Please share more details.'
      ].join('\n')
    );
  }

  /** A link that opens WhatsApp with a general greeting. */
  generalEnquiryUrl(): string {
    return this.url('Hello ' + SITE.name + ',\n\nI would like to know more about your properties.');
  }

  /**
   * A tel: link to the same number, which opens the phone's dialer with the
   * full international number filled in. The stored number already carries
   * its country code (wa.me requires it), so only the "+" is added.
   */
  readonly callUrl = computed(() => (this.isConfigured() ? 'tel:+' + this.number() : ''));

  /** Reads the number when called, so links update once it has loaded. */
  private url(message: string): string {
    if (!this.isConfigured()) return '';
    return 'https://wa.me/' + this.number() + '?text=' + encodeURIComponent(message);
  }
}
