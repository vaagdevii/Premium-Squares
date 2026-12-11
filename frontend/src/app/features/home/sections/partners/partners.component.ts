import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Partner } from '../../../../core/models/site.model';
import { sizedImageUrl } from '../../../../core/utils/image-url';
import { SmartImageComponent } from '../../../../shared/components/smart-image/smart-image.component';
import { RevealDirective } from '../../../../shared/directives/reveal.directive';

interface PartnerView extends Partner {
  logoUrl: string;
  /** Only http and https links are ever rendered. */
  link: string;
}

/**
 * Partners are managed in the admin portal. The layout follows the number
 * of partners: a few sit large and centred, many settle into a grid.
 */
@Component({
  selector: 'app-home-partners',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, SmartImageComponent, RevealDirective],
  templateUrl: './partners.component.html',
  styleUrl: './partners.component.scss'
})
export class PartnersComponent {
  readonly partners = input.required<readonly Partner[]>();

  protected readonly items = computed<PartnerView[]>(() =>
    this.partners().map((partner) => ({
      ...partner,
      logoUrl: sizedImageUrl(partner.logo.url, 480),
      link: /^https?:\/\//i.test(partner.website) ? partner.website : ''
    }))
  );

  /** Drives the tile size. */
  protected readonly density = computed(() => {
    const count = this.partners().length;
    if (count <= 3) return 'few';
    if (count <= 8) return 'some';
    return 'many';
  });
}
