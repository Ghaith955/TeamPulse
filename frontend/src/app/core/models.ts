/**
 * The shapes of the data the API sends back. They mirror the Mongoose models in
 * backend/src/models, so TypeScript can catch mistakes like `employee.fristName`
 * at compile time instead of showing "undefined" on screen.
 */
export type EmployeeStatus = 'active' | 'on-leave' | 'left';
export type ContractType = 'full-time' | 'part-time' | 'intern';
export type LeaveType = 'annual' | 'sick' | 'unpaid' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

/** The signed-in HR account (GET /api/auth/me). */
export interface User {
  id: string;
  email: string;
  name: string;
}

/** A short version of an employee, used when another record points to one (populate() in the backend). */
export interface PersonRef {
  _id: string;
  firstName: string;
  lastName: string;
  photo?: string;
  jobTitle?: string;
}

export interface Employee extends PersonRef {
  email: string;
  phone?: string;
  address?: string;
  birthDate?: string;
  gender?: 'male' | 'female' | 'other';
  department?: { _id: string; name: string } | null;
  hireDate: string;
  salary?: number;
  contractType: ContractType;
  status: EmployeeStatus;
}

export interface Department {
  _id: string;
  name: string;
  manager?: PersonRef | null;
  headcount: number; // employees in this department who haven't left
}

export interface Leave {
  _id: string;
  employee: PersonRef | null;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason?: string;
  status: LeaveStatus;
  createdAt: string;
}

export interface Attendance {
  _id: string;
  employee: PersonRef | null;
  date: string; // YYYY-MM-DD
  checkIn: string;
  checkOut?: string;
}

export interface DashboardStats {
  total: number;
  active: number;
  newHires: number;
  onLeaveToday: number;
  pendingLeaves: number;
  presentToday: number;
  byDepartment: { department: string; count: number }[];
}

/** One page of a paginated list (GET /api/employees). */
export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  pages: number;
}

/** GET /api/employees/:id returns the person plus their recent history. */
export interface EmployeeDetail {
  employee: Employee;
  leaves: Leave[];
  attendance: Attendance[];
}
