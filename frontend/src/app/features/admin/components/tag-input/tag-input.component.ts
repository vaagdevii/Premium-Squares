import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';

const MAX_LENGTH = 80;

/** A list of short text items, such as amenities. Type one and press Enter. */
@Component({
  selector: 'app-tag-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field">
      <label class="field__label" [attr.for]="inputId()">{{ label() }}</label>

      <div class="tags">
        <input
          class="input"
          type="text"
          [id]="inputId()"
          [value]="draft()"
          [attr.maxlength]="maxLength"
          [placeholder]="placeholder()"
          autocomplete="off"
          (input)="onDraft($event)"
          (keydown.enter)="add($event)"
          (blur)="add()"
        />
        <button type="button" class="btn btn--outline" [disabled]="!draft().trim()" (click)="add()">Add</button>
      </div>

      <p class="field__hint">Press Enter after each one. Separate several with commas.</p>

      @if (items().length > 0) {
        <ul class="chips" [attr.aria-label]="label()">
          @for (item of items(); track item) {
            <li>
              {{ item }}
              <button type="button" (click)="remove(item)" [attr.aria-label]="'Remove ' + item">×</button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .tags {
      display: flex;
      gap: 8px;
    }

    .tags .input {
      flex: 1;
      min-width: 0;
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .chips li {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding-left: 12px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--surface);
      font-size: 0.875rem;
    }

    .chips button {
      width: 32px;
      height: 32px;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--muted);
      font-size: 1.125rem;
      line-height: 1;
      cursor: pointer;
    }

    .chips button:hover {
      color: #a3231f;
    }
  `
})
export class TagInputComponent {
  readonly label = input.required<string>();
  readonly inputId = input.required<string>();
  readonly placeholder = input('');
  readonly items = model<string[]>([]);

  protected readonly draft = signal('');
  protected readonly maxLength = MAX_LENGTH;

  protected onDraft(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  protected add(event?: Event): void {
    // Enter must add an item, not submit the surrounding form.
    event?.preventDefault();

    const existing = new Set(this.items().map((item) => item.toLowerCase()));
    const additions: string[] = [];

    for (const part of this.draft().split(',')) {
      const value = part.trim().slice(0, MAX_LENGTH);
      if (value && !existing.has(value.toLowerCase())) {
        existing.add(value.toLowerCase());
        additions.push(value);
      }
    }

    if (additions.length) this.items.update((items) => [...items, ...additions]);
    this.draft.set('');
  }

  protected remove(item: string): void {
    this.items.update((items) => items.filter((candidate) => candidate !== item));
  }
}
