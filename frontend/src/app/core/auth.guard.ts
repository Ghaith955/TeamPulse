import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Route guards decide whether a route may open (see app-routing.module.ts).
 * They return true to allow it, or a UrlTree to redirect somewhere else.
 */

/** Pages that need the HR session. Signed-out visitors are sent to /login. */
export const authGuard: CanActivateFn = () => {
  const signedIn = !!inject(AuthService).user;
  return signedIn || inject(Router).createUrlTree(['/login']);
};

/** The sign-in page. Someone already signed in goes straight to the dashboard. */
export const guestGuard: CanActivateFn = () => {
  const signedIn = !!inject(AuthService).user;
  return !signedIn || inject(Router).createUrlTree(['/dashboard']);
};
