import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NoticeService } from '../../services/notice.service';

@Component({
  selector: 'app-admin-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notice-region" aria-live="polite" aria-atomic="true">
      @if (notices.notice(); as notice) {
        <div class="notice" [class.notice--error]="notice.kind === 'error'" [attr.role]="notice.kind === 'error' ? 'alert' : 'status'">
          <span>{{ notice.text }}</span>
          <button type="button" (click)="notices.dismiss()" aria-label="Dismiss message">×</button>
        </div>
      }
    </div>
  `,
  styles: `
    .notice-region {
      position: fixed;
      right: 16px;
      bottom: 16px;
      left: 16px;
      z-index: 300;
      display: flex;
      justify-content: center;
      pointer-events: none;
    }

    .notice {
      display: flex;
      align-items: center;
      gap: 14px;
      max-width: 520px;
      padding: 12px 12px 12px 18px;
      border-radius: var(--radius);
      background: var(--primary);
      color: #ffffff;
      box-shadow: var(--shadow-md);
      pointer-events: auto;
      animation: notice-in 0.3s var(--ease) both;
    }

    .notice--error {
      background: #861b18;
    }

    button {
      width: 32px;
      height: 32px;
      border: 0;
      border-radius: var(--radius);
      background: none;
      color: inherit;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
    }

    button:hover {
      background: rgba(255, 255, 255, 0.14);
    }

    @keyframes notice-in {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
  `
})
export class NoticeComponent {
  protected readonly notices = inject(NoticeService);
}
