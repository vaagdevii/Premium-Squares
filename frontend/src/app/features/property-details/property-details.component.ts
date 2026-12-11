import { DecimalPipe, DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { Property, PropertySummary } from '../../core/models/property.model';
import { AnalyticsService } from '../../core/services/analytics.service';
import { PropertyService } from '../../core/services/property.service';
import { SeoService } from '../../core/services/seo.service';
import { WhatsAppService } from '../../core/services/whatsapp.service';
import { formatInrPrice } from '../../core/utils/format';
import { CompareButtonComponent } from '../../shared/components/compare-button/compare-button.component';
import { EmiCalculatorComponent } from '../../shared/components/emi-calculator/emi-calculator.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form/enquiry-form.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PropertyCardComponent } from '../../shared/components/property-card/property-card.component';
import { PropertyGalleryComponent } from '../../shared/components/property-gallery/property-gallery.component';
import { InrPricePipe } from '../../shared/pipes/inr-price.pipe';

type State =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; property: Property; similar: readonly PropertySummary[] };

@Component({
  selector: 'app-property-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DecimalPipe,
    InrPricePipe,
    PropertyGalleryComponent,
    EmiCalculatorComponent,
    EnquiryFormComponent,
    CompareButtonComponent,
    PropertyCardComponent,
    LoadingSpinnerComponent,
    ErrorStateComponent,
    EmptyStateComponent
  ],
  templateUrl: './property-details.component.html',
  styleUrl: './property-details.component.scss'
})
export class PropertyDetailsComponent {
  /** Bound from the route. */
  readonly slug = input.required<string>();

  private readonly properties = inject(PropertyService);
  private readonly seo = inject(SeoService);
  private readonly analytics = inject(AnalyticsService);
  private readonly whatsapp = inject(WhatsAppService);
  private readonly document = inject(DOCUMENT);

  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly state = toSignal(this.load(), { initialValue: { status: 'loading' } as State });

  protected readonly property = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.property : null;
  });

  protected readonly similar = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.similar : [];
  });

  /** Short facts shown beside the price. Empty values are left out. */
  protected readonly facts = computed(() => {
    const property = this.property();
    if (!property) return [];
    return [
      property.bedrooms ? { label: property.bedrooms === 1 ? 'Bedroom' : 'Bedrooms', value: String(property.bedrooms) } : null,
      property.bathrooms ? { label: property.bathrooms === 1 ? 'Bathroom' : 'Bathrooms', value: String(property.bathrooms) } : null,
      { label: 'Sq ft', value: property.area.toLocaleString('en-IN') },
      { label: 'Type', value: property.propertyType }
    ].filter((fact): fact is { label: string; value: string } => fact !== null);
  });

  protected readonly whatsappUrl = computed(() => {
    const property = this.property();
    return property ? this.whatsapp.propertyEnquiryUrl(property) : '';
  });

  /** Only http and https links are ever rendered. */
  protected readonly mapUrl = computed(() => {
    const url = this.property()?.mapUrl ?? '';
    return /^https?:\/\//i.test(url) ? url : '';
  });

  constructor() {
    effect(() => {
      const state = this.state();

      if (state.status === 'ready') {
        const { property } = state;
        this.seo.update({
          title: property.name + ' in ' + property.location + ', ' + property.city,
          description: this.describe(property),
          path: '/properties/' + property.slug
        });
        this.analytics.trackPropertyView('/properties/' + property.slug, property.id);
      } else if (state.status === 'missing') {
        this.seo.update({ title: 'Property not found' });
      }
    });
  }

  protected retry(): void {
    this.reload$.next();
  }

  /** "Chat with our agent" opens the enquiry form rather than a chatbot. */
  protected goToEnquiry(): void {
    const form = this.document.getElementById('enquire');
    form?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.document.getElementById('details-name')?.focus({ preventScroll: true });
  }

  private describe(property: Property): string {
    const parts = [
      property.bedrooms ? property.bedrooms + ' bedroom' : '',
      property.propertyType.toLowerCase(),
      'in ' + property.location + ', ' + property.city + '.',
      property.area.toLocaleString('en-IN') + ' sq ft.',
      formatInrPrice(property.price) + '.'
    ];
    return parts.filter(Boolean).join(' ').replace(/^./, (first) => first.toUpperCase());
  }

  private load(): Observable<State> {
    return combineLatest([toObservable(this.slug), this.reload$]).pipe(
      switchMap(([slug]) =>
        this.properties.bySlug(slug).pipe(
          switchMap((property) =>
            // The page is complete without similar properties, so a failure
            // to load them is not a failure of the page.
            this.properties.similar(slug).pipe(
              catchError(() => of([] as readonly PropertySummary[])),
              map((similar): State => ({ status: 'ready', property, similar }))
            )
          ),
          startWith<State>({ status: 'loading' }),
          catchError((error: unknown) =>
            of<State>({
              status:
                error instanceof HttpErrorResponse && (error.status === 404 || error.status === 422) ? 'missing' : 'error'
            })
          )
        )
      )
    );
  }
}
