import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, afterNextRender, computed, inject, signal } from '@angular/core';

export interface CompareItem {
  slug: string;
  name: string;
}

export const MAX_COMPARE = 3;

const STORAGE_KEY = 'ps_compare';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The visitor's comparison list. It is kept in the browser so it survives
 * a reload, and holds only slugs and names; details are always fetched
 * fresh, so a changed price is never shown from a stale copy.
 */
@Injectable({ providedIn: 'root' })
export class CompareService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly list = signal<CompareItem[]>([]);

  private readonly loaded = signal(false);

  readonly items = this.list.asReadonly();
  /** True once the stored list has been read in the browser. */
  readonly ready = this.loaded.asReadonly();
  readonly count = computed(() => this.list().length);
  readonly isFull = computed(() => this.list().length >= MAX_COMPARE);

  constructor() {
    // The stored list is applied after the first render, so the page the
    // browser draws first matches the one the server sent.
    afterNextRender(() => {
      this.list.set(this.read());
      this.loaded.set(true);
    });
  }

  has(slug: string): boolean {
    return this.list().some((item) => item.slug === slug);
  }

  /** Adds or removes the property. Returns false when the list is full. */
  toggle(item: CompareItem): boolean {
    if (this.has(item.slug)) {
      this.remove(item.slug);
      return true;
    }
    if (this.isFull()) return false;

    this.save([...this.list(), { slug: item.slug, name: item.name }]);
    return true;
  }

  remove(slug: string): void {
    this.save(this.list().filter((item) => item.slug !== slug));
  }

  clear(): void {
    this.save([]);
  }

  private save(items: CompareItem[]): void {
    this.list.set(items);
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The list still works for this visit without storage.
    }
  }

  /** Stored data is treated as untrusted and checked before use. */
  private read(): CompareItem[] {
    if (!this.isBrowser) return [];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item): item is CompareItem =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as CompareItem).slug === 'string' &&
            typeof (item as CompareItem).name === 'string' &&
            SLUG.test((item as CompareItem).slug)
        )
        .slice(0, MAX_COMPARE)
        .map((item) => ({ slug: item.slug, name: item.name.slice(0, 160) }));
    } catch {
      return [];
    }
  }
}
