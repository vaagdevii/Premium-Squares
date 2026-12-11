import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime } from 'rxjs';
import {
  BEDROOM_OPTIONS,
  PRICE_RANGES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  SORT_OPTIONS
} from '../../../../core/config/property-options';
import { PropertyQuery, PropertySort, PropertyStatus, PropertyType } from '../../../../core/models/property.model';
import { DEFAULT_QUERY, countActiveFilters } from '../../property-query';

const INPUT_DEBOUNCE_MS = 300;

@Component({
  selector: 'app-property-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './property-filters.component.html',
  styleUrl: './property-filters.component.scss'
})
export class PropertyFiltersComponent {
  readonly query = input.required<PropertyQuery>();
  readonly locations = input<readonly string[]>([]);

  /** Emits the new filters. The page always resets to 1. */
  readonly queryChange = output<PropertyQuery>();

  protected readonly types = PROPERTY_TYPES;
  protected readonly statuses = PROPERTY_STATUSES;
  protected readonly priceRanges = PRICE_RANGES;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly bedroomOptions = BEDROOM_OPTIONS.map((count, index) => ({
    value: String(count),
    label: index === BEDROOM_OPTIONS.length - 1 ? count + '+' : String(count)
  }));

  /** Collapsed by default on small screens; always open on large ones. */
  protected readonly expanded = signal(false);
  protected readonly activeCount = computed(() => countActiveFilters(this.query()));

  protected readonly form = inject(NonNullableFormBuilder).group({
    search: [''],
    location: [''],
    propertyType: ['' as PropertyType | ''],
    status: ['' as PropertyStatus | ''],
    priceRange: [''],
    bedrooms: [''],
    sort: ['newest' as PropertySort]
  });

  constructor() {
    // Keep the form in step with the URL (back button, shared links).
    effect(() => {
      const query = this.query();
      this.form.patchValue(
        {
          search: query.search,
          location: query.location,
          propertyType: query.propertyType,
          status: query.status,
          priceRange: query.priceRange,
          bedrooms: query.bedrooms === null ? '' : String(query.bedrooms),
          sort: query.sort
        },
        { emitEvent: false }
      );
    });

    this.form.valueChanges
      .pipe(debounceTime(INPUT_DEBOUNCE_MS), takeUntilDestroyed())
      .subscribe(() => this.emit());
  }

  protected clear(): void {
    this.queryChange.emit({ ...DEFAULT_QUERY, sort: this.query().sort });
  }

  protected toggle(): void {
    this.expanded.update((open) => !open);
  }

  private emit(): void {
    const value = this.form.getRawValue();
    this.queryChange.emit({
      search: value.search,
      location: value.location,
      propertyType: value.propertyType,
      status: value.status,
      priceRange: value.priceRange,
      bedrooms: value.bedrooms === '' ? null : Number(value.bedrooms),
      sort: value.sort,
      page: 1
    });
  }
}
