import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContactMessage, ContactMessageRecord } from '../../../core/models';
import { ContactService } from '../../../core/services/contact.service';
import { Loadable, downloadCsv } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { dateTimeLabel } from '../../admin-shared';

const SUBJECT_LABEL: Record<ContactMessage['subject'], string> = {
  GENERAL: 'General',
  BULK_ORDER: 'Bulk order',
  SUBSCRIPTION: 'Subscription',
  FEEDBACK: 'Feedback',
};

@Component({
  selector: 'app-admin-enquiries',
  imports: [FormsModule, LoaderComponent, ErrorStateComponent, ModalComponent],
  template: `
    <div class="adm-page">
      <div class="adm-head">
        <div>
          <h2>Enquiries</h2>
          <p>Messages sent from the Contact page, newest first (the latest 200).</p>
        </div>
        <div class="adm-head__actions">
          <button type="button" class="btn btn-light btn-sm" (click)="messages.reload()" [disabled]="messages.loading()"><i class="bi bi-arrow-clockwise"></i> Refresh</button>
          <button type="button" class="btn btn-light btn-sm" (click)="exportCsv()" [disabled]="!filtered().length"><i class="bi bi-download"></i> Export CSV</button>
        </div>
      </div>

      <div class="adm-toolbar">
        <label class="input-icon">
          <i class="bi bi-search"></i>
          <span class="visually-hidden">Search enquiries</span>
          <input class="input" type="search" placeholder="Name, email, mobile or text" [ngModel]="search()" (ngModelChange)="search.set($event)" />
        </label>
        <select class="select" [ngModel]="subject()" (ngModelChange)="subject.set($event)" aria-label="Subject">
          <option value="">All subjects</option>
          @for (s of subjects; track s[0]) {
            <option [value]="s[0]">{{ s[1] }}</option>
          }
        </select>
      </div>

      @if (messages.loading() && !messages.data().length) {
        <app-loader label="Loading enquiries…" />
      } @else if (messages.error()) {
        <app-error-state title="Couldn't load enquiries" [message]="messages.error()!" (retry)="messages.reload()" />
      } @else {
        <div class="table-wrap">
          <table class="table adm-table">
            <thead>
              <tr>
                <th>Received</th>
                <th>From</th>
                <th>Subject</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              @for (m of filtered(); track m.id) {
                <tr class="is-clickable" (click)="selected.set(m)">
                  <td class="text-muted" style="white-space: nowrap">{{ when(m.createdAt) }}</td>
                  <td>
                    <div class="adm-cell-main">
                      <strong>{{ m.name }}</strong>
                      <small>{{ m.mobile }} · {{ m.email }}</small>
                    </div>
                  </td>
                  <td><span class="badge" [class.badge--primary]="m.subject === 'BULK_ORDER'" [class.badge--info]="m.subject === 'SUBSCRIPTION'">{{ label(m) }}</span></td>
                  <td class="text-sm" style="max-width: 420px">{{ m.message.length > 140 ? m.message.slice(0, 140) + '…' : m.message }}</td>
                </tr>
              } @empty {
                <tr class="adm-empty-row"><td colspan="4">No enquiries yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    <app-modal [open]="!!selected()" [title]="selected() ? label(selected()!) + ' · ' + selected()!.reference : ''" (closed)="selected.set(null)">
      @if (selected(); as m) {
        <div class="stack">
          <dl class="adm-dl">
            <dt>From</dt>
            <dd>{{ m.name }}</dd>
            <dt>Mobile</dt>
            <dd><a [href]="'tel:' + m.mobile">{{ m.mobile }}</a> · <a [href]="'https://wa.me/91' + m.mobile" target="_blank" rel="noopener">WhatsApp</a></dd>
            <dt>Email</dt>
            <dd><a [href]="'mailto:' + m.email + '?subject=' + encode('Re: your enquiry ' + m.reference)">{{ m.email }}</a></dd>
            <dt>Received</dt>
            <dd>{{ when(m.createdAt) }}</dd>
          </dl>
          <p style="white-space: pre-line" class="mb-0">{{ m.message }}</p>
        </div>
      }
    </app-modal>
  `,
})
export class AdminEnquiriesComponent {
  private readonly contact = inject(ContactService);

  protected readonly subjects = Object.entries(SUBJECT_LABEL);
  protected readonly messages = new Loadable<ContactMessageRecord[]>([]);
  protected readonly search = signal('');
  protected readonly subject = signal('');
  protected readonly selected = signal<ContactMessageRecord | null>(null);

  protected readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.messages
      .data()
      .filter((m) => !this.subject() || m.subject === this.subject())
      .filter((m) => !term || [m.name, m.email, m.mobile, m.message, m.reference].some((v) => v.toLowerCase().includes(term)));
  });

  constructor() {
    this.messages.load(() => this.contact.list());
  }

  protected label(m: ContactMessageRecord): string {
    return SUBJECT_LABEL[m.subject] ?? m.subject;
  }

  protected when(iso: string): string {
    return dateTimeLabel(iso);
  }

  protected encode(text: string): string {
    return encodeURIComponent(text);
  }

  protected exportCsv(): void {
    downloadCsv(
      'enquiries',
      ['Received', 'Reference', 'Name', 'Email', 'Mobile', 'Subject', 'Message'],
      this.filtered().map((m) => ({
        Received: dateTimeLabel(m.createdAt),
        Reference: m.reference,
        Name: m.name,
        Email: m.email,
        Mobile: m.mobile,
        Subject: this.label(m),
        Message: m.message,
      })),
    );
  }
}
