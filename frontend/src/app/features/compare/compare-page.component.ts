import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { Property } from '../../core/models/property.model';
import { CompareService, MAX_COMPARE } from '../../core/services/compare.service';
import { PropertyService } from '../../core/services/property.service';
import { SeoService } from '../../core/services/seo.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { CompareTableComponent } from './compare-table.component';

type State = { status: 'loading' } | { status: 'ready'; properties: Property[] };

@Component({
  selector: 'app-compare-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, CompareTableComponent, EmptyStateComponent, LoadingSpinnerComponent],
  template: `
    <app-page-header
      eyebrow="Side by side"
      heading="Compare Properties"
      [lead]="'Compare up to ' + max + ' properties on price, size and amenities.'"
    />

    <section class="compare" aria-label="Comparison">
      <div class="container">
        @if (!compare.ready() || state().status === 'loading') {
          <app-loading-spinner label="Loading comparison…" />
        } @else if (properties().length === 0) {
          <app-empty-state
            heading="Nothing to compare yet"
            message="Choose Compare on any property and it will appear here."
          />
          <p class="compare__action"><a class="btn btn--primary" routerLink="/properties">Explore Properties</a></p>
        } @else {
          <app-compare-table [properties]="properties()" (remove)="compare.remove($event)" />

          <div class="compare__foot">
            @if (properties().length < max) {
              <a class="btn btn--outline" routerLink="/properties">Add another property</a>
            }
            <button type="button" class="compare__clear" (click)="compare.clear()">Clear comparison</button>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .compare {
      padding-block: 28px var(--section-y);
    }

    .compare__action {
      margin-top: 28px;
      text-align: center;
    }

    .compare__foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 20px;
      margin-top: 28px;
    }

    .compare__clear {
      min-height: 44px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--muted);
      font-size: 0.9375rem;
      text-decoration: underline;
      text-underline-offset: 4px;
      cursor: pointer;
    }

    .compare__clear:hover {
      color: var(--primary);
    }
  `
})
export class ComparePageComponent implements OnInit {
  protected readonly compare = inject(CompareService);
  private readonly api = inject(PropertyService);
  private readonly seo = inject(SeoService);

  protected readonly max = MAX_COMPARE;
  protected readonly state = toSignal(this.load(), { initialValue: { status: 'loading' } as State });

  protected readonly properties = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.properties : [];
  });

  ngOnInit(): void {
    this.seo.update({
      title: 'Compare Properties',
      description: 'Compare properties side by side on price, location, size and amenities.',
      path: '/compare'
    });
  }

  private load(): Observable<State> {
    return toObservable(this.compare.items).pipe(
      switchMap((items) => {
        if (items.length === 0) return of<State>({ status: 'ready', properties: [] });

        const requests = items.map((item) =>
          this.api.bySlug(item.slug).pipe(
            // A property removed from the site is dropped from the list.
            catchError(() => {
              this.compare.remove(item.slug);
              return of(null);
            })
          )
        );

        return forkJoin(requests).pipe(
          map((results): State => ({
            status: 'ready',
            properties: results.filter((property): property is Property => property !== null)
          })),
          startWith<State>({ status: 'loading' })
        );
      })
    );
  }
}
