import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from './core/auth.service';
import { PendingLeavesService } from './core/pending-leaves.service';

/**
 * The frame around every page: the dark top bar with the main navigation,
 * search, the bell (leave requests waiting) and the HR user menu.
 * The page itself is drawn by <router-outlet> underneath (see app-routing.module.ts).
 *
 * The top bar only shows while someone is signed in, so the sign-in page gets
 * the whole screen.
 */
@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit, OnDestroy {
  /** The links in the top bar. A new page = one more line here + a route. */
  readonly nav = [
    { path: '/dashboard', label: 'Dashboard', icon: 'grid' },
    { path: '/employees', label: 'Employees', icon: 'users' },
    { path: '/departments', label: 'Departments', icon: 'building' },
    { path: '/leaves', label: 'Leaves', icon: 'calendar' },
    { path: '/attendance', label: 'Attendance', icon: 'clock' },
  ];

  menuOpen = false; // is the user menu (top right) open?

  private sub?: Subscription;

  // `public` so the template can read auth.user and badge.count directly.
  constructor(public auth: AuthService, public badge: PendingLeavesService, private router: Router) {}

  ngOnInit(): void {
    // After every page change: close the menu and refresh the number on the bell.
    this.sub = this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.menuOpen = false;
      if (this.auth.user) this.badge.refresh();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation(); // otherwise the document click below would close it right away
    this.menuOpen = !this.menuOpen;
  }

  // @HostListener runs this on any click on the page, or the Escape key: closes the menu.
  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeMenu(): void {
    this.menuOpen = false;
  }

  /** "Skip to content" link: moves keyboard focus past the top bar. */
  skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }

  signOut(): void {
    this.auth.logout();
  }

  /** "HR Manager" -> "HR" (index 0) or "Manager" (index 1), for the avatar's initials. */
  namePart(name: string, index: number): string {
    return name.split(' ')[index] ?? '';
  }
}
