import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SITE } from '../../../../core/config/site.config';
import { safeReturnPath } from '../../../../core/guards/admin.guard';
import { AuthService } from '../../../../core/services/auth.service';
import { toApiFailure } from '../../../../core/utils/api-error';

@Component({
  selector: 'app-admin-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly siteName = SITE.name;
  protected readonly logo = SITE.logo;
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.maxLength(200)]]
  });

  /** True while no admin account exists, so this page creates the first one. */
  protected readonly setupMode = signal(false);
  protected readonly setupForm = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/)]],
    again: ['', [Validators.required]]
  });

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.auth.setupNeeded().subscribe((needed) => this.setupMode.set(needed));
  }

  protected setupInvalid(name: 'name' | 'email' | 'password' | 'again'): boolean {
    const control = this.setupForm.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected passwordsDiffer(): boolean {
    const { password, again } = this.setupForm.getRawValue();
    return this.submitted() && again !== '' && password !== again;
  }

  protected createAccount(): void {
    this.submitted.set(true);
    const { name, email, password, again } = this.setupForm.getRawValue();
    if (this.setupForm.invalid || password !== again || this.submitting()) return;

    this.error.set('');
    this.submitting.set(true);

    this.auth.setup(name.trim(), email.trim(), password).subscribe({
      next: () => void this.router.navigateByUrl('/admin/dashboard'),
      error: (error: unknown) => {
        const failure = toApiFailure(error);
        this.error.set(failure.message);
        // Someone else finished setup first: fall back to signing in.
        if (failure.code === 'SETUP_DONE') this.setupMode.set(false);
        this.submitted.set(false);
        this.submitting.set(false);
      }
    });
  }

  protected invalid(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.submitting()) return;

    this.error.set('');
    this.submitting.set(true);

    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
      next: () => {
        const returnTo = safeReturnPath(this.route.snapshot.queryParamMap.get('returnTo'));
        void this.router.navigateByUrl(returnTo);
      },
      error: (error: unknown) => {
        this.error.set(toApiFailure(error).message);
        this.form.controls.password.reset();
        this.submitted.set(false);
        this.submitting.set(false);
      }
    });
  }
}
