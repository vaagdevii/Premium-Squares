import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WhatsAppService } from '../../../../core/services/whatsapp.service';
import { SmartImageComponent } from '../../../../shared/components/smart-image/smart-image.component';

@Component({
  selector: 'app-home-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SmartImageComponent],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss'
})
export class HeroComponent {
  /** Calls the same number as WhatsApp; empty until a number is configured. */
  protected readonly callUrl = inject(WhatsAppService).callUrl;
}
