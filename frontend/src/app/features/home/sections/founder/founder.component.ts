import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Founder } from '../../../../core/models/site.model';
import { sizedImageUrl } from '../../../../core/utils/image-url';
import { SmartImageComponent } from '../../../../shared/components/smart-image/smart-image.component';
import { RevealDirective } from '../../../../shared/directives/reveal.directive';

/** The founder's details and message, managed in the admin portal. */
@Component({
  selector: 'app-home-founder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SmartImageComponent, RevealDirective],
  templateUrl: './founder.component.html',
  styleUrl: './founder.component.scss'
})
export class FounderComponent {
  readonly founder = input.required<Founder>();

  protected readonly photo = computed(() => sizedImageUrl(this.founder().photo.url, 900));

  /** Blank lines in the message separate paragraphs. */
  protected readonly paragraphs = computed(() =>
    this.founder()
      .message.split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
  );
}
