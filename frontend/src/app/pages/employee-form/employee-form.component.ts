import { Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { localDay } from '../../core/dates';
import { CONTRACT_LABELS, STATUS_LABELS } from '../../core/labels';
import { ContractType, Department, Employee, EmployeeDetail, EmployeeStatus } from '../../core/models';
import { CardPerson } from '../../shared/employee-card/employee-card.component';
import { t } from '../../core/i18n';

/** The form's fields. Dates are 'YYYY-MM-DD' strings, the format of <input type="date">. */
interface EmployeeFormModel {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  photo: string;
  jobTitle: string;
  department: string; // department id, '' for none
  hireDate: string;
  contractType: ContractType;
  status: EmployeeStatus;
  salary: number | null;
  birthDate: string;
  gender: '' | 'male' | 'female' | 'other';
  address: string;
}

/**
 * Add an employee (/employees/new) or edit one (/employees/:id/edit).
 * One form serves both: when the URL has an id, the person is loaded first and
 * saving sends PUT /api/employees/:id instead of POST /api/employees.
 *
 * Next to the form, a live preview shows the card as it will look in the directory.
 */
@Component({
  selector: 'app-employee-form',
  templateUrl: './employee-form.component.html',
  styleUrls: ['./employee-form.component.css'],
})
export class EmployeeFormComponent implements OnInit {
  id: string | null = null; // null while adding a new employee

  // Every input is bound to one of these fields with [(ngModel)].
  model: EmployeeFormModel = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    photo: '',
    jobTitle: '',
    department: '',
    hireDate: localDay(),
    contractType: 'full-time',
    status: 'active',
    salary: null,
    birthDate: '',
    gender: '',
    address: '',
  };

  departments: Department[] = [];
  loading = false; // loading the person to edit
  saving = false;
  error = '';

  // Options for the pill-style radio buttons, built from the label maps.
  readonly contracts = Object.entries(CONTRACT_LABELS).map(([value, label]) => ({ value, label }));
  readonly statuses = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }));

  constructor(private api: ApiService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    // snapshot = the URL as it is right now; this page doesn't need to react to later changes.
    this.id = this.route.snapshot.paramMap.get('id');
    this.api.get<Department[]>('/departments').subscribe({ next: (d) => (this.departments = d), error: () => {} });
    if (this.id) this.loadEmployee(this.id);
  }

  /** Fills the form with the person being edited. */
  private loadEmployee(id: string): void {
    this.loading = true;
    this.api.get<EmployeeDetail>(`/employees/${id}`).subscribe({
      next: ({ employee: e }) => {
        // API values -> form values: '' for anything missing, dates cut down to YYYY-MM-DD.
        this.model = {
          firstName: e.firstName,
          lastName: e.lastName,
          email: e.email,
          phone: e.phone ?? '',
          photo: e.photo ?? '',
          jobTitle: e.jobTitle ?? '',
          department: e.department?._id ?? '',
          hireDate: e.hireDate ? e.hireDate.slice(0, 10) : '',
          contractType: e.contractType,
          status: e.status,
          salary: e.salary ?? null,
          birthDate: e.birthDate ? e.birthDate.slice(0, 10) : '',
          gender: e.gender ?? '',
          address: e.address ?? '',
        };
        this.loading = false;
      },
      error: (err) => {
        this.error = errorMessage(err);
        this.loading = false;
      },
    });
  }

  /** Runs on submit. Angular has already checked the rules written on the inputs (required, email…). */
  save(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched(); // reveals the message under each field that needs fixing
      this.error = t('A few fields need attention. They are marked in red.');
      return;
    }
    this.saving = true;
    this.error = '';
    const body = this.toBody();
    const request = this.id ? this.api.put<Employee>(`/employees/${this.id}`, body) : this.api.post<Employee>('/employees', body);
    request.subscribe({
      next: (saved) => this.router.navigate(['/employees', saved._id]),
      error: (e) => {
        this.error = errorMessage(e); // e.g. "That email is already in use"
        this.saving = false;
      },
    });
  }

  /** Form values -> request body. Empty optional fields are sent as null, which clears them on an edit. */
  private toBody(): Record<string, unknown> {
    const m = this.model;
    const orNull = (value: string) => value.trim() || null;
    return {
      firstName: m.firstName.trim(),
      lastName: m.lastName.trim(),
      email: m.email.trim(),
      phone: orNull(m.phone),
      photo: orNull(m.photo),
      jobTitle: orNull(m.jobTitle),
      department: m.department || null,
      hireDate: m.hireDate,
      contractType: m.contractType,
      status: m.status,
      salary: m.salary ?? null,
      birthDate: m.birthDate || null,
      gender: m.gender || null,
      address: orNull(m.address),
    };
  }

  get title(): string {
    if (!this.id) return t('New employee');
    return this.model.firstName ? t('Edit {name}', { name: `${this.model.firstName} ${this.model.lastName}` }) : t('Edit employee');
  }

  /** The preview card, rebuilt from what is typed so far. */
  get preview(): CardPerson {
    const m = this.model;
    return {
      firstName: m.firstName.trim() || t('First'),
      lastName: m.lastName.trim() || t('Last name'),
      photo: m.photo.trim() || null,
      jobTitle: m.jobTitle.trim(),
      status: m.status,
      email: m.email.trim() || 'name@company.com',
      phone: m.phone.trim(),
      department: this.departments.find((d) => d._id === m.department) ?? null,
      hireDate: m.hireDate ? `${m.hireDate}T00:00:00Z` : null,
    };
  }
}
