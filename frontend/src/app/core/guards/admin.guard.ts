import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Only a path inside the admin portal is accepted as a return address. */
export function safeReturnPath(value: string | null | undefined): string {
  return value && /^\/admin(\/[\w\-/]*)?(\?[\w\-=&%.]*)?$/.test(value) && !value.startsWith('/admin/login')
    ? value
    : '/admin/dashboard';
}

/** Admits signed-in admins; sends everyone else to the sign-in page. */
export const adminGuard: CanActivateFn = (route, state) => {
  // The session cookie exists only in the browser. The server renders an
  // empty shell and the browser makes the real decision.
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

  const router = inject(Router);
  return inject(AuthService)
    .restore()
    .pipe(
      map((admin) =>
        admin ? true : router.createUrlTree(['/admin/login'], { queryParams: { returnTo: state.url } })
      )
    );
};

/** Keeps a signed-in admin away from the sign-in page. */
export const signedOutGuard: CanActivateFn = () => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

  const router = inject(Router);
  return inject(AuthService)
    .restore()
    .pipe(map((admin) => (admin ? router.createUrlTree(['/admin/dashboard']) : true)));
};
