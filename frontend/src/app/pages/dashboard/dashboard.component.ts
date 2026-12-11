import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { dateRange, dayCount, localDay } from '../../core/dates';
import { LEAVE_TYPE_LABELS } from '../../core/labels';
import { Attendance, DashboardStats, Department, Employee, Leave, Page } from '../../core/models';
import { PendingLeavesService } from '../../core/pending-leaves.service';
import { t } from '../../core/i18n';

/**
 * The home screen: a greeting, today's numbers, the leave requests waiting for
 * HR (approve / decline right here), who checked in today, headcount per
 * department and the newest people.
 *
 * The five pieces of data are requested at the same time with forkJoin, which
 * waits until all of them have answered, then fills the page in one go.
 */
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit {
  stats?: DashboardStats; // the "?" means: undefined until the API answers
  pending: Leave[] = [];
  today: Attendance[] = [];
  departments: Department[] = [];
  newest: Employee[] = [];

  loading = true;
  error = '';
  busyId = ''; // the leave request being approved/declined right now (disables its buttons)

  readonly now = new Date();
  readonly typeLabels = LEAVE_TYPE_LABELS;
  // Helpers from core/dates.ts, exposed so the template can call them.
  readonly dayCount = dayCount;
  readonly dateRange = dateRange;
  readonly placeholders = [1, 2, 3]; // number of grey rows shown while loading

  constructor(private api: ApiService, private auth: AuthService, private badge: PendingLeavesService) {}

  // ngOnInit runs once, when the page opens.
  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      stats: this.api.get<DashboardStats>('/dashboard'),
      pending: this.api.get<Leave[]>('/leaves', { status: 'pending' }),
      today: this.api.get<Attendance[]>('/attendance', { date: localDay() }),
      departments: this.api.get<Department[]>('/departments'),
      newest: this.api.get<Page<Employee>>('/employees', { sort: 'newest', limit: 5 }),
    }).subscribe({
      next: (res) => {
        this.stats = res.stats;
        this.pending = res.pending;
        this.today = res.today;
        this.departments = res.departments;
        this.newest = res.newest.data;
        this.loading = false;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.loading = false;
      },
    });
  }

  /** "Good morning" before 12:00, "Good afternoon" before 18:00, then "Good evening". */
  get greeting(): string {
    const hour = this.now.getHours();
    return t(hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
  }

  /** First word of the HR name from backend/.env (HR_NAME). */
  get firstName(): string {
    return this.auth.user?.name.split(' ')[0] ?? '';
  }

  /** The biggest department gets a full bar; the others are drawn relative to it. */
  get maxHeadcount(): number {
    return Math.max(1, ...this.departments.map((d) => d.headcount));
  }

  /** Approve or decline a request without leaving the dashboard. */
  review(leave: Leave, status: 'approved' | 'rejected'): void {
    this.busyId = leave._id;
    this.api.patch(`/leaves/${leave._id}/status`, { status }).subscribe({
      next: () => {
        this.busyId = '';
        this.pending = this.pending.filter((l) => l._id !== leave._id); // remove it from the list
        this.badge.refresh(); // the bell in the top bar
        // An approval can change "on leave today", so fetch the numbers again.
        this.api.get<DashboardStats>('/dashboard').subscribe((stats) => (this.stats = stats));
      },
      error: (e) => {
        this.busyId = '';
        this.error = errorMessage(e);
      },
    });
  }
}
