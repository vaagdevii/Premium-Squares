import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { distinctUntilChanged, filter, map } from 'rxjs';
import { AnalyticsService } from '../core/services/analytics.service';
import { CompareService } from '../core/services/compare.service';
import { SiteService } from '../core/services/site.service';
import { CompareBarComponent } from '../shared/components/compare-bar/compare-bar.component';
import { FooterComponent } from '../shared/components/footer/footer.component';
import { NavbarComponent } from '../shared/components/navbar/navbar.component';

/** Frame for the public website: navigation, page, footer. */
@Component({
  selector: 'app-public-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, NavbarComponent, FooterComponent, CompareBarComponent],
  template: `
    <a class="skip-link" href="#main">Skip to content</a>
    <app-navbar />
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
    <!-- Keeps the footer's last lines clear of the fixed comparison bar. -->
    @if (compare.count() > 0) {
      <div class="bar-space" aria-hidden="true"></div>
    }
    <app-compare-bar />
  `,
  styles: `
    :host {
      display: flex;
      min-height: 100vh;
      flex-direction: column;
    }

    main {
      flex: 1;
      outline: none;
    }

    .bar-space {
      height: 66px;
      background: var(--primary);
    }
  `
})
export class PublicLayoutComponent {
  protected readonly compare = inject(CompareService);

  constructor() {
    const analytics = inject(AnalyticsService);

    inject(SiteService).load();

    // One page view for each public page reached. Filter changes on the
    // listing alter only the query string, so they are not counted again.
    inject(Router)
      .events.pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        takeUntilDestroyed()
      )
      .subscribe((path) => analytics.trackPageView(path));
  }
}
