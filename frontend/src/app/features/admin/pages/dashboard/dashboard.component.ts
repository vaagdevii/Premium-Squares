import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, map, of, startWith, switchMap } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { StatCardComponent } from '../../components/stat-card/stat-card.component';
import { AdminDataService, Dashboard } from '../../services/admin-data.service';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: Dashboard };

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, DecimalPipe, StatCardComponent, LoadingSpinnerComponent, ErrorStateComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  private readonly api = inject(AdminDataService);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly state = toSignal(this.load(), { initialValue: { status: 'loading' } as State });

  protected retry(): void {
    this.reload$.next();
  }

  private load(): Observable<State> {
    return this.reload$.pipe(
      switchMap(() =>
        this.api.dashboard().pipe(
          map((data): State => ({ status: 'ready', data })),
          startWith<State>({ status: 'loading' }),
          catchError(() => of<State>({ status: 'error' }))
        )
      )
    );
  }
}
