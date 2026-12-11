import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { toApiFailure } from '../../../../core/utils/api-error';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { AdminSiteService, MailStatus } from '../../services/admin-site.service';
import { NoticeService } from '../../services/notice.service';

const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/;
const APP_PASSWORD = /^[a-z]{16}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Account password and the Gmail details used for enquiry emails. */
@Component({
  selector: 'app-admin-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LoadingSpinnerComponent, ErrorStateComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(AdminSiteService);
  private readonly notices = inject(NoticeService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly status = signal<'loading' | 'error' | 'ready'>('loading');

  // ── Password ─────────────────────────────────────────────────────────
  protected readonly passwordForm = this.fb.group({
    current: ['', [Validators.required, Validators.maxLength(200)]],
    next: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(STRONG_PASSWORD)]],
    again: ['', [Validators.required]]
  });
  protected readonly passwordSubmitted = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly passwordError = signal('');
  protected readonly showPasswords = signal(false);

  // ── Email ────────────────────────────────────────────────────────────
  protected readonly mail = signal<MailStatus | null>(null);
  protected readonly mailForm = this.fb.group({
    gmailUser: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    appPassword: ['', [Validators.maxLength(60)]],
    inbox: ['', [Validators.maxLength(600)]]
  });
  protected readonly mailSubmitted = signal(false);
  protected readonly savingMail = signal(false);
  protected readonly mailError = signal('');
  protected readonly sendingTest = signal(false);
  protected readonly turningOff = signal(false);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.status.set('loading');
    this.api.mailStatus().subscribe({
      next: (mail) => {
        this.showMail(mail);
        this.status.set('ready');
      },
      error: () => this.status.set('error')
    });
  }

  // ── Password ─────────────────────────────────────────────────────────

  protected passwordsDiffer(): boolean {
    const { next, again } = this.passwordForm.getRawValue();
    return this.passwordSubmitted() && again !== '' && next !== again;
  }

  protected passwordInvalid(name: 'current' | 'next' | 'again'): boolean {
    return this.passwordSubmitted() && this.passwordForm.controls[name].invalid;
  }

  protected changePassword(): void {
    this.passwordSubmitted.set(true);
    this.passwordError.set('');

    const { current, next, again } = this.passwordForm.getRawValue();
    if (this.passwordForm.invalid || next !== again || this.savingPassword()) return;

    this.savingPassword.set(true);
    this.auth.changePassword(current, next).subscribe({
      next: () => {
        this.passwordForm.reset();
        this.passwordSubmitted.set(false);
        this.savingPassword.set(false);
        this.notices.success('Password changed. Other devices have been signed out.');
      },
      error: (error: unknown) => {
        this.passwordError.set(toApiFailure(error).message);
        this.savingPassword.set(false);
      }
    });
  }

  // ── Email ────────────────────────────────────────────────────────────

  /** The app password may be left empty only when one is already saved for this address. */
  protected appPasswordInvalid(): boolean {
    if (!this.mailSubmitted()) return false;
    const { gmailUser, appPassword } = this.mailForm.getRawValue();
    const typed = appPassword.replace(/\s+/g, '');
    if (typed) return !APP_PASSWORD.test(typed);

    const saved = this.mail();
    return !(saved?.enabled && saved.gmailUser === gmailUser.trim().toLowerCase());
  }

  protected inboxInvalid(): boolean {
    return this.mailSubmitted() && this.inboxList().some((address) => !EMAIL.test(address));
  }

  protected gmailInvalid(): boolean {
    return this.mailSubmitted() && this.mailForm.controls.gmailUser.invalid;
  }

  protected saveMail(): void {
    this.mailSubmitted.set(true);
    this.mailError.set('');
    if (this.gmailInvalid() || this.appPasswordInvalid() || this.inboxInvalid() || this.savingMail()) return;

    const { gmailUser, appPassword } = this.mailForm.getRawValue();
    this.savingMail.set(true);
    this.api
      .saveMail({ gmailUser: gmailUser.trim(), appPassword: appPassword.replace(/\s+/g, ''), inbox: this.inboxList() })
      .subscribe({
        next: (mail) => {
          this.showMail(mail);
          this.savingMail.set(false);
          this.notices.success('Email settings saved. Send a test email to check them.');
        },
        error: (error: unknown) => {
          this.mailError.set(toApiFailure(error).message);
          this.savingMail.set(false);
        }
      });
  }

  protected sendTestEmail(): void {
    if (this.sendingTest()) return;
    this.sendingTest.set(true);

    this.api.sendTestEmail().subscribe({
      next: (message) => {
        this.sendingTest.set(false);
        this.notices.success(message);
      },
      error: (error: unknown) => {
        this.sendingTest.set(false);
        this.notices.error(toApiFailure(error).message);
      }
    });
  }

  protected turnOff(): void {
    if (this.turningOff()) return;
    this.turningOff.set(true);

    this.api.turnOffMail().subscribe({
      next: (mail) => {
        this.showMail(mail);
        this.turningOff.set(false);
        this.notices.success('Enquiry emails turned off. Enquiries are still saved here.');
      },
      error: (error: unknown) => {
        this.turningOff.set(false);
        this.notices.error(toApiFailure(error).message);
      }
    });
  }

  private inboxList(): string[] {
    return this.mailForm.controls.inbox.value
      .split(/[\s,;]+/)
      .map((address) => address.trim().toLowerCase())
      .filter(Boolean);
  }

  private showMail(mail: MailStatus): void {
    this.mail.set(mail);
    this.mailSubmitted.set(false);
    this.mailForm.reset({
      gmailUser: mail.gmailUser,
      appPassword: '',
      // When enquiries go to the sending address itself, the field stays empty.
      inbox: mail.inbox.filter((address) => address !== mail.gmailUser || mail.inbox.length > 1).join(', ')
    });
  }
}
