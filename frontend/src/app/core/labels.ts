import { ContractType, EmployeeStatus, LeaveStatus, LeaveType } from './models';

/**
 * The database stores short codes ("on-leave", "part-time"); these maps turn
 * them into the words shown on screen. Typed with Record<...> so TypeScript
 * complains if a new code is added in models.ts but forgotten here.
 */
export const STATUS_LABELS: Record<EmployeeStatus, string> = {
  active: 'Active',
  'on-leave': 'On leave',
  left: 'Left',
};

export const CONTRACT_LABELS: Record<ContractType, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  intern: 'Intern',
};

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  annual: 'Annual leave',
  sick: 'Sick leave',
  unpaid: 'Unpaid leave',
  other: 'Other leave',
};

// The API calls a declined request "rejected"; the screen says "Declined".
export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Declined',
};
