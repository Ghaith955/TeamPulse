import { Component, OnDestroy, OnInit } from '@angular/core';
import { ApiService, errorMessage } from '../../core/api.service';
import { clockTime, hoursWorked, localDay } from '../../core/dates';
import { Attendance, Employee, Page } from '../../core/models';
import { t } from '../../core/i18n';

/**
 * Attendance: HR records when people arrive and leave ("Record time"), and
 * looks up who was in on any day ("Check-ins").
 *
 *   POST /api/attendance/check-in   { employee }   creates today's record
 *   POST /api/attendance/check-out  { employee }   adds the time they left
 *   GET  /api/attendance?date=YYYY-MM-DD           the records of one day
 *
 * The backend uses its own clock for the times, so nobody can type a time in.
 */
@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.css'],
})
export class AttendanceComponent implements OnInit, OnDestroy {
  people: Employee[] = []; // current employees, for the picker
  todayRecords: Attendance[] = []; // today's records: tell us who is already in
  records: Attendance[] = []; // the table: the records of `day`
  day = localDay(); // the day shown in the table
  employee = ''; // id chosen in the picker

  now = new Date(); // the live clock, replaced every second
  loading = true;
  error = '';
  notice = ''; // result of the last check-in / check-out
  noticeOk = true;
  busy = false;

  readonly today = localDay();
  readonly clockTime = clockTime;
  readonly hoursWorked = hoursWorked;

  private timer?: ReturnType<typeof setInterval>;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    // Tick the clock every second. ngOnDestroy stops it when you leave the page.
    this.timer = setInterval(() => (this.now = new Date()), 1000);

    this.api.get<Page<Employee>>('/employees', { limit: 100, sort: 'name' }).subscribe({
      next: (res) => (this.people = res.data.filter((p) => p.status !== 'left')),
      error: (e) => (this.error = errorMessage(e)),
    });
    this.loadToday();
    this.loadDay();
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  loadToday(): void {
    this.api.get<Attendance[]>('/attendance', { date: localDay() }).subscribe({
      next: (records) => (this.todayRecords = records),
      error: () => {},
    });
  }

  loadDay(): void {
    this.loading = true;
    this.api.get<Attendance[]>('/attendance', { date: this.day }).subscribe({
      next: (records) => {
        this.records = records;
        this.loading = false;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.loading = false;
      },
    });
  }

  /** The table's date box changed. An emptied box keeps the previous day. */
  pickDay(value: string): void {
    if (!value) return;
    this.day = value;
    this.loadDay();
  }

  pickEmployee(id: string): void {
    this.employee = id;
    this.notice = '';
  }

  /** Today's record of the person in the picker, if they already checked in. */
  get chosenRecord(): Attendance | undefined {
    return this.todayRecords.find((r) => r.employee?._id === this.employee);
  }

  /** Who is in right now: checked in today and not yet out. */
  get inNow(): number {
    return this.todayRecords.filter((r) => !r.checkOut).length;
  }

  record(action: 'check-in' | 'check-out'): void {
    if (!this.employee) return;
    const name = this.people.find((p) => p._id === this.employee)?.firstName ?? t('They');
    this.busy = true;
    this.api.post<Attendance>(`/attendance/${action}`, { employee: this.employee }).subscribe({
      next: (rec) => {
        this.busy = false;
        this.noticeOk = true;
        this.notice =
          action === 'check-in'
            ? t('{name} checked in at {time}.', { name, time: clockTime(rec.checkIn) })
            : t('{name} checked out at {time}.', { name, time: clockTime(rec.checkOut ?? new Date().toISOString()) });
        this.loadToday();
        if (this.day === localDay()) this.loadDay();
      },
      error: (e) => {
        this.busy = false;
        this.noticeOk = false;
        this.notice = errorMessage(e); // e.g. "Already checked in today"
      },
    });
  }
}
