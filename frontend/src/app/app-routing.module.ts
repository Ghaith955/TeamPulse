import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { AttendanceComponent } from './pages/attendance/attendance.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { DepartmentsComponent } from './pages/departments/departments.component';
import { EmployeeDetailComponent } from './pages/employee-detail/employee-detail.component';
import { EmployeeFormComponent } from './pages/employee-form/employee-form.component';
import { EmployeeListComponent } from './pages/employee-list/employee-list.component';
import { LeavesComponent } from './pages/leaves/leaves.component';
import { LoginComponent } from './pages/login/login.component';

/**
 * Which page shows for which URL.
 * - canActivate runs a guard first (core/auth.guard.ts): authGuard sends signed-out
 *   visitors to /login, guestGuard sends a signed-in HR user away from /login.
 * - title sets the browser tab's title.
 * - ":id" is a URL parameter, read in the page with ActivatedRoute.
 */
const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard], title: 'Sign in · TeamPulse' },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard], title: 'Dashboard · TeamPulse' },
  { path: 'employees', component: EmployeeListComponent, canActivate: [authGuard], title: 'Employees · TeamPulse' },
  // 'employees/new' must come before 'employees/:id', or "new" would be read as an id.
  { path: 'employees/new', component: EmployeeFormComponent, canActivate: [authGuard], title: 'New employee · TeamPulse' },
  { path: 'employees/:id', component: EmployeeDetailComponent, canActivate: [authGuard], title: 'Employee · TeamPulse' },
  { path: 'employees/:id/edit', component: EmployeeFormComponent, canActivate: [authGuard], title: 'Edit employee · TeamPulse' },
  { path: 'departments', component: DepartmentsComponent, canActivate: [authGuard], title: 'Departments · TeamPulse' },
  { path: 'leaves', component: LeavesComponent, canActivate: [authGuard], title: 'Leaves · TeamPulse' },
  { path: 'attendance', component: AttendanceComponent, canActivate: [authGuard], title: 'Attendance · TeamPulse' },
  // An empty URL or an unknown one goes to the dashboard (which sends signed-out visitors to /login).
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
];

@NgModule({
  // scrollPositionRestoration: each new page starts at the top.
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
