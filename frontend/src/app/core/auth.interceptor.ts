import { Injectable, Injector } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Runs for every HTTP request the app makes (registered in app.module.ts).
 *
 * 1. Adds `withCredentials: true`, which tells the browser to send the session
 *    cookie to the API. The API runs on another port (3000 vs 4200), and without
 *    this flag the browser would leave the cookie out.
 * 2. When the API answers 401 (session missing or expired) on a normal request,
 *    it ends the local session, which sends the user to the sign-in screen.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  // AuthService is fetched lazily from the Injector: injecting it directly would create a
  // loop (AuthService -> ApiService -> HttpClient -> this interceptor -> AuthService).
  constructor(private injector: Injector) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req.clone({ withCredentials: true })).pipe(
      catchError((error: HttpErrorResponse) => {
        // /auth/me and /auth/login answer 401 as part of their normal job; don't redirect on those.
        const isAuthCall = req.url.endsWith('/auth/me') || req.url.endsWith('/auth/login');
        if (error.status === 401 && !isAuthCall) this.injector.get(AuthService).endSession();
        return throwError(() => error);
      })
    );
  }
}
