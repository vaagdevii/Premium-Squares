import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { PropertyImage } from '../../../core/models/property.model';
import { sizedImageUrl } from '../../../core/utils/image-url';
import { SmartImageComponent } from '../smart-image/smart-image.component';

@Component({
  selector: 'app-property-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SmartImageComponent],
  templateUrl: './property-gallery.component.html',
  styleUrl: './property-gallery.component.scss'
})
export class PropertyGalleryComponent {
  readonly images = input.required<readonly PropertyImage[]>();
  /** Shown first when it is one of the images. */
  readonly cover = input('');
  /** Used to describe photos that have no description of their own. */
  readonly propertyName = input.required<string>();

  protected readonly index = signal(0);

  /** The cover photo leads; the rest keep the order chosen in the admin. */
  protected readonly ordered = computed(() => {
    const images = [...this.images()];
    const coverAt = images.findIndex((image) => image.url === this.cover());
    if (coverAt > 0) images.unshift(...images.splice(coverAt, 1));
    return images;
  });

  protected readonly current = computed(() => this.ordered()[this.index()] ?? null);
  protected readonly hasMany = computed(() => this.ordered().length > 1);

  constructor() {
    // A different property means a different set of photos.
    effect(() => {
      this.ordered();
      this.index.set(0);
    });
  }

  protected large(image: PropertyImage): string {
    return sizedImageUrl(image.url, 1600);
  }

  protected small(image: PropertyImage): string {
    return sizedImageUrl(image.url, 240);
  }

  protected altFor(image: PropertyImage, position: number): string {
    return image.alt || this.propertyName() + ', photo ' + (position + 1) + ' of ' + this.ordered().length;
  }

  protected show(position: number): void {
    this.index.set(position);
  }

  protected step(direction: 1 | -1): void {
    const total = this.ordered().length;
    if (total > 0) this.index.update((value) => (value + direction + total) % total);
  }
}
