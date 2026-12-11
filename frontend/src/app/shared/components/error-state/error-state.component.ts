import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state" role="alert">
      <svg class="state__icon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5v5.5M12 16.2v.3" stroke-linecap="round" />
      </svg>
      <h2 class="state__title">{{ heading() }}</h2>
      <p class="state__text">{{ message() }}</p>
      <button type="button" class="btn btn--outline state__action" (click)="retry.emit()">Try again</button>
    </div>
  `,
  styleUrl: '../state-message/state-message.component.scss'
})
export class ErrorStateComponent {
  readonly heading = input('Something went wrong');
  readonly message = input('We could not load this just now. Please try again in a moment.');
  readonly retry = output<void>();
}
