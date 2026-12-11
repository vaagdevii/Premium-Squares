import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SmartImageComponent } from '../../../../shared/components/smart-image/smart-image.component';
import { RevealDirective } from '../../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-home-intro',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SmartImageComponent, RevealDirective],
  templateUrl: './intro.component.html',
  styleUrl: './intro.component.scss'
})
export class IntroComponent {}
