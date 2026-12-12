import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { t } from './i18n';

/** The API lives on the same origin: Express serves the app in production, and `ng serve` proxies /api (proxy.conf.json). */
export const API_URL = '/api';

/**
 * Turns an HTTP error into one sentence for the screen.
 * The backend always answers errors as { message: '...' }.
 */
export function errorMessage(e: any): string {
  if (e?.status === 0) return t('Can\'t reach the server. Check that the backend is running on port 3000.');
  const message: string = e?.error?.message || 'Something went wrong. Please try again.';
  // Two server messages carry a value: "That email is already in use", "...Try again in 5 min."
  const used = message.match(/^That (\w+) is already in use$/);
  if (used) return t('That {field} is already in use', { field: t(used[1]) });
  const wait = message.match(/^Too many sign-in attempts\. Try again in (\d+) min\.$/);
  if (wait) return t('Too many sign-in attempts. Try again in {n} min.', { n: wait[1] });
  return t(message);
}

/**
 * The one place that talks to the backend. Components call these methods
 * instead of using HttpClient directly, so the base URL and query-string
 * handling live in one file.
 *
 * Every request also passes through AuthInterceptor (auth.interceptor.ts),
 * which attaches the session cookie.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  /** GET with optional query parameters; empty values are left out of the URL. */
  get<T>(path: string, params: Record<string, string | number | undefined | null> = {}): Observable<T> {
    const query: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== '' && value !== null && value !== undefined) query[key] = String(value);
    }
    return this.http.get<T>(API_URL + path, { params: query });
  }

  post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.post<T>(API_URL + path, body);
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(API_URL + path, body);
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(API_URL + path, body);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(API_URL + path);
  }
}
