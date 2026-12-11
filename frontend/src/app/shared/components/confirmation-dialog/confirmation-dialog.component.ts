import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

/**
 * Asks for confirmation before an action that cannot be undone.
 *
 * Built on the native dialog element, which traps focus, closes on Escape
 * and returns focus to the button that opened it.
 */
@Component({
  selector: 'app-confirmation-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="dialog" aria-labelledby="confirm-title" (close)="onClose()" (click)="onBackdrop($event)">
      <div class="dialog__body">
        <h2 id="confirm-title">{{ heading() }}</h2>
        <p>{{ message() }}</p>
        <div class="dialog__actions">
          <button type="button" class="btn btn--outline" [disabled]="busy()" (click)="cancel.emit()">Cancel</button>
          <button
            type="button"
            class="btn"
            [class.btn--danger]="danger()"
            [class.btn--primary]="!danger()"
            [disabled]="busy()"
            (click)="confirm.emit()"
          >
            {{ busy() ? busyLabel() : confirmLabel() }}
          </button>
        </div>
      </div>
    </dialog>
  `,
  styles: `
    .dialog {
      width: min(440px, calc(100vw - 32px));
      padding: 0;
      border: 0;
      border-radius: var(--radius-lg);
      background: var(--background);
      color: var(--text);
      box-shadow: 0 24px 60px -20px rgba(11, 31, 51, 0.45);
    }

    .dialog::backdrop {
      background: rgba(11, 31, 51, 0.5);
    }

    .dialog__body {
      padding: 28px;
    }

    h2 {
      font-size: 1.25rem;
    }

    p {
      margin-top: 10px;
      color: var(--muted);
    }

    .dialog__actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 28px;
    }

    .btn--danger {
      background: #a3231f;
      color: #ffffff;
    }

    .btn--danger:hover {
      background: #861b18;
    }

    .btn:disabled {
      opacity: 0.55;
      cursor: default;
    }
  `
})
export class ConfirmationDialogComponent {
  readonly open = input(false);
  readonly heading = input('Are you sure?');
  readonly message = input('');
  readonly confirmLabel = input('Confirm');
  readonly busyLabel = input('Working…');
  readonly danger = input(false);
  /** Disables both buttons while the confirmed action is running. */
  readonly busy = input(false);

  readonly confirm = output<void>();
  readonly cancel = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      if (typeof element.showModal !== 'function') return;
      if (this.open() && !element.open) element.showModal();
      if (!this.open() && element.open) element.close();
    });
  }

  /** Fires for Escape as well as for a programmatic close. */
  protected onClose(): void {
    if (this.open()) this.cancel.emit();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement && !this.busy()) this.cancel.emit();
  }
}
