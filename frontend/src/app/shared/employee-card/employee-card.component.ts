import { Component, HostBinding, Input } from '@angular/core';
import { STATUS_LABELS } from '../../core/labels';
import { EmployeeStatus } from '../../core/models';

/** What the card needs to know. An Employee from the API already has this shape. */
export interface CardPerson {
  _id?: string;
  firstName: string;
  lastName: string;
  photo?: string | null;
  jobTitle?: string | null;
  status: EmployeeStatus;
  email: string;
  phone?: string | null;
  department?: { name: string } | null;
  hireDate?: string | null;
}

/**
 * <app-employee-card [person]="employee"></app-employee-card>
 *
 * The employee card from the design: photo or initials, name, role, status,
 * contact details, and a lavender block with department and joining date.
 * Used in two places: the employee grid, and the live preview next to the
 * employee form.
 *
 * Anything written between the tags (the ⋮ menu on the grid) appears in the
 * card's top-right corner, through <ng-content> in the template.
 */
@Component({
  selector: 'app-employee-card',
  templateUrl: './employee-card.component.html',
  styleUrls: ['./employee-card.component.css'],
})
export class EmployeeCardComponent {
  @Input() person!: CardPerson; // "!" tells TypeScript the parent always provides it
  /** true on the grid: the whole card opens the profile. false for the form preview. */
  @Input() linked = true;

  readonly statusLabels = STATUS_LABELS;

  // @HostBinding puts classes on the <app-employee-card> element itself.
  @HostBinding('class.card') readonly isCard = true;
  @HostBinding('class.is-linked') get isLinked(): boolean {
    return this.linked && !!this.person?._id;
  }
}
