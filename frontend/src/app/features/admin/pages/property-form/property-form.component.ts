import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PROPERTY_STATUSES, PROPERTY_TYPES } from '../../../../core/config/property-options';
import { FieldError } from '../../../../core/models/api.model';
import { Property, PropertyImage, PropertyInput, PropertyStatus, PropertyType } from '../../../../core/models/property.model';
import { toApiFailure } from '../../../../core/utils/api-error';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ImageUploaderComponent } from '../../components/image-uploader/image-uploader.component';
import { TagInputComponent } from '../../components/tag-input/tag-input.component';
import { AdminPropertyService } from '../../services/admin-property.service';
import { NoticeService } from '../../services/notice.service';

type FieldName = 'name' | 'location' | 'city' | 'state' | 'price' | 'area' | 'bedrooms' | 'bathrooms' | 'description' | 'mapUrl';

function webAddress(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value.trim();
  return value === '' || /^https?:\/\/\S+$/i.test(value) ? null : { webAddress: true };
}

function wholeNumber(control: AbstractControl<number | null>): ValidationErrors | null {
  return control.value === null || Number.isInteger(control.value) ? null : { wholeNumber: true };
}

const MESSAGES: Record<string, string> = {
  required: 'This field is required.',
  minlength: 'This is too short.',
  maxlength: 'This is too long.',
  min: 'Enter a value that is not below the minimum.',
  max: 'This value is too large.',
  webAddress: 'Enter a full address starting with http:// or https://',
  wholeNumber: 'Enter a whole number.'
};

@Component({
  selector: 'app-admin-property-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ImageUploaderComponent,
    TagInputComponent,
    LoadingSpinnerComponent,
    ErrorStateComponent
  ],
  templateUrl: './property-form.component.html',
  styleUrl: './property-form.component.scss'
})
export class PropertyFormComponent implements OnInit {
  /** Bound from the route. Absent when adding a new property. */
  readonly id = input<string>();

  private readonly api = inject(AdminPropertyService);
  private readonly notices = inject(NoticeService);
  private readonly router = inject(Router);

  protected readonly types = PROPERTY_TYPES;
  protected readonly statuses = PROPERTY_STATUSES;

  protected readonly editing = computed(() => Boolean(this.id()));
  protected readonly loadState = signal<'loading' | 'error' | 'ready'>('loading');
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly formError = signal('');
  protected readonly slug = signal('');
  /** Messages returned by the API, keyed by field. */
  private readonly serverErrors = signal<Record<string, string>>({});

  protected readonly images = signal<PropertyImage[]>([]);
  protected readonly cover = signal('');
  protected readonly amenities = signal<string[]>([]);
  protected readonly features = signal<string[]>([]);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    location: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    state: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    price: [null as number | null, [Validators.required, Validators.min(0), Validators.max(1e12)]],
    propertyType: ['Apartment' as PropertyType, Validators.required],
    status: ['Available' as PropertyStatus, Validators.required],
    bedrooms: [null as number | null, [Validators.min(0), Validators.max(50), wholeNumber]],
    bathrooms: [null as number | null, [Validators.min(0), Validators.max(50), wholeNumber]],
    area: [null as number | null, [Validators.required, Validators.min(1), Validators.max(1e9)]],
    description: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(6000)]],
    mapUrl: ['', [webAddress, Validators.maxLength(2000)]],
    featured: [false]
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    const id = this.id();
    if (!id) {
      this.loadState.set('ready');
      return;
    }

    this.loadState.set('loading');
    this.api.byId(id).subscribe({
      next: (property) => {
        this.fill(property);
        this.loadState.set('ready');
      },
      error: () => this.loadState.set('error')
    });
  }

  /** The message to show under a field, or an empty string when it is fine. */
  protected errorFor(name: FieldName): string {
    const server = this.serverErrors()[name];
    if (server) return server;

    const control = this.form.controls[name];
    if (!control.errors || !(control.touched || this.submitted())) return '';
    const [key] = Object.keys(control.errors);
    if (name === 'description' && key === 'minlength') return 'Write at least 20 characters.';
    return MESSAGES[key] ?? 'Check this value.';
  }

  protected submit(): void {
    this.submitted.set(true);
    this.serverErrors.set({});
    this.formError.set('');

    if (this.form.invalid) {
      this.formError.set('Please correct the highlighted fields.');
      this.focusFirstInvalid();
      return;
    }
    if (this.saving()) return;

    this.saving.set(true);
    const input = this.toInput();
    const id = this.id();
    const request = id ? this.api.update(id, input) : this.api.create(input);

    request.subscribe({
      next: (property) => {
        this.notices.success('"' + property.name + '" was ' + (id ? 'updated.' : 'added.'));
        void this.router.navigate(['/admin/properties']);
      },
      error: (error: unknown) => {
        const failure = toApiFailure(error);
        this.applyServerErrors(failure.fields);
        this.formError.set(failure.message);
        this.saving.set(false);
      }
    });
  }

  private fill(property: Property): void {
    this.form.reset({
      name: property.name,
      location: property.location,
      city: property.city,
      state: property.state,
      price: property.price,
      propertyType: property.propertyType,
      status: property.status,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      area: property.area,
      description: property.description,
      mapUrl: property.mapUrl,
      featured: property.featured
    });
    this.images.set(property.images);
    this.cover.set(property.coverImage);
    this.amenities.set(property.amenities);
    this.features.set(property.features);
    this.slug.set(property.slug);
  }

  private toInput(): PropertyInput {
    const value = this.form.getRawValue();
    return {
      name: value.name.trim(),
      location: value.location.trim(),
      city: value.city.trim(),
      state: value.state.trim(),
      price: value.price ?? 0,
      propertyType: value.propertyType,
      status: value.status,
      bedrooms: value.bedrooms,
      bathrooms: value.bathrooms,
      area: value.area ?? 0,
      description: value.description.trim(),
      mapUrl: value.mapUrl.trim(),
      featured: value.featured,
      amenities: this.amenities(),
      features: this.features(),
      images: this.images(),
      coverImage: this.cover()
    };
  }

  private applyServerErrors(fields: FieldError[]): void {
    const errors: Record<string, string> = {};
    for (const field of fields) {
      // "images.0.url" and similar belong to the photos section.
      const key = field.field.split('.')[0];
      errors[key] ??= field.message;
    }
    this.serverErrors.set(errors);
  }

  private focusFirstInvalid(): void {
    const names = Object.keys(this.form.controls) as (keyof typeof this.form.controls)[];
    const first = names.find((name) => this.form.controls[name].invalid);
    if (first && typeof document !== 'undefined') document.getElementById('property-' + first)?.focus();
  }
}
