import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
import { ApiService } from './api.service';
import { User } from './models';

/**
 * Keeps track of who is signed in.
 *
 * How the session works:
 * - The backend puts a signed token (JWT) in an httpOnly cookie when you sign in.
 *   JavaScript can't read that cookie, which protects it from injected scripts;
 *   the browser simply sends it along with every API call.
 * - Because the app can't read the cookie, it asks the backend "who am I?"
 *   (GET /auth/me) once at startup to find out whether a session exists.
 * - `user` holds the answer. Guards, the top bar and pages read it.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  /** The signed-in HR user, or null when signed out. */
  user: User | null = null;

  constructor(private api: ApiService, private router: Router) {}

  /**
   * Runs once before the first screen shows (APP_INITIALIZER in app.module.ts).
   * A 401 here just means "not signed in", so it's swallowed instead of thrown.
   */
  restoreSession(): Observable<unknown> {
    return this.api.get<{ user: User }>('/auth/me').pipe(
      tap((res) => (this.user = res.user)),
      catchError(() => {
        this.user = null;
        return of(null);
      })
    );
  }

  /** Sends the credentials; on success the backend sets the cookie and returns the user. */
  login(email: string, password: string): Observable<{ user: User }> {
    return this.api.post<{ user: User }>('/auth/login', { email, password }).pipe(tap((res) => (this.user = res.user)));
  }

  /** Asks the backend to clear the cookie, then goes back to the sign-in screen either way. */
  logout(): void {
    this.api.post('/auth/logout').subscribe({ complete: () => this.endSession(), error: () => this.endSession() });
  }

  /** Forgets the user locally. Also called by the interceptor when the session expires. */
  endSession(): void {
    this.user = null;
    this.router.navigate(['/login']);
  }
}
