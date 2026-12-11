import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Leave } from './models';

/**
 * Holds the number on the bell in the top bar: how many leave requests are
 * waiting for HR. The top bar reads `count`; any page that approves, declines,
 * creates or deletes a request calls refresh() so the bell stays correct.
 *
 * `providedIn: 'root'` makes this a single shared instance for the whole app.
 */
@Injectable({ providedIn: 'root' })
export class PendingLeavesService {
  count = 0;

  constructor(private api: ApiService) {}

  refresh(): void {
    this.api.get<Leave[]>('/leaves', { status: 'pending' }).subscribe({
      next: (leaves) => (this.count = leaves.length),
      error: () => {}, // the bell is a hint; a failed refresh keeps the last number
    });
  }
}
