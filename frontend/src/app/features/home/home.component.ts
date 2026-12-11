import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { PropertyService } from '../../core/services/property.service';
import { SeoService } from '../../core/services/seo.service';
import { SiteService } from '../../core/services/site.service';
import { CtaComponent } from './sections/cta/cta.component';
import { FeaturedComponent } from './sections/featured/featured.component';
import { FounderComponent } from './sections/founder/founder.component';
import { HeroComponent } from './sections/hero/hero.component';
import { IntroComponent } from './sections/intro/intro.component';
import { PartnersComponent } from './sections/partners/partners.component';
import { WhyComponent } from './sections/why/why.component';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HeroComponent,
    IntroComponent,
    FeaturedComponent,
    WhyComponent,
    PartnersComponent,
    FounderComponent,
    CtaComponent
  ],
  template: `
    <app-home-hero />
    <app-home-intro />
    @if (featured().length > 0) {
      <app-home-featured [properties]="featured()" />
    }
    <app-home-why />
    <!-- Shown once they have been added in the admin portal. -->
    @if (site.hasPartners()) {
      <app-home-partners [partners]="site.partners()" />
    }
    @if (site.hasFounder()) {
      <app-home-founder [founder]="site.founder()" />
    }
    <app-home-cta />
  `
})
export class HomeComponent implements OnInit {
  // If the featured list cannot be loaded the section is simply left out;
  // the rest of the home page does not depend on it.
  protected readonly featured = toSignal(
    inject(PropertyService)
      .featured()
      .pipe(catchError(() => of([]))),
    { initialValue: [] }
  );

  protected readonly site = inject(SiteService);
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.update({ path: '/' });
  }
}
