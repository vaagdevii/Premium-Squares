import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PropertySummary } from '../../../core/models/property.model';
import { sizedImageUrl } from '../../../core/utils/image-url';
import { InrPricePipe } from '../../pipes/inr-price.pipe';
import { CompareButtonComponent } from '../compare-button/compare-button.component';
import { SmartImageComponent } from '../smart-image/smart-image.component';

@Component({
  selector: 'app-property-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DecimalPipe, InrPricePipe, SmartImageComponent, CompareButtonComponent],
  templateUrl: './property-card.component.html',
  styleUrl: './property-card.component.scss'
})
export class PropertyCardComponent {
  readonly property = input.required<PropertySummary>();

  protected readonly detailsLink = computed(() => ['/properties', this.property().slug]);
  protected readonly image = computed(() => sizedImageUrl(this.property().coverImage, 800));
}
