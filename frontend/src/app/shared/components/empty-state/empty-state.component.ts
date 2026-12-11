import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state">
      <svg class="state__icon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m20 20-4.2-4.2" stroke-linecap="round" />
      </svg>
      <h2 class="state__title">{{ heading() }}</h2>
      <p class="state__text">{{ message() }}</p>
      @if (actionLabel()) {
        <button type="button" class="btn btn--outline state__action" (click)="action.emit()">{{ actionLabel() }}</button>
      }
    </div>
  `,
  styleUrl: '../state-message/state-message.component.scss'
})
export class EmptyStateComponent {
  readonly heading = input('Nothing to show yet');
  readonly message = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();
}
