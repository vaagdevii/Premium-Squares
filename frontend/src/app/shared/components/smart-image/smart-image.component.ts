import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core';

/**
 * An image that fills its parent and degrades to a neutral placeholder when
 * the file is missing, so an absent photo never shows a broken-image icon.
 */
@Component({
  selector: 'app-smart-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './smart-image.component.html',
  styleUrl: './smart-image.component.scss'
})
export class SmartImageComponent implements AfterViewInit {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  /** Text shown inside the placeholder when the image is missing. */
  readonly label = input('');
  readonly tone = input<'light' | 'dark'>('light');
  /** Use "contain" for logos that must not be cropped. */
  readonly fit = input<'cover' | 'contain'>('cover');
  /** Load eagerly. Use for the image most likely to be the largest paint. */
  readonly priority = input(false);

  protected readonly failed = signal(false);

  private readonly image = viewChild<ElementRef<HTMLImageElement>>('img');
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  ngAfterViewInit(): void {
    // A server-rendered image can fail before hydration attaches (error).
    if (!this.isBrowser) return;
    const element = this.image()?.nativeElement;
    if (element && element.complete && element.naturalWidth === 0) this.failed.set(true);
  }
}
