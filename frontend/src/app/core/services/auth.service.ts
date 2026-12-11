import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

/**
 * Tracks who is signed in to the admin portal.
 *
 * The session itself is an httpOnly cookie set by the API, which page
 * scripts cannot read. Nothing sensitive is kept in browser storage; this
 * service only remembers, in memory, who the API says is signed in.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl + '/auth';

  private readonly current = signal<Admin | null>(null);
  private restoring?: Observable<Admin | null>;

  readonly admin = this.current.asReadonly();
  readonly isSignedIn = computed(() => this.current() !== null);

  login(email: string, password: string): Observable<Admin> {
    return this.http.post<ApiResponse<{ admin: Admin }>>(this.base + '/login', { email, password }).pipe(
      map((response) => response.data.admin),
      tap((admin) => this.current.set(admin))
    );
  }

  /** True while no admin account exists yet, so the first one can be created. */
  setupNeeded(): Observable<boolean> {
    return this.http.get<ApiResponse<{ needed: boolean }>>(this.base + '/setup').pipe(
      map((response) => response.data.needed),
      catchError(() => of(false))
    );
  }

  /** Creates the first admin account and signs in. */
  setup(name: string, email: string, password: string): Observable<Admin> {
    return this.http.post<ApiResponse<{ admin: Admin }>>(this.base + '/setup', { name, email, password }).pipe(
      map((response) => response.data.admin),
      tap((admin) => this.current.set(admin))
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http
      .post<ApiResponse<unknown>>(this.base + '/password', { currentPassword, newPassword })
      .pipe(map(() => undefined));
  }

  logout(): Observable<void> {
    return this.http.post<ApiResponse<unknown>>(this.base + '/logout', {}).pipe(
      map(() => undefined),
      catchError(() => of(undefined)),
      tap(() => this.clear())
    );
  }

  /**
   * Asks the API whether the browser already holds a valid session, for
   * example after a page reload. Asked once, then remembered.
   */
  restore(): Observable<Admin | null> {
    if (this.current()) return of(this.current());

    this.restoring ??= this.http.get<ApiResponse<{ admin: Admin }>>(this.base + '/me').pipe(
      map((response) => response.data.admin),
      catchError(() => of(null)),
      tap((admin) => {
        this.current.set(admin);
        this.restoring = undefined;
      }),
      shareReplay(1)
    );
    return this.restoring;
  }

  /** Forgets the session locally, for example after the API answers 401. */
  clear(): void {
    this.current.set(null);
    this.restoring = undefined;
  }
}
