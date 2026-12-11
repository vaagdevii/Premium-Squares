import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RevealDirective } from '../../../../shared/directives/reveal.directive';

type IconName = 'curated' | 'transparent' | 'assistance' | 'simple';

interface Reason {
  icon: IconName;
  title: string;
  text: string;
}

@Component({
  selector: 'app-home-why',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RevealDirective],
  templateUrl: './why.component.html',
  styleUrl: './why.component.scss'
})
export class WhyComponent {
  protected readonly reasons: readonly Reason[] = [
    {
      icon: 'curated',
      title: 'Curated Properties',
      text: 'A focused selection, chosen with care rather than listed in bulk.'
    },
    {
      icon: 'transparent',
      title: 'Transparent Information',
      text: 'Clear details on price, area and amenities, presented plainly.'
    },
    {
      icon: 'assistance',
      title: 'Personal Assistance',
      text: 'Speak with a person who can answer your questions directly.'
    },
    {
      icon: 'simple',
      title: 'Simple Enquiry Process',
      text: 'Enquire in a few steps, by form or on WhatsApp.'
    }
  ];
}
