import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { clockTime, dateRange, dayCount, hoursWorked, since } from '../../core/dates';
import { CONTRACT_LABELS, LEAVE_STATUS_LABELS, LEAVE_TYPE_LABELS, STATUS_LABELS } from '../../core/labels';
import { EmployeeDetail } from '../../core/models';
import { t } from '../../core/i18n';

/**
 * One employee's profile: contact, job and personal details, their leave
 * history and recent attendance, with Edit and Delete.
 *
 * The id comes from the URL (/employees/:id).
 * GET /api/employees/:id returns { employee, leaves (last 20), attendance (last 30 days) }.
 */
@Component({
  selector: 'app-employee-detail',
  templateUrl: './employee-detail.component.html',
  styleUrls: ['./employee-detail.component.css'],
})
export class EmployeeDetailComponent implements OnInit {
  data?: EmployeeDetail;
  loading = true;
  error = '';
  confirming = false; // true while the "Delete …?" question replaces the buttons
  deleting = false;

  readonly statusLabels = STATUS_LABELS;
  readonly contractLabels = CONTRACT_LABELS;
  readonly leaveTypeLabels = LEAVE_TYPE_LABELS;
  readonly leaveStatusLabels = LEAVE_STATUS_LABELS;
  readonly genderLabels = { male: 'Male', female: 'Female', other: 'Other' };
  // Helpers from core/dates.ts, made available to the template.
  readonly since = since;
  readonly dateRange = dateRange;
  readonly dayCount = dayCount;
  readonly clockTime = clockTime;
  readonly hoursWorked = hoursWorked;

  constructor(private api: ApiService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    // paramMap emits again if only the :id changes (Angular reuses this page), so the
    // profile reloads. Angular closes route subscriptions itself when the page goes away.
    this.route.paramMap.subscribe((params) => this.load(params.get('id') ?? ''));
  }

  load(id: string): void {
    this.loading = true;
    this.error = '';
    this.confirming = false;
    this.api.get<EmployeeDetail>(`/employees/${id}`).subscribe({
      next: (d) => {
        this.data = d;
        this.loading = false;
      },
      error: (e) => {
        this.data = undefined;
        this.error = e?.status === 404 || e?.status === 400 ? t('This employee does not exist, or was deleted.') : errorMessage(e);
        this.loading = false;
      },
    });
  }

  /** DELETE /api/employees/:id, then back to the list. */
  remove(): void {
    if (!this.data) return;
    this.deleting = true;
    this.api.delete(`/employees/${this.data.employee._id}`).subscribe({
      next: () => this.router.navigate(['/employees']),
      error: (e) => {
        this.deleting = false;
        this.confirming = false;
        this.error = errorMessage(e);
      },
    });
  }
}
