import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  template: `
    <div class="stat">
      <p class="stat__label">{{ label() }}</p>
      <p class="stat__value">{{ value() | number }}</p>
      @if (note()) {
        <p class="stat__note">{{ note() }}</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .stat {
      height: 100%;
      padding: 20px;
      background: var(--background);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
    }

    .stat__label {
      font-size: 0.75rem;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
    }

    .stat__value {
      margin-top: 10px;
      font-family: var(--font-heading);
      font-size: 2rem;
      line-height: 1.1;
      color: var(--primary);
    }

    .stat__note {
      margin-top: 6px;
      font-size: 0.8125rem;
      color: var(--muted);
    }
  `
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly note = input('');
}
