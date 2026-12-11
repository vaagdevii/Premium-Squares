import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EMPTY_IMAGE, Founder, Partner, StoredImage } from '../../../../core/models/site.model';
import { SiteService } from '../../../../core/services/site.service';
import { toApiFailure } from '../../../../core/utils/api-error';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { SingleImageInputComponent } from '../../components/single-image-input/single-image-input.component';
import { AdminSiteService } from '../../services/admin-site.service';
import { NoticeService } from '../../services/notice.service';

const MAX_PARTNERS = 24;

/** A partner being edited. The id only keeps the list stable on screen. */
interface PartnerDraft extends Partner {
  id: number;
}

type TextField = 'name' | 'role' | 'message';

@Component({
  selector: 'app-admin-site-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SingleImageInputComponent, LoadingSpinnerComponent, ErrorStateComponent],
  templateUrl: './site-content.component.html',
  styleUrl: './site-content.component.scss'
})
export class SiteContentComponent implements OnInit {
  private readonly api = inject(AdminSiteService);
  private readonly site = inject(SiteService);
  private readonly notices = inject(NoticeService);

  protected readonly status = signal<'loading' | 'error' | 'ready'>('loading');
  protected readonly maxPartners = MAX_PARTNERS;

  protected readonly founder = signal<Founder>({ name: '', role: '', message: '', photo: EMPTY_IMAGE });
  protected readonly savingFounder = signal(false);
  protected readonly founderError = signal('');

  protected readonly partners = signal<PartnerDraft[]>([]);
  protected readonly savingPartners = signal(false);
  protected readonly partnersError = signal('');
  protected readonly partnersSubmitted = signal(false);

  protected readonly whatsappNumber = signal('');

  protected readonly canAddPartner = computed(() => this.partners().length < MAX_PARTNERS);

  private nextId = 1;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.status.set('loading');

    this.api.get().subscribe({
      next: (site) => {
        this.founder.set(site.founder);
        this.partners.set(site.partners.map((partner) => this.draft(partner)));
        this.whatsappNumber.set(site.whatsappNumber);
        this.status.set('ready');
      },
      error: () => this.status.set('error')
    });
  }

  // ── Founder ──────────────────────────────────────────────────────────

  protected setFounderText(field: TextField, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.founder.update((founder) => ({ ...founder, [field]: value }));
  }

  protected setFounderPhoto(photo: StoredImage): void {
    this.founder.update((founder) => ({ ...founder, photo }));
  }

  protected saveFounder(): void {
    if (this.savingFounder()) return;
    this.founderError.set('');
    this.savingFounder.set(true);

    const founder = this.founder();
    this.api
      .saveFounder({
        name: founder.name.trim(),
        role: founder.role.trim(),
        message: founder.message.trim(),
        photo: founder.photo
      })
      .subscribe({
        next: (site) => {
          this.founder.set(site.founder);
          this.site.set(site);
          this.savingFounder.set(false);
          this.notices.success('Founder details saved.');
        },
        error: (error: unknown) => {
          this.founderError.set(toApiFailure(error).message);
          this.savingFounder.set(false);
        }
      });
  }

  // ── Partners ─────────────────────────────────────────────────────────

  protected addPartner(): void {
    if (!this.canAddPartner()) return;
    this.partners.update((partners) => [...partners, this.draft({ name: '', logo: EMPTY_IMAGE, website: '' })]);
  }

  protected setPartnerText(id: number, field: 'name' | 'website', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.patchPartner(id, { [field]: value });
  }

  protected setPartnerLogo(id: number, logo: StoredImage): void {
    this.patchPartner(id, { logo });
  }

  protected movePartner(index: number, step: -1 | 1): void {
    const target = index + step;
    const partners = [...this.partners()];
    if (target < 0 || target >= partners.length) return;
    [partners[index], partners[target]] = [partners[target], partners[index]];
    this.partners.set(partners);
  }

  protected removePartner(id: number): void {
    this.partners.update((partners) => partners.filter((partner) => partner.id !== id));
  }

  protected nameMissing(partner: PartnerDraft): boolean {
    return this.partnersSubmitted() && !partner.name.trim();
  }

  protected websiteInvalid(partner: PartnerDraft): boolean {
    const website = partner.website.trim();
    return this.partnersSubmitted() && website !== '' && !/^https?:\/\/\S+$/i.test(website);
  }

  protected savePartners(): void {
    this.partnersSubmitted.set(true);
    this.partnersError.set('');

    const partners = this.partners();
    if (partners.some((partner) => this.nameMissing(partner) || this.websiteInvalid(partner))) {
      this.partnersError.set('Please correct the highlighted fields.');
      return;
    }
    if (this.savingPartners()) return;
    this.savingPartners.set(true);

    this.api
      .savePartners(partners.map(({ name, logo, website }) => ({ name: name.trim(), logo, website: website.trim() })))
      .subscribe({
        next: (site) => {
          this.partners.set(site.partners.map((partner) => this.draft(partner)));
          this.site.set(site);
          this.partnersSubmitted.set(false);
          this.savingPartners.set(false);
          this.notices.success('Partners saved.');
        },
        error: (error: unknown) => {
          this.partnersError.set(toApiFailure(error).message);
          this.savingPartners.set(false);
        }
      });
  }

  private draft(partner: Partner): PartnerDraft {
    return { ...partner, id: this.nextId++ };
  }

  private patchPartner(id: number, change: Partial<Partner>): void {
    this.partners.update((partners) =>
      partners.map((partner) => (partner.id === id ? { ...partner, ...change } : partner))
    );
  }
}
