import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Title block for inner pages. Clears the fixed navbar. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-header">
      <div class="container">
        @if (eyebrow()) {
          <p class="eyebrow">{{ eyebrow() }}</p>
        }
        <h1>{{ heading() }}</h1>
        @if (lead()) {
          <p class="section-lead">{{ lead() }}</p>
        }
      </div>
    </header>
  `,
  styles: `
    .page-header {
      padding-block: calc(var(--nav-height) + 36px) 32px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
    }

    h1 {
      font-size: clamp(1.75rem, 1.2rem + 2.6vw, 3.25rem);
    }

    @media (min-width: 768px) {
      .page-header {
        padding-block: calc(var(--nav-height) + 80px) 64px;
      }
    }
  `
})
export class PageHeaderComponent {
  readonly heading = input.required<string>();
  readonly eyebrow = input('');
  readonly lead = input('');
}
