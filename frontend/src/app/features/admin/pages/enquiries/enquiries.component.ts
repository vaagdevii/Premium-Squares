import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, combineLatest, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { PagedResult } from '../../../../core/models/property.model';
import { toApiFailure } from '../../../../core/utils/api-error';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { AdminDataService, ENQUIRY_STATUSES, Enquiry, EnquiryStatus } from '../../services/admin-data.service';
import { NoticeService } from '../../services/notice.service';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; result: PagedResult<Enquiry> };

@Component({
  selector: 'app-admin-enquiries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, LoadingSpinnerComponent, ErrorStateComponent],
  templateUrl: './enquiries.component.html',
  styleUrl: './enquiries.component.scss'
})
export class EnquiriesComponent {
  private readonly api = inject(AdminDataService);
  private readonly notices = inject(NoticeService);

  protected readonly statuses = ENQUIRY_STATUSES;
  protected readonly filter = signal<EnquiryStatus | ''>('');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  /** The enquiry whose full message is shown. */
  protected readonly expandedId = signal<string | null>(null);

  private readonly reload$ = new Subject<void>();
  private readonly searchInput$ = new Subject<string>();

  protected readonly state = toSignal(this.load(), { initialValue: { status: 'loading' } as State });

  constructor() {
    this.searchInput$.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((value) => {
      this.search.set(value);
      this.page.set(1);
    });
  }

  protected onSearch(event: Event): void {
    this.searchInput$.next((event.target as HTMLInputElement).value);
  }

  protected onFilter(event: Event): void {
    this.filter.set((event.target as HTMLSelectElement).value as EnquiryStatus | '');
    this.page.set(1);
  }

  protected toggle(enquiry: Enquiry): void {
    this.expandedId.update((id) => (id === enquiry.id ? null : enquiry.id));
  }

  protected setStatus(enquiry: Enquiry, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const status = select.value as EnquiryStatus;

    this.api.setEnquiryStatus(enquiry.id, status).subscribe({
      next: () => {
        this.notices.success('Enquiry marked as ' + status + '.');
        this.reload$.next();
      },
      error: (error: unknown) => {
        select.value = enquiry.status;
        this.notices.error(toApiFailure(error).message);
      }
    });
  }

  protected goTo(page: number): void {
    this.page.set(page);
  }

  protected retry(): void {
    this.reload$.next();
  }

  private load(): Observable<State> {
    return combineLatest([
      toObservable(this.filter),
      toObservable(this.search),
      toObservable(this.page),
      this.reload$.pipe(startWith(undefined))
    ]).pipe(
      switchMap(([status, search, page]) =>
        this.api.enquiries({ status, search, page }).pipe(
          map((result): State => ({ status: 'ready', result })),
          startWith<State>({ status: 'loading' }),
          catchError(() => of<State>({ status: 'error' }))
        )
      )
    );
  }
}
