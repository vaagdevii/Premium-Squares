import { ChangeDetectionStrategy, Component, inject, model, signal } from '@angular/core';
import { concatMap, from } from 'rxjs';
import { PropertyImage } from '../../../../core/models/property.model';
import { toApiFailure } from '../../../../core/utils/api-error';
import { ImageTooLargeError, ORIGINAL_LIMIT_MB } from '../../../../core/utils/prepare-image';
import { sizedImageUrl } from '../../../../core/utils/image-url';
import { AdminPropertyService } from '../../services/admin-property.service';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_FILE_MB = ORIGINAL_LIMIT_MB;
const MAX_IMAGES = 30;
const MAX_PER_UPLOAD = 10;

/**
 * Manages a property's photos: upload from the computer, add by link,
 * choose the cover, reorder and remove.
 *
 * The checks here are for quick feedback only. The API repeats every one
 * of them and is the real gatekeeper.
 */
@Component({
  selector: 'app-image-uploader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './image-uploader.component.html',
  styleUrl: './image-uploader.component.scss'
})
export class ImageUploaderComponent {
  readonly images = model<PropertyImage[]>([]);
  readonly cover = model('');

  protected readonly uploading = signal(false);
  protected readonly dragging = signal(false);
  protected readonly error = signal('');
  protected readonly link = signal('');

  protected readonly accept = ACCEPTED_TYPES.join(',');
  protected readonly maxFileMb = MAX_FILE_MB;
  protected readonly maxImages = MAX_IMAGES;

  private readonly api = inject(AdminPropertyService);

  protected thumbnail(image: PropertyImage): string {
    return sizedImageUrl(image.url, 480);
  }

  protected onPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.upload(Array.from(input.files ?? []));
    // Allow choosing the same file again after a failed attempt.
    input.value = '';
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.upload(Array.from(event.dataTransfer?.files ?? []));
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onLinkInput(event: Event): void {
    this.link.set((event.target as HTMLInputElement).value);
  }

  protected addLink(event?: Event): void {
    event?.preventDefault();
    const url = this.link().trim();
    if (!url) return;

    if (!/^https?:\/\/\S+$/i.test(url)) {
      this.error.set('Enter a full image address starting with http:// or https://');
      return;
    }
    if (this.images().some((image) => image.url === url)) {
      this.error.set('That image has already been added.');
      return;
    }
    if (this.images().length >= MAX_IMAGES) {
      this.error.set('A property can have up to ' + MAX_IMAGES + ' images.');
      return;
    }

    this.error.set('');
    this.append([{ url, publicId: '', alt: '' }]);
    this.link.set('');
  }

  protected setCover(image: PropertyImage): void {
    this.cover.set(image.url);
  }

  protected move(index: number, step: -1 | 1): void {
    const target = index + step;
    const images = [...this.images()];
    if (target < 0 || target >= images.length) return;
    [images[index], images[target]] = [images[target], images[index]];
    this.images.set(images);
  }

  protected remove(image: PropertyImage): void {
    const remaining = this.images().filter((candidate) => candidate.url !== image.url);
    this.images.set(remaining);
    if (this.cover() === image.url) this.cover.set(remaining[0]?.url ?? '');
  }

  protected setAlt(image: PropertyImage, event: Event): void {
    const alt = (event.target as HTMLInputElement).value;
    this.images.update((images) =>
      images.map((candidate) => (candidate.url === image.url ? { ...candidate, alt } : candidate))
    );
  }

  private upload(files: File[]): void {
    if (!files.length || this.uploading()) return;

    const problem = this.check(files);
    if (problem) {
      this.error.set(problem);
      return;
    }

    this.error.set('');
    this.uploading.set(true);

    // One at a time: each photo appears as soon as it is stored, and the
    // ones already uploaded are kept if a later one fails.
    from(files)
      .pipe(concatMap((file) => this.api.uploadImage(file)))
      .subscribe({
        next: (image) => this.append([image]),
        error: (error: unknown) => {
          this.error.set(error instanceof ImageTooLargeError ? error.message : toApiFailure(error).message);
          this.uploading.set(false);
        },
        complete: () => this.uploading.set(false)
      });
  }

  private check(files: File[]): string {
    if (files.length > MAX_PER_UPLOAD) return 'Upload up to ' + MAX_PER_UPLOAD + ' images at a time.';
    if (this.images().length + files.length > MAX_IMAGES) return 'A property can have up to ' + MAX_IMAGES + ' images.';

    const wrongType = files.find((file) => !ACCEPTED_TYPES.includes(file.type));
    if (wrongType) return '"' + wrongType.name + '" is not a JPG, PNG, WebP or AVIF image.';

    const tooLarge = files.find((file) => file.size > MAX_FILE_MB * 1024 * 1024);
    if (tooLarge) return '"' + tooLarge.name + '" is larger than ' + MAX_FILE_MB + ' MB.';

    return '';
  }

  private append(added: PropertyImage[]): void {
    this.images.update((images) => [...images, ...added]);
    if (!this.cover()) this.cover.set(this.images()[0]?.url ?? '');
  }
}
