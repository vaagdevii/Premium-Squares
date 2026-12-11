import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { PagedResult, PropertyQuery, PropertySummary } from '../../core/models/property.model';
import { PropertyService } from '../../core/services/property.service';
import { SeoService } from '../../core/services/seo.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { PropertyCardComponent } from '../../shared/components/property-card/property-card.component';
import { PropertyFiltersComponent } from './components/property-filters/property-filters.component';
import { DEFAULT_QUERY, countActiveFilters, paramsFromQuery, queryFromParams } from './property-query';

type ListingState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; result: PagedResult<PropertySummary> };

@Component({
  selector: 'app-properties-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    PropertyFiltersComponent,
    PropertyCardComponent,
    PaginationComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
    ErrorStateComponent
  ],
  templateUrl: './properties-page.component.html',
  styleUrl: './properties-page.component.scss'
})
export class PropertiesPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly properties = inject(PropertyService);
  private readonly seo = inject(SeoService);

  private readonly reload$ = new BehaviorSubject<void>(undefined);
  private readonly query$ = this.route.queryParamMap.pipe(map(queryFromParams));

  protected readonly query = toSignal(this.query$, { initialValue: DEFAULT_QUERY });
  protected readonly locations = toSignal(this.properties.locations(), { initialValue: [] });
  protected readonly state = toSignal(this.loadListing(), { initialValue: { status: 'loading' } as ListingState });

  protected readonly listing = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.result : null;
  });

  protected readonly hasFilters = computed(() => countActiveFilters(this.query()) > 0);

  /** For example "Showing 1–9 of 12 properties". */
  protected readonly summary = computed(() => {
    const state = this.state();
    if (state.status !== 'ready' || state.result.total === 0) return '';
    const { page, pageSize, total, items } = state.result;
    const first = (page - 1) * pageSize + 1;
    const last = first + items.length - 1;
    return 'Showing ' + first + '–' + last + ' of ' + total + (total === 1 ? ' property' : ' properties');
  });

  protected readonly hasSamples = computed(() => {
    const state = this.state();
    return state.status === 'ready' && state.result.items.some((property) => property.isSample);
  });

  ngOnInit(): void {
    this.seo.update({
      title: 'Explore Properties',
      description: 'Browse apartments, villas, plots and commercial spaces. Filter by location, type, price and bedrooms.',
      path: '/properties'
    });
  }

  protected applyQuery(query: PropertyQuery): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: paramsFromQuery(query) });
  }

  protected clearFilters(): void {
    this.applyQuery({ ...DEFAULT_QUERY, sort: this.query().sort });
  }

  protected retry(): void {
    this.reload$.next();
  }

  private loadListing(): Observable<ListingState> {
    return combineLatest([this.query$, this.reload$]).pipe(
      switchMap(([query]) =>
        this.properties.list(query).pipe(
          map((result): ListingState => ({ status: 'ready', result })),
          startWith<ListingState>({ status: 'loading' }),
          catchError(() => of<ListingState>({ status: 'error' }))
        )
      )
    );
  }
}
