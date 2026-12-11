import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { EnquiryService } from '../../../core/services/enquiry.service';
import { toApiFailure } from '../../../core/utils/api-error';

type FieldName = 'name' | 'phone' | 'email' | 'locationPreference' | 'message';

/** Accepts the common ways of writing an Indian mobile number. */
function indianMobile(control: AbstractControl<string>): ValidationErrors | null {
  const digits = control.value.replace(/[\s\-().]/g, '');
  return digits === '' || /^(?:\+91|91|0)?[6-9]\d{9}$/.test(digits) ? null : { indianMobile: true };
}

const MESSAGES: Record<FieldName, Record<string, string>> = {
  name: { required: 'Please enter your name.', minlength: 'Please enter your full name.' },
  phone: { required: 'Please enter your phone number.', indianMobile: 'Enter a valid 10-digit mobile number.' },
  email: { email: 'Enter a valid email address.' },
  locationPreference: {},
  message: { required: 'Please tell us how we can help.' }
};

@Component({
  selector: 'app-enquiry-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './enquiry-form.component.html',
  styleUrl: './enquiry-form.component.scss'
})
export class EnquiryFormComponent {
  /** Set when the enquiry is about one property. */
  readonly propertyId = input<string | null>(null);
  readonly propertyName = input('');
  /** Makes field ids unique when two forms share a page. */
  readonly idPrefix = input('enquiry');
  /** A general enquiry needs a message; one about a property does not. */
  readonly messageRequired = input(false);

  private readonly enquiries = inject(EnquiryService);

  protected readonly status = signal<'idle' | 'sending' | 'sent'>('idle');
  protected readonly submitted = signal(false);
  protected readonly error = signal('');
  protected readonly confirmation = signal('');
  private readonly serverErrors = signal<Record<string, string>>({});

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    phone: ['', [Validators.required, indianMobile, Validators.maxLength(20)]],
    email: ['', [Validators.email, Validators.maxLength(254)]],
    locationPreference: ['', [Validators.maxLength(160)]],
    message: ['', [Validators.maxLength(2000)]],
    website: ['']
  });

  protected errorFor(name: FieldName): string {
    const server = this.serverErrors()[name];
    if (server) return server;

    const control = this.form.controls[name];
    if (name === 'message' && this.messageRequired() && this.submitted() && !control.value.trim()) {
      return MESSAGES.message['required'];
    }
    if (!control.errors || !(control.touched || this.submitted())) return '';

    const [key] = Object.keys(control.errors);
    return MESSAGES[name][key] ?? 'Please check this field.';
  }

  protected describedBy(name: FieldName): string | null {
    return this.errorFor(name) ? this.idPrefix() + '-' + name + '-error' : null;
  }

  protected submit(): void {
    this.submitted.set(true);
    this.serverErrors.set({});
    this.error.set('');

    const value = this.form.getRawValue();
    const messageMissing = this.messageRequired() && !value.message.trim();
    if (this.form.invalid || messageMissing || this.status() === 'sending') return;

    this.status.set('sending');

    this.enquiries
      .submit({
        name: value.name.trim(),
        phone: value.phone.trim(),
        email: value.email.trim(),
        propertyId: this.propertyId(),
        locationPreference: value.locationPreference.trim(),
        message: value.message.trim(),
        website: value.website
      })
      .subscribe({
        next: (message) => {
          this.confirmation.set(message);
          this.status.set('sent');
        },
        error: (error: unknown) => {
          const failure = toApiFailure(error);
          const fields: Record<string, string> = {};
          failure.fields.forEach((field) => (fields[field.field] ??= field.message));
          this.serverErrors.set(fields);
          this.error.set(failure.message);
          this.status.set('idle');
        }
      });
  }

  protected reset(): void {
    this.form.reset();
    this.submitted.set(false);
    this.status.set('idle');
  }
}
