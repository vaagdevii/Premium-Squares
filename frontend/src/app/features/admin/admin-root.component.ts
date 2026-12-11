import { ChangeDetectionStrategy, Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { NoticeComponent } from './components/notice/notice.component';

/**
 * Root of the admin portal. It carries the portal's shared styles, which
 * are therefore downloaded only when someone opens /admin.
 */
@Component({
  selector: 'app-admin-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [RouterOutlet, NoticeComponent],
  template: `
    <div class="admin">
      <router-outlet />
      <app-admin-notice />
    </div>
  `,
  styleUrl: './admin-ui.scss'
})
export class AdminRootComponent implements OnInit {
  private readonly meta = inject(Meta);

  ngOnInit(): void {
    // The portal is private; keep it out of search results.
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
  }
}
