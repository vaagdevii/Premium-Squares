import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CompareService, MAX_COMPARE } from '../../../core/services/compare.service';

/** Appears at the foot of the page once a property is chosen for comparison. */
@Component({
  selector: 'app-compare-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @if (compare.count() > 0) {
      <aside class="bar" aria-label="Properties chosen for comparison">
        <div class="container bar__inner">
          <p class="bar__count">
            <strong>{{ compare.count() }}</strong> of {{ max }} chosen
          </p>

          <ul class="bar__items">
            @for (item of compare.items(); track item.slug) {
              <li>
                <span>{{ item.name }}</span>
                <button type="button" (click)="compare.remove(item.slug)" [attr.aria-label]="'Remove ' + item.name + ' from comparison'">
                  ×
                </button>
              </li>
            }
          </ul>

          <div class="bar__actions">
            <button type="button" class="bar__clear" (click)="compare.clear()">Clear</button>
            <a class="btn btn--light btn--sm" routerLink="/compare">Compare</a>
          </div>
        </div>
      </aside>
    }
  `,
  styleUrl: './compare-bar.component.scss'
})
export class CompareBarComponent {
  protected readonly compare = inject(CompareService);
  protected readonly max = MAX_COMPARE;
}
