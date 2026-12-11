import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { CONTRACT_LABELS, STATUS_LABELS } from '../../core/labels';
import { Department, Employee, Page } from '../../core/models';
import { t } from '../../core/i18n';

type View = 'grid' | 'list';
type FilterKey = 'status' | 'department' | 'contractType' | 'sort';

/**
 * The employee directory (the design reference): filter chips on the dark band,
 * then the people as cards (grid view) or as a table (list view).
 *
 * The filters live in the URL's query string, e.g. /employees?status=active&department=…
 * That gives three things for free:
 *  - other pages can link to a filtered list (dashboard numbers, department cards),
 *  - Back / Forward and refreshing the page keep the filters,
 *  - data flows one way: a chip changes the URL -> the URL sets the filters -> the list loads.
 *
 * Data: GET /api/employees?search=&status=&department=&contractType=&sort=&page=&limit=
 */
@Component({
  selector: 'app-employee-list',
  templateUrl: './employee-list.component.html',
  styleUrls: ['./employee-list.component.css'],
})
export class EmployeeListComponent implements OnInit, OnDestroy {
  // @ViewChild finds the element marked #searchBox in the template.
  @ViewChild('searchBox') searchBox?: ElementRef<HTMLInputElement>;

  // The filters in use (always copied from the URL).
  search = '';
  status = '';
  department = '';
  contractType = '';
  sort = 'newest';
  page = 1;
  readonly limit = 15; // people per page: three rows of five cards on a wide screen

  searchText = ''; // what is typed in the box; reaches the URL after a short pause
  view: View = 'grid';

  result?: Page<Employee>; // the page of employees the API sent back
  departments: Department[] = []; // options of the department chip
  loading = false;
  error = '';

  openMenu: string | null = null; // id of the employee whose ⋮ menu is open
  confirmDelete: string | null = null; // id waiting for "Delete" to be confirmed
  deleting = false;

  readonly statusLabels = STATUS_LABELS;
  readonly contractLabels = CONTRACT_LABELS;
  readonly skeletons = Array.from({ length: 10 }, (_, i) => i);

  private typing = new Subject<string>();
  private subs = new Subscription();

  constructor(private api: ApiService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    // Grid or list, remembered between visits. Only this layout choice is stored, nothing sensitive.
    this.view = localStorage.getItem('tp.view') === 'list' ? 'list' : 'grid';

    this.api.get<Department[]>('/departments').subscribe({ next: (d) => (this.departments = d), error: () => {} });

    // Search box: wait until typing pauses for 300 ms, then write the text into the URL.
    this.subs.add(
      this.typing.pipe(debounceTime(300)).subscribe((text) => this.setParams({ search: text.trim() || null, page: null }))
    );

    // Runs when the page opens and every time the query string changes afterwards.
    this.subs.add(
      this.route.queryParamMap.subscribe((params) => {
        if (params.get('focus') === 'search') {
          // Opened from the search button in the top bar: put the cursor in the box, then
          // remove ?focus from the URL. That URL change runs this code again and loads the list.
          setTimeout(() => this.searchBox?.nativeElement.focus());
          this.setParams({ focus: null });
          return;
        }
        this.search = params.get('search') ?? '';
        this.status = params.get('status') ?? '';
        this.department = params.get('department') ?? '';
        this.contractType = params.get('contractType') ?? '';
        this.sort = params.get('sort') ?? 'newest';
        this.page = Math.max(1, Number(params.get('page')) || 1);
        // Leave the box alone while someone is typing in it.
        if (document.activeElement !== this.searchBox?.nativeElement) this.searchText = this.search;
        this.load();
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe(); // stop listening to the URL and the search box
  }

  /** Asks the API for the employees that match the current filters. */
  load(): void {
    this.loading = true;
    this.error = '';
    this.api
      .get<Page<Employee>>('/employees', {
        search: this.search,
        status: this.status,
        department: this.department,
        contractType: this.contractType,
        sort: this.sort,
        page: this.page,
        limit: this.limit,
      })
      .subscribe({
        next: (res) => {
          // The last person of the last page was deleted: step back one page.
          if (!res.data.length && res.page > 1) {
            this.goToPage(res.pages);
            return;
          }
          this.result = res;
          this.loading = false;
        },
        error: (e) => {
          this.error = errorMessage(e);
          this.loading = false;
        },
      });
  }

  /** Merges changes into the URL's query string. null removes a key. */
  setParams(changes: Record<string, string | number | null>): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: changes, queryParamsHandling: 'merge', replaceUrl: true });
  }

  /** A chip changed: put the new value in the URL and go back to page 1. */
  setFilter(key: FilterKey, value: string): void {
    const isDefault = !value || (key === 'sort' && value === 'newest');
    this.setParams({ [key]: isDefault ? null : value, page: null });
  }

  onType(text: string): void {
    this.typing.next(text);
  }

  clearFilters(): void {
    this.searchText = '';
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  /** True when a filter (not just the sort order) narrows the list. */
  get hasFilters(): boolean {
    return !!(this.search || this.status || this.department || this.contractType);
  }

  /** The line under the title: "9 people in the directory", "2 people match these filters"… */
  get countText(): string {
    if (!this.result) return t('Loading the directory…');
    const n = this.result.total;
    if (this.hasFilters) return t(n === 1 ? '1 person matches these filters' : '{n} people match these filters', { n });
    return t(n === 1 ? '1 person in the directory' : '{n} people in the directory', { n });
  }

  /** "1–15 of 23", shown next to the page buttons. */
  get rangeText(): string {
    if (!this.result?.total) return '';
    const from = (this.result.page - 1) * this.limit + 1;
    return t('{from}–{to} of {total}', { from, to: from + this.result.data.length - 1, total: this.result.total });
  }

  goToPage(page: number): void {
    this.setParams({ page: page > 1 ? page : null });
  }

  setView(view: View): void {
    this.view = view;
    localStorage.setItem('tp.view', view);
  }

  // ----- The ⋮ menu on each card -----

  toggleMenu(id: string, event: MouseEvent): void {
    event.stopPropagation(); // otherwise the document click listener below closes it right away
    this.confirmDelete = null;
    this.openMenu = this.openMenu === id ? null : id;
  }

  // Any click elsewhere on the page, or the Escape key, closes the menu and cancels a delete.
  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeMenus(): void {
    this.openMenu = null;
    this.confirmDelete = null;
  }

  /** DELETE /api/employees/:id. The backend also deletes their leave and attendance records. */
  remove(employee: Employee): void {
    this.deleting = true;
    this.api.delete(`/employees/${employee._id}`).subscribe({
      next: () => {
        this.deleting = false;
        this.closeMenus();
        this.load();
      },
      error: (e) => {
        this.deleting = false;
        this.closeMenus();
        this.error = errorMessage(e);
      },
    });
  }

  /** Lets *ngFor reuse the same element for the same person when the list reloads. */
  trackById(_index: number, employee: Employee): string {
    return employee._id;
  }
}
