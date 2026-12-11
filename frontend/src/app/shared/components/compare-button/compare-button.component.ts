import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { CompareService, MAX_COMPARE } from '../../../core/services/compare.service';

/** Adds a property to the comparison list, or removes it. */
@Component({
  selector: 'app-compare-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="compare"
      [class.compare--block]="variant() === 'block'"
      [class.is-on]="selected()"
      [attr.aria-pressed]="selected()"
      [attr.aria-label]="(selected() ? 'Remove ' : 'Add ') + name() + (selected() ? ' from comparison' : ' to comparison')"
      (click)="toggle()"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        @if (selected()) {
          <path d="m5 12.5 4.5 4.5L19 7.500" stroke-linecap="round" stroke-linejoin="round" />
        } @else {
          <path d="M8 4v16M16 4v16M4 9h4M16 15h4" stroke-linecap="round" />
        }
      </svg>
      {{ selected() ? 'Added to compare' : 'Compare' }}
    </button>
    @if (full()) {
      <p class="compare__full" role="status">You can compare up to {{ max }} properties. Remove one to add another.</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .compare {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--muted);
      font-size: 0.875rem;
      cursor: pointer;
      transition: color 0.2s var(--ease);
    }

    .compare:hover,
    .compare.is-on {
      color: var(--primary);
    }

    .compare--block {
      justify-content: center;
      width: 100%;
      min-height: 48px;
      padding: 0 20px;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--primary);
      font-size: 0.9375rem;
      font-weight: 500;
    }

    .compare--block:hover {
      border-color: var(--primary);
    }

    .compare--block.is-on {
      background: var(--primary-light);
      border-color: var(--primary-light);
    }

    .compare__full {
      margin-top: 6px;
      font-size: 0.8125rem;
      color: #7a5600;
    }
  `
})
export class CompareButtonComponent {
  readonly slug = input.required<string>();
  readonly name = input.required<string>();
  readonly variant = input<'inline' | 'block'>('inline');

  private readonly compare = inject(CompareService);

  protected readonly max = MAX_COMPARE;
  protected readonly full = signal(false);
  protected readonly selected = computed(() => this.compare.items().some((item) => item.slug === this.slug()));

  protected toggle(): void {
    const changed = this.compare.toggle({ slug: this.slug(), name: this.name() });
    this.full.set(!changed);
  }
}
