import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { Department, Employee, Page } from '../../core/models';
import { t } from '../../core/i18n';

/** The add / edit panel's fields. id is null when adding a new department. */
interface DepartmentDraft {
  id: string | null;
  name: string;
  manager: string; // employee id, '' for no manager
}

/**
 * Departments: one card per department with its headcount, a row of faces,
 * the manager, and a link to its people in the directory.
 * Add or edit in the panel at the top; delete from the ⋮ menu (the API refuses
 * while people are still in the department, and the page shows why).
 *
 * Data: GET /api/departments (with headcount) and GET /api/employees (for the
 * faces and the manager list), requested together with forkJoin.
 */
@Component({
  selector: 'app-departments',
  templateUrl: './departments.component.html',
  styleUrls: ['./departments.component.css'],
})
export class DepartmentsComponent implements OnInit {
  @ViewChild('nameInput') nameInput?: ElementRef<HTMLInputElement>;

  departments: Department[] = [];
  people: Employee[] = []; // current employees (not those who left)
  private members: Record<string, Employee[]> = {}; // department id -> its people
  loading = true;
  error = '';

  editing: DepartmentDraft | null = null; // the open panel, or null when closed
  saving = false;
  formError = '';

  openMenu: string | null = null; // department whose ⋮ menu is open
  confirmDelete: string | null = null;
  deleting = false;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    forkJoin({
      departments: this.api.get<Department[]>('/departments'),
      people: this.api.get<Page<Employee>>('/employees', { limit: 100, sort: 'name' }),
    }).subscribe({
      next: ({ departments, people }) => {
        this.departments = departments;
        this.people = people.data.filter((p) => p.status !== 'left');
        // Group people by department once, instead of searching on every redraw.
        this.members = {};
        for (const p of this.people) {
          if (p.department) (this.members[p.department._id] ??= []).push(p);
        }
        this.loading = false;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.loading = false;
      },
    });
  }

  membersOf(departmentId: string): Employee[] {
    return this.members[departmentId] ?? [];
  }

  /** "4 departments · 17 people" under the title. */
  get summary(): string {
    if (this.loading && !this.departments.length) return t('Loading…');
    const count = this.departments.length;
    const people = this.departments.reduce((sum, d) => sum + d.headcount, 0);
    return `${count} ${t(count === 1 ? 'department' : 'departments')} · ${people} ${t(people === 1 ? 'person' : 'people')}`;
  }

  // ----- Add / edit panel -----

  startAdd(): void {
    this.openPanel({ id: null, name: '', manager: '' });
  }

  startEdit(d: Department): void {
    this.openPanel({ id: d._id, name: d.name, manager: d.manager?._id ?? '' });
  }

  private openPanel(draft: DepartmentDraft): void {
    this.closeMenus();
    this.editing = draft;
    this.formError = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // The input only exists after Angular redraws, so wait one tick before focusing it.
    setTimeout(() => this.nameInput?.nativeElement.focus());
  }

  /** POST /api/departments (new) or PUT /api/departments/:id (edit). */
  save(form: NgForm): void {
    if (!this.editing) return;
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.formError = t('Give the department a name.');
      return;
    }
    this.saving = true;
    this.formError = '';
    const body = { name: this.editing.name.trim(), manager: this.editing.manager || null };
    const request = this.editing.id
      ? this.api.put(`/departments/${this.editing.id}`, body)
      : this.api.post('/departments', body);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.editing = null;
        this.load();
      },
      error: (e) => {
        this.saving = false;
        this.formError = errorMessage(e); // e.g. "That name is already in use"
      },
    });
  }

  // ----- ⋮ menu and delete -----

  toggleMenu(id: string, event: MouseEvent): void {
    event.stopPropagation();
    this.confirmDelete = null;
    this.openMenu = this.openMenu === id ? null : id;
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeMenus(): void {
    this.openMenu = null;
    this.confirmDelete = null;
  }

  /** DELETE /api/departments/:id. Refused by the API while the department still has people. */
  remove(d: Department): void {
    this.deleting = true;
    this.api.delete(`/departments/${d._id}`).subscribe({
      next: () => {
        this.deleting = false;
        this.closeMenus();
        this.load();
      },
      error: (e) => {
        this.deleting = false;
        this.closeMenus();
        this.error = `${d.name}: ${errorMessage(e)}`;
      },
    });
  }
}
