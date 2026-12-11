import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/services/seo.service';

/** Holding page for routes that are built in a later phase. */
@Component({
  selector: 'app-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="holding">
      <div class="container">
        <p class="eyebrow">Coming soon</p>
        <h1>{{ heading() }}</h1>
        <p class="section-lead">This page is being prepared and will be available shortly.</p>
        <a class="btn btn--primary" routerLink="/">Back to Home</a>
      </div>
    </section>
  `,
  styles: `
    .holding {
      padding-block: calc(var(--nav-height) + 96px) 120px;
    }

    h1 {
      font-size: clamp(2rem, 1.4rem + 2.4vw, 3rem);
    }

    .btn {
      margin-top: 36px;
    }
  `
})
export class PlaceholderComponent implements OnInit {
  /** Bound from route data. */
  readonly heading = input('Coming soon');

  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.update({ title: this.heading() });
  }
}
