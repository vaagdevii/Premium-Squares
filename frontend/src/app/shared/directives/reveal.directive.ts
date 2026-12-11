import { isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Directive, ElementRef, OnDestroy, PLATFORM_ID, inject, input } from '@angular/core';

/**
 * Fades an element in the first time it scrolls into view. It only hides
 * content once it is running in a browser that can reveal it again, so
 * server-rendered and no-script output stays fully visible.
 */
@Directive({ selector: '[appReveal]' })
export class RevealDirective implements AfterViewInit, OnDestroy {
  /** Delay in milliseconds, for staggering neighbouring elements. */
  readonly revealDelay = input(0);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    if (!this.isBrowser || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const element = this.host.nativeElement;
    const bounds = element.getBoundingClientRect();
    // Content already on screen at load should not flash out and back in.
    if (bounds.top < window.innerHeight && bounds.bottom > 0) return;

    element.classList.add('reveal-init');
    if (this.revealDelay() > 0) element.style.transitionDelay = this.revealDelay() + 'ms';

    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        element.classList.add('reveal-in');
        this.observer?.disconnect();
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    this.observer.observe(element);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
