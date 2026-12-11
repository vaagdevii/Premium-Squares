import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="loading" role="status" aria-live="polite">
      <span class="loading__ring" aria-hidden="true"></span>
      <span class="loading__label">{{ label() }}</span>
    </div>
  `,
  styles: `
    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 72px 16px;
      color: var(--muted);
      font-size: 0.9375rem;
    }

    .loading__ring {
      width: 30px;
      height: 30px;
      border: 1.5px solid var(--border);
      border-top-color: var(--primary);
      border-radius: 50%;
      animation: spin 0.9s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `
})
export class LoadingSpinnerComponent {
  readonly label = input('Loading…');
}
