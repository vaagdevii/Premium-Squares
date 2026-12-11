import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

type PageItem = { kind: 'page'; page: number } | { kind: 'gap'; id: string };

/**
 * Page links that keep the rest of the current query string. They are real
 * links, so every page is reachable by crawlers and by opening in a new tab.
 */
@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss'
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();

  protected readonly items = computed<PageItem[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    const wanted = new Set([1, total, current - 1, current, current + 1]);
    const pages = [...wanted].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);

    const items: PageItem[] = [];
    pages.forEach((page, index) => {
      if (index > 0 && page - pages[index - 1] > 1) items.push({ kind: 'gap', id: 'gap-' + page });
      items.push({ kind: 'page', page });
    });
    return items;
  });

  /** Page 1 is the canonical URL without a page parameter. */
  protected paramsFor(page: number): { page: number | null } {
    return { page: page > 1 ? page : null };
  }
}
