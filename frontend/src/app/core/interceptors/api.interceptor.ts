import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Prepares requests to our own API and reacts to an expired session.
 *
 * - Sends the session cookie, and the header the API requires on writes to
 *   prove the request came from this application.
 * - When the API answers 401 inside the admin portal, returns the admin to
 *   the sign-in page.
 *
 * Requests to any other host are passed through untouched, so credentials
 * are never sent elsewhere.
 */
export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(environment.apiUrl)) return next(request);

  const auth = inject(AuthService);
  const router = inject(Router);

  const prepared = request.clone({
    withCredentials: true,
    setHeaders: { 'X-Requested-With': 'XMLHttpRequest' }
  });

  return next(prepared).pipe(
    catchError((error: unknown) => {
      const expired =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !request.url.endsWith('/auth/login') &&
        !request.url.endsWith('/auth/me');

      if (expired) {
        auth.clear();
        if (router.url.startsWith('/admin') && !router.url.startsWith('/admin/login')) {
          void router.navigate(['/admin/login'], { queryParams: { returnTo: router.url } });
        }
      }
      return throwError(() => error);
    })
  );
};
