import { Component } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { t } from '../../core/i18n';

/**
 * The sign-in screen. Only the single HR account can sign in (its email and
 * password live in backend/.env).
 *
 * Flow: submit() -> AuthService.login() -> POST /api/auth/login
 *       -> the backend checks the password and sets the session cookie
 *       -> we go to the dashboard.
 */
@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  // Bound to the inputs with [(ngModel)].
  email = '';
  password = '';

  showPassword = false; // the eye button switches the input between hidden and visible text
  loading = false; // true while waiting for the backend; disables the button
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  submit(form: NgForm): void {
    if (this.loading) return;
    if (form.invalid) {
      form.control.markAllAsTouched(); // shows the red borders on empty fields
      this.error = t('Enter your email and password.');
      return;
    }
    this.loading = true;
    this.error = '';
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => {
        // e.g. "Wrong email or password", or "Too many attempts..." after 10 failures.
        this.error = errorMessage(e);
        this.loading = false;
      },
    });
  }
}
