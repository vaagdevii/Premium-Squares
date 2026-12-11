import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, Subject, catchError, combineLatest, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { PagedResult, PropertySummary } from '../../../../core/models/property.model';
import { toApiFailure } from '../../../../core/utils/api-error';
import { sizedImageUrl } from '../../../../core/utils/image-url';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { SmartImageComponent } from '../../../../shared/components/smart-image/smart-image.component';
import { InrPricePipe } from '../../../../shared/pipes/inr-price.pipe';
import { AdminPropertyService } from '../../services/admin-property.service';
import { NoticeService } from '../../services/notice.service';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; result: PagedResult<PropertySummary> };

@Component({
  selector: 'app-admin-property-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, InrPricePipe, LoadingSpinnerComponent, ErrorStateComponent, SmartImageComponent, ConfirmationDialogComponent],
  templateUrl: './property-list.component.html',
  styleUrl: './property-list.component.scss'
})
export class PropertyListComponent {
  private readonly api = inject(AdminPropertyService);
  private readonly notices = inject(NoticeService);

  protected readonly search = signal('');
  protected readonly page = signal(1);
  private readonly reload$ = new Subject<void>();
  private readonly searchInput$ = new Subject<string>();

  protected readonly state = toSignal(this.load(), { initialValue: { status: 'loading' } as State });

  /** The property awaiting confirmation before it is deleted. */
  protected readonly pendingDelete = signal<PropertySummary | null>(null);
  protected readonly deleting = signal(false);
  /** Ids with a featured change in flight, to prevent double clicks. */
  protected readonly busyIds = signal<ReadonlySet<string>>(new Set());

  protected readonly deleteMessage = computed(() => {
    const property = this.pendingDelete();
    return property
      ? '"' + property.name + '" and its photos will be removed permanently. This cannot be undone.'
      : '';
  });

  constructor() {
    this.searchInput$.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((value) => {
      this.search.set(value);
      this.page.set(1);
    });
  }

  protected thumbnail(property: PropertySummary): string {
    return sizedImageUrl(property.coverImage, 160);
  }

  protected onSearch(event: Event): void {
    this.searchInput$.next((event.target as HTMLInputElement).value);
  }

  protected goTo(page: number): void {
    this.page.set(page);
  }

  protected retry(): void {
    this.reload$.next();
  }

  protected toggleFeatured(property: PropertySummary): void {
    if (this.busyIds().has(property.id)) return;
    this.setBusy(property.id, true);

    const featured = !property.featured;
    this.api.update(property.id, { featured }).subscribe({
      next: () => {
        this.notices.success(featured ? 'Added to featured properties.' : 'Removed from featured properties.');
        this.setBusy(property.id, false);
        this.reload$.next();
      },
      error: (error: unknown) => {
        this.notices.error(toApiFailure(error).message);
        this.setBusy(property.id, false);
      }
    });
  }

  protected confirmDelete(): void {
    const property = this.pendingDelete();
    if (!property || this.deleting()) return;

    this.deleting.set(true);
    this.api.remove(property.id).subscribe({
      next: () => {
        this.notices.success('"' + property.name + '" was deleted.');
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.reload$.next();
      },
      error: (error: unknown) => {
        this.notices.error(toApiFailure(error).message);
        this.deleting.set(false);
        this.pendingDelete.set(null);
      }
    });
  }

  private setBusy(id: string, busy: boolean): void {
    const next = new Set(this.busyIds());
    if (busy) next.add(id);
    else next.delete(id);
    this.busyIds.set(next);
  }

  private load(): Observable<State> {
    return combineLatest([toObservable(this.search), toObservable(this.page), this.reload$.pipe(startWith(undefined))]).pipe(
      switchMap(([search, page]) =>
        this.api.list({ search, page }).pipe(
          map((result): State => ({ status: 'ready', result })),
          startWith<State>({ status: 'loading' }),
          catchError(() => of<State>({ status: 'error' }))
        )
      )
    );
  }
}
