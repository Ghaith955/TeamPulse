import { APP_INITIALIZER, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AuthInterceptor } from './core/auth.interceptor';
import { AuthService } from './core/auth.service';
import { AvatarComponent } from './shared/avatar.component';
import { EmployeeCardComponent } from './shared/employee-card/employee-card.component';
import { IconComponent } from './shared/icon.component';
import { AttendanceComponent } from './pages/attendance/attendance.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { DepartmentsComponent } from './pages/departments/departments.component';
import { EmployeeDetailComponent } from './pages/employee-detail/employee-detail.component';
import { EmployeeFormComponent } from './pages/employee-form/employee-form.component';
import { EmployeeListComponent } from './pages/employee-list/employee-list.component';
import { LeavesComponent } from './pages/leaves/leaves.component';
import { LoginComponent } from './pages/login/login.component';

/**
 * The root module: lists every component of the app (declarations), the Angular
 * features they use (imports) and app-wide services (providers).
 */
@NgModule({
  declarations: [
    AppComponent,
    IconComponent,
    AvatarComponent,
    EmployeeCardComponent,
    LoginComponent,
    DashboardComponent,
    EmployeeListComponent,
    EmployeeDetailComponent,
    EmployeeFormComponent,
    DepartmentsComponent,
    LeavesComponent,
    AttendanceComponent,
  ],
  imports: [
    BrowserModule,
    HttpClientModule, // HttpClient, used by ApiService
    FormsModule, // ngModel and template-driven forms
    AppRoutingModule,
  ],
  providers: [
    // Every HTTP request passes through AuthInterceptor (adds the session cookie).
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    // Before the first page shows, ask the backend whether a session already exists,
    // so a page refresh doesn't send a signed-in user back to the sign-in screen.
    {
      provide: APP_INITIALIZER,
      useFactory: (auth: AuthService) => () => auth.restoreSession(),
      deps: [AuthService],
      multi: true,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
