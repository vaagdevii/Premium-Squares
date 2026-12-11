import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import { EMPTY_IMAGE, StoredImage } from '../../../../core/models/site.model';
import { toApiFailure } from '../../../../core/utils/api-error';
import { ImageTooLargeError, ORIGINAL_LIMIT_MB } from '../../../../core/utils/prepare-image';
import { sizedImageUrl } from '../../../../core/utils/image-url';
import { AdminSiteService } from '../../services/admin-site.service';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_FILE_MB = ORIGINAL_LIMIT_MB;

/**
 * Chooses one image, such as a portrait or a logo, and uploads it to the
 * image storage. Checks here are for quick feedback; the API repeats them.
 */
@Component({
  selector: 'app-single-image-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './single-image-input.component.html',
  styleUrl: './single-image-input.component.scss'
})
export class SingleImageInputComponent {
  readonly image = model<StoredImage>(EMPTY_IMAGE);
  readonly label = input.required<string>();
  readonly inputId = input.required<string>();
  /** "contain" shows a logo whole; "cover" fills the frame with a photo. */
  readonly fit = input<'cover' | 'contain'>('cover');
  readonly shape = input<'portrait' | 'wide'>('wide');
  readonly hint = input('');

  protected readonly uploading = signal(false);
  protected readonly error = signal('');
  protected readonly accept = ACCEPTED_TYPES.join(',');

  protected readonly preview = computed(() => sizedImageUrl(this.image().url, 600));

  private readonly api = inject(AdminSiteService);

  protected onPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.uploading()) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      this.error.set('Choose a JPG, PNG, WebP or AVIF image.');
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      this.error.set('The image must be ' + MAX_FILE_MB + ' MB or smaller.');
      return;
    }

    this.error.set('');
    this.uploading.set(true);

    this.api.uploadImage(file).subscribe({
      next: (image) => {
        this.image.set(image);
        this.uploading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(error instanceof ImageTooLargeError ? error.message : toApiFailure(error).message);
        this.uploading.set(false);
      }
    });
  }

  protected remove(): void {
    this.image.set(EMPTY_IMAGE);
    this.error.set('');
  }
}
