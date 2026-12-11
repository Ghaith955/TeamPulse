import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { dateRange, dayCount, localDay } from '../../core/dates';
import { LEAVE_STATUS_LABELS, LEAVE_TYPE_LABELS } from '../../core/labels';
import { Employee, Leave, LeaveStatus, LeaveType, Page } from '../../core/models';
import { PendingLeavesService } from '../../core/pending-leaves.service';
import { t } from '../../core/i18n';

type Tab = LeaveStatus | ''; // '' = all requests

/**
 * Leave requests: filter by status with the chips, add a request for an
 * employee, approve or decline pending ones, delete mistakes.
 *
 * All requests are loaded once (GET /api/leaves) and the chips filter them in
 * the browser, which also gives the number on each chip for free.
 * The chosen chip is kept in the URL (?status=pending), so the bell in the top
 * bar can open this page with "Pending" already selected.
 */
@Component({
  selector: 'app-leaves',
  templateUrl: './leaves.component.html',
  styleUrls: ['./leaves.component.css'],
})
export class LeavesComponent implements OnInit, OnDestroy {
  leaves: Leave[] = [];
  people: Employee[] = []; // choices for the "Employee" field of the form
  filter: Tab = '';
  counts: Record<LeaveStatus | 'all', number> = { all: 0, pending: 0, approved: 0, rejected: 0 };
  loading = true;
  error = '';

  showForm = false;
  form = this.emptyForm(); // the new-request form's fields, bound with [(ngModel)]
  saving = false;
  formError = '';

  busyId = ''; // request being updated right now (its buttons are disabled)
  confirmDelete: string | null = null;

  readonly tabs: { value: Tab; label: string; key: LeaveStatus | 'all' }[] = [
    { value: '', label: 'All', key: 'all' },
    { value: 'pending', label: 'Pending', key: 'pending' },
    { value: 'approved', label: 'Approved', key: 'approved' },
    { value: 'rejected', label: 'Declined', key: 'rejected' },
  ];
  readonly types = Object.entries(LEAVE_TYPE_LABELS).map(([value, label]) => ({ value, label }));
  readonly typeLabels = LEAVE_TYPE_LABELS;
  readonly statusLabels = LEAVE_STATUS_LABELS;
  readonly dateRange = dateRange;
  readonly dayCount = dayCount;

  private sub?: Subscription;

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private badge: PendingLeavesService
  ) {}

  ngOnInit(): void {
    // The chip comes from the URL: /leaves?status=pending selects "Pending".
    this.sub = this.route.queryParamMap.subscribe((params) => {
      const status = params.get('status');
      this.filter = status === 'pending' || status === 'approved' || status === 'rejected' ? status : '';
      this.confirmDelete = null;
    });
    this.load();
    this.api.get<Page<Employee>>('/employees', { limit: 100, sort: 'name' }).subscribe({
      next: (res) => (this.people = res.data.filter((p) => p.status !== 'left')),
      error: () => {},
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  load(): void {
    this.api.get<Leave[]>('/leaves').subscribe({
      next: (leaves) => {
        this.leaves = leaves;
        this.recount();
        this.loading = false;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.loading = false;
      },
    });
  }

  /** The requests shown under the selected chip. */
  get visible(): Leave[] {
    return this.filter ? this.leaves.filter((l) => l.status === this.filter) : this.leaves;
  }

  private recount(): void {
    this.counts = { all: this.leaves.length, pending: 0, approved: 0, rejected: 0 };
    for (const l of this.leaves) this.counts[l.status]++;
  }

  /** Changing the URL runs the queryParamMap subscription above, which sets `filter`. */
  setTab(value: Tab): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { status: value || null }, replaceUrl: true });
  }

  get summary(): string {
    const n = this.counts.pending;
    if (this.loading) return t('Loading…');
    if (!n) return t('Nothing waiting for review');
    return t(n === 1 ? '1 request waiting for review' : '{n} requests waiting for review', { n });
  }

  /** Title and text of the empty state, depending on the chip. */
  get emptyText(): { title: string; text: string } {
    switch (this.filter) {
      case 'pending':
        return { title: t('Nothing waiting for review'), text: t('New requests stay here until you approve or decline them.') };
      case 'approved':
        return { title: t('No approved leave'), text: t('Requests you approve are listed here.') };
      case 'rejected':
        return { title: t('No declined requests'), text: t('Requests you decline are listed here.') };
      default:
        return { title: t('No leave requests yet'), text: t('When someone needs time off, add their request here, then approve or decline it.') };
    }
  }

  // ----- New request form -----

  private emptyForm() {
    return { employee: '', type: 'annual' as LeaveType, startDate: localDay(), endDate: localDay(), reason: '' };
  }

  openForm(): void {
    this.form = this.emptyForm();
    this.formError = '';
    this.showForm = true;
  }

  /** POST /api/leaves. New requests always start as "pending". */
  submit(f: NgForm): void {
    if (f.invalid) {
      f.control.markAllAsTouched();
      this.formError = t('Choose an employee, a start date and an end date.');
      return;
    }
    if (this.form.endDate < this.form.startDate) {
      this.formError = t('The end date must be on or after the start date.');
      return;
    }
    this.saving = true;
    this.formError = '';
    this.api.post<Leave>('/leaves', { ...this.form, reason: this.form.reason.trim() }).subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;
        this.badge.refresh();
        this.load();
        // Make sure the new (pending) request is visible.
        if (this.filter && this.filter !== 'pending') this.setTab('pending');
      },
      error: (e) => {
        this.saving = false;
        this.formError = errorMessage(e);
      },
    });
  }

  // ----- Decisions and deleting -----

  /** PATCH /api/leaves/:id/status with "approved" or "rejected". */
  review(leave: Leave, status: 'approved' | 'rejected'): void {
    this.busyId = leave._id;
    this.api.patch<Leave>(`/leaves/${leave._id}/status`, { status }).subscribe({
      next: () => {
        leave.status = status; // update the row in place; no need to reload everything
        this.busyId = '';
        this.recount();
        this.badge.refresh();
      },
      error: (e) => {
        this.busyId = '';
        this.error = errorMessage(e);
      },
    });
  }

  /** DELETE /api/leaves/:id */
  remove(leave: Leave): void {
    this.busyId = leave._id;
    this.api.delete(`/leaves/${leave._id}`).subscribe({
      next: () => {
        this.leaves = this.leaves.filter((l) => l._id !== leave._id);
        this.busyId = '';
        this.confirmDelete = null;
        this.recount();
        this.badge.refresh();
      },
      error: (e) => {
        this.busyId = '';
        this.confirmDelete = null;
        this.error = errorMessage(e);
      },
    });
  }

  // Escape cancels a pending "Delete this request?" question.
  @HostListener('document:keydown.escape')
  cancelDelete(): void {
    this.confirmDelete = null;
  }
}
