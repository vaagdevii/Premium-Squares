import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Property } from '../../core/models/property.model';
import { formatInrPrice } from '../../core/utils/format';
import { sizedImageUrl } from '../../core/utils/image-url';
import { SmartImageComponent } from '../../shared/components/smart-image/smart-image.component';

interface Row {
  label: string;
  values: string[];
}

const NONE = '—';

/** Properties as columns, attributes as rows. Scrolls sideways on phones. */
@Component({
  selector: 'app-compare-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SmartImageComponent],
  templateUrl: './compare-table.component.html',
  styleUrl: './compare-table.component.scss'
})
export class CompareTableComponent {
  readonly properties = input.required<readonly Property[]>();
  /** Emits the slug of the property to remove. */
  readonly remove = output<string>();

  protected readonly rows = computed<Row[]>(() => {
    const properties = this.properties();
    const row = (label: string, value: (property: Property) => string): Row => ({
      label,
      values: properties.map(value)
    });

    return [
      row('Price', (property) => formatInrPrice(property.price)),
      row('Location', (property) => property.location + ', ' + property.city),
      row('Type', (property) => property.propertyType),
      row('Status', (property) => property.status),
      row('Area', (property) => property.area.toLocaleString('en-IN') + ' sq ft'),
      row('Price per sq ft', (property) =>
        property.area > 0 && property.price > 0
          ? '₹' + Math.round(property.price / property.area).toLocaleString('en-IN')
          : NONE
      ),
      row('Bedrooms', (property) => (property.bedrooms ? String(property.bedrooms) : NONE)),
      row('Bathrooms', (property) => (property.bathrooms ? String(property.bathrooms) : NONE))
    ];
  });

  protected image(property: Property): string {
    return sizedImageUrl(property.coverImage, 480);
  }
}
