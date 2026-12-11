import { Injectable, signal } from '@angular/core';

export interface Notice {
  kind: 'success' | 'error';
  text: string;
}

const VISIBLE_MS = 4500;

/** Brief confirmation messages shown after an admin action. */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  private readonly current = signal<Notice | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  readonly notice = this.current.asReadonly();

  success(text: string): void {
    this.show({ kind: 'success', text });
  }

  error(text: string): void {
    this.show({ kind: 'error', text });
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }

  private show(notice: Notice): void {
    clearTimeout(this.timer);
    this.current.set(notice);
    this.timer = setTimeout(() => this.current.set(null), VISIBLE_MS);
  }
}
