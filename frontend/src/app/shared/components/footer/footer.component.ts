import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FOOTER_NAV, SITE } from '../../../core/config/site.config';

interface SocialLink {
  label: string;
  /** Leave empty until the real profile exists; it renders as plain text. */
  url: string;
}

@Component({
  selector: 'app-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  protected readonly site = SITE;
  protected readonly links = FOOTER_NAV;
  protected readonly year = new Date().getFullYear();

  protected readonly socials: readonly SocialLink[] = [
    { label: 'Instagram', url: '' },
    { label: 'Facebook', url: '' },
    { label: 'LinkedIn', url: '' }
  ];
}
