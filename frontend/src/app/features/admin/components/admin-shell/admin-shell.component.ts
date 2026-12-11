import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SITE } from '../../../../core/config/site.config';
import { AuthService } from '../../../../core/services/auth.service';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';

interface AdminLink {
  label: string;
  path: string;
  icon: 'dashboard' | 'properties' | 'featured' | 'enquiries' | 'site' | 'settings';
}

/** Frame of the admin portal: sidebar, header and the current page. */
@Component({
  selector: 'app-admin-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LoadingSpinnerComponent],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
  // The server cannot see the session cookie, so it renders a holding state
  // that differs from what the browser shows. Skip reconciling the two.
  host: { ngSkipHydration: 'true' }
})
export class AdminShellComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly siteName = SITE.name;
  protected readonly logo = SITE.logo;
  protected readonly menuOpen = signal(false);
  protected readonly signingOut = signal(false);

  protected readonly links: readonly AdminLink[] = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
    { label: 'Properties', path: '/admin/properties', icon: 'properties' },
    { label: 'Featured', path: '/admin/featured', icon: 'featured' },
    { label: 'Enquiries', path: '/admin/enquiries', icon: 'enquiries' },
    { label: 'Site content', path: '/admin/site', icon: 'site' },
    { label: 'Settings', path: '/admin/settings', icon: 'settings' }
  ];

  @HostListener('document:keydown.escape')
  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected signOut(): void {
    this.signingOut.set(true);
    this.auth.logout().subscribe(() => {
      this.signingOut.set(false);
      void this.router.navigate(['/admin/login']);
    });
  }
}
