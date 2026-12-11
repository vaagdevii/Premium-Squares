import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PropertySummary } from '../../../../core/models/property.model';
import { toApiFailure } from '../../../../core/utils/api-error';
import { sizedImageUrl } from '../../../../core/utils/image-url';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { SmartImageComponent } from '../../../../shared/components/smart-image/smart-image.component';
import { AdminPropertyService } from '../../services/admin-property.service';
import { NoticeService } from '../../services/notice.service';

@Component({
  selector: 'app-admin-featured',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LoadingSpinnerComponent, ErrorStateComponent, SmartImageComponent],
  templateUrl: './featured.component.html',
  styleUrl: './featured.component.scss'
})
export class FeaturedComponent implements OnInit {
  private readonly api = inject(AdminPropertyService);
  private readonly notices = inject(NoticeService);

  protected readonly status = signal<'loading' | 'error' | 'ready'>('loading');
  protected readonly items = signal<PropertySummary[]>([]);
  protected readonly saving = signal(false);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.status.set('loading');
    this.api.featured().subscribe({
      next: (items) => {
        this.items.set(items);
        this.status.set('ready');
      },
      error: () => this.status.set('error')
    });
  }

  protected thumbnail(property: PropertySummary): string {
    return sizedImageUrl(property.coverImage, 160);
  }

  protected move(index: number, step: -1 | 1): void {
    const target = index + step;
    const previous = this.items();
    if (this.saving() || target < 0 || target >= previous.length) return;

    const next = [...previous];
    [next[index], next[target]] = [next[target], next[index]];

    // Show the new order at once; put it back if the save fails.
    this.items.set(next);
    this.saving.set(true);

    this.api.reorderFeatured(next.map((item) => item.id)).subscribe({
      next: (items) => {
        this.items.set(items);
        this.saving.set(false);
        this.notices.success('Featured order saved.');
      },
      error: (error: unknown) => {
        this.items.set(previous);
        this.saving.set(false);
        this.notices.error(toApiFailure(error).message);
      }
    });
  }

  protected remove(property: PropertySummary): void {
    if (this.saving()) return;
    this.saving.set(true);

    this.api.update(property.id, { featured: false }).subscribe({
      next: () => {
        this.items.update((items) => items.filter((item) => item.id !== property.id));
        this.saving.set(false);
        this.notices.success('"' + property.name + '" is no longer featured.');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.notices.error(toApiFailure(error).message);
      }
    });
  }
}
