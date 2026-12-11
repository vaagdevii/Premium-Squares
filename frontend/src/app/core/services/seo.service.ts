import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SITE } from '../config/site.config';

export interface PageSeo {
  title?: string;
  description?: string;
  /** Path beginning with "/", used for the canonical link. */
  path?: string;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  update(page: PageSeo): void {
    const fullTitle = page.title ? page.title + ' | ' + SITE.name : SITE.name + ' | ' + SITE.tagline;
    const description = page.description ?? SITE.description;

    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });

    if (page.path !== undefined) this.setCanonical(page.path);
  }

  private setCanonical(path: string): void {
    const origin = this.document.location?.origin ?? '';
    if (!origin || origin === 'null') return;

    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', origin + path);
  }
}
