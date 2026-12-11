import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/services/seo.service';
import { WhatsAppService } from '../../core/services/whatsapp.service';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form/enquiry-form.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-contact-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, EnquiryFormComponent],
  template: `
    <app-page-header
      eyebrow="Get in touch"
      heading="Contact Us"
      lead="Tell us what you are looking for and we will be in touch."
    />

    <section class="contact" aria-label="Contact">
      <div class="container contact__grid">
        <div class="contact__intro">
          <h2>How we can help</h2>
          <ul>
            <li>Questions about a property you have seen</li>
            <li>Arranging a visit</li>
            <li>Finding something that suits your budget and location</li>
          </ul>

          @if (whatsappUrl()) {
            <a class="btn btn--whatsapp" [href]="whatsappUrl()" target="_blank" rel="noopener noreferrer">
              Message us on WhatsApp
              <span aria-hidden="true">↗</span>
              <span class="visually-hidden">(opens in a new tab)</span>
            </a>
          }

          <p class="contact__browse">
            Still looking? <a routerLink="/properties">Explore the properties</a>.
          </p>
        </div>

        <div class="contact__card">
          <h2>Send an enquiry</h2>
          <app-enquiry-form idPrefix="contact" [messageRequired]="true" />
        </div>
      </div>
    </section>
  `,
  styles: `
    .contact {
      padding-block: 32px var(--section-y);
    }

    .contact__grid {
      display: grid;
      gap: 32px;
    }

    h2 {
      margin-bottom: 14px;
      font-size: 1.25rem;
    }

    ul {
      display: grid;
      gap: 12px;
      margin-bottom: 28px;
      color: var(--muted);
    }

    li {
      position: relative;
      padding-left: 22px;
    }

    li::before {
      content: '';
      position: absolute;
      top: 0.7em;
      left: 0;
      width: 10px;
      height: 1px;
      background: var(--primary);
    }

    .btn--whatsapp {
      background: #128c4b;
      color: #ffffff;
    }

    .btn--whatsapp:hover {
      background: #0f7a41;
    }

    .contact__browse {
      margin-top: 24px;
      color: var(--muted);
    }

    .contact__browse a {
      color: var(--primary);
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    .contact__card {
      padding: 20px 18px;
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      background: var(--background);
    }

    @media (min-width: 768px) {
      .contact {
        padding-top: 48px;
      }

      h2 {
        margin-bottom: 18px;
        font-size: 1.375rem;
      }

      .contact__card {
        padding: 24px;
      }
    }

    @media (min-width: 900px) {
      .contact__grid {
        grid-template-columns: 1fr minmax(0, 480px);
        gap: 88px;
        align-items: start;
      }

      .contact__card {
        padding: 32px;
      }
    }
  `
})
export class ContactPageComponent implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly whatsapp = inject(WhatsAppService);
  protected readonly whatsappUrl = computed(() => this.whatsapp.generalEnquiryUrl());

  ngOnInit(): void {
    this.seo.update({
      title: 'Contact Us',
      description: 'Send an enquiry to Premium Squares about a property, a visit, or what you are looking for.',
      path: '/contact'
    });
  }
}
