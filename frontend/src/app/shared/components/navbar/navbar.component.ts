import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { PRIMARY_NAV, SITE } from '../../../core/config/site.config';
import { SiteService } from '../../../core/services/site.service';

const SCROLL_THRESHOLD = 24;

@Component({
  selector: 'app-navbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  protected readonly siteName = SITE.name;
  protected readonly logo = SITE.logo;
  private readonly site = inject(SiteService);

  /** A link to a section is offered only when that section is on the page. */
  protected readonly links = computed(() =>
    PRIMARY_NAV.filter((link) => link.fragment !== 'partners' || this.site.hasPartners())
  );

  protected readonly menuOpen = signal(false);
  private readonly scrolled = signal(false);

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  private readonly onHome = computed(() => this.url().split(/[?#]/)[0] === '/');

  /** The bar sits transparently over the hero until the visitor scrolls. */
  protected readonly transparent = computed(() => this.onHome() && !this.scrolled() && !this.menuOpen());

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.scrolled.set(window.scrollY > SCROLL_THRESHOLD);
  }

  @HostListener('document:keydown.escape')
  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }
}
