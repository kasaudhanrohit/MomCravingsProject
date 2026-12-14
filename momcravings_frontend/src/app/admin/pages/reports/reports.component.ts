import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { CustomerSubscription, Order, ReportType } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { Loadable, REPORT_TYPES, buildReport, downloadCsv } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { DateRange, RANGE_PRESETS, RangePreset, dayLabel, rangeFor, rangeProblem, rangeSlug } from '../../admin-shared';

/** Columns holding rupee amounts; everything else is shown as is. */
const MONEY = new Set(['Discount', 'Delivery', 'Revenue', 'Amount', 'Collected', 'Due']);

interface ReportData {
  orders: Order[];
  subscriptions: CustomerSubscription[];
}

@Component({
  selector: 'app-admin-reports',
  imports: [FormsModule, LoaderComponent, ErrorStateComponent, InrPipe],
  template: `
    <div class="adm-page">
      <div class="adm-head">
        <div>
          <h2>Reports</h2>
          <p>Sales and collections for any period of up to 120 days. Cancelled orders are left out of sales.</p>
        </div>
        <button type="button" class="btn btn-light btn-sm" (click)="exportCsv()" [disabled]="!report()?.rows?.length"><i class="bi bi-download"></i> Export CSV</button>
      </div>

      <div class="adm-toolbar">
        <select class="select" [ngModel]="type()" (ngModelChange)="type.set($event)" aria-label="Report">
          @for (r of types; track r.type) {
            <option [value]="r.type">{{ r.label }}</option>
          }
        </select>
        <select class="select" [ngModel]="preset()" (ngModelChange)="choosePreset($event)" aria-label="Period">
          @for (p of presets; track p.id) {
            <option [value]="p.id">{{ p.label }}</option>
          }
        </select>
        @if (preset() === 'custom') {
          <input class="input" type="date" [ngModel]="custom().from" (ngModelChange)="setCustom('from', $event)" aria-label="From" />
          <input class="input" type="date" [ngModel]="custom().to" (ngModelChange)="setCustom('to', $event)" aria-label="To" />
          <button type="button" class="btn btn-primary btn-sm" (click)="applyCustom()">Show</button>
          @if (problem()) {
            <span class="field-error">{{ problem() }}</span>
          }
        }
      </div>

      @if (data.loading() && !data.data()) {
        <app-loader label="Preparing the report…" />
      } @else if (data.error()) {
        <app-error-state title="Couldn't load the report" [message]="data.error()!" (retry)="data.reload()" />
      } @else if (report(); as r) {
        <section class="adm-card">
          <div class="adm-card__head">
            <div>
              <h3>{{ r.title }}</h3>
              <span class="text-muted text-sm">{{ rangeLabel() }} · {{ hint() }}</span>
            </div>
            <strong>Total {{ r.total | inr }}</strong>
          </div>
          @if (r.type === 'ONLINE_COLLECTION') {
            <div class="adm-card__body">
              <div class="adm-note"><i class="bi bi-info-circle"></i> Online payment isn't offered yet: every order and subscription is paid in cash or UPI on delivery. See “Cash / UPI collection”.</div>
            </div>
          } @else {
            <div class="table-wrap">
              <table class="table adm-table">
                <thead>
                  <tr>
                    @for (c of r.columns; track c) {
                      <th [class.num]="isNumeric(c)">{{ c }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of r.rows; track $index) {
                    <tr>
                      @for (c of r.columns; track c) {
                        <td [class.num]="isNumeric(c)">
                          @if (money(c)) {
                            {{ $any(row[c]) | inr }}
                          } @else {
                            {{ row[c] }}
                          }
                        </td>
                      }
                    </tr>
                  } @empty {
                    <tr class="adm-empty-row">
                      <td [attr.colspan]="r.columns.length">Nothing in this period.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class AdminReportsComponent {
  private readonly admin = inject(AdminService);

  protected readonly types = REPORT_TYPES;
  protected readonly presets = RANGE_PRESETS.filter((p) => p.id !== 'tomorrow' && p.id !== 'next7' && p.id !== 'today');
  protected readonly type = signal<ReportType>('DAILY_SALES');
  protected readonly preset = signal<RangePreset>('last30');
  protected readonly custom = signal<DateRange>(rangeFor('last30'));
  protected readonly problem = signal<string | null>(null);
  private readonly range = signal<DateRange>(rangeFor('last30'));

  protected readonly data = new Loadable<ReportData | null>(null);
  protected readonly report = computed(() => {
    const d = this.data.data();
    return d ? buildReport(this.type(), d.orders, d.subscriptions, this.range().from, this.range().to) : null;
  });
  protected readonly hint = computed(() => REPORT_TYPES.find((r) => r.type === this.type())?.hint ?? '');
  protected readonly rangeLabel = computed(() => `${dayLabel(this.range().from)} – ${dayLabel(this.range().to)}`);

  constructor() {
    this.load();
  }

  private load(): void {
    const range = this.range();
    this.data.load(() => forkJoin({ orders: this.admin.orders(range), subscriptions: this.admin.subscriptions() }));
  }

  protected choosePreset(preset: RangePreset): void {
    this.preset.set(preset);
    if (preset !== 'custom') {
      this.range.set(rangeFor(preset));
      this.load();
    } else {
      this.custom.set({ ...this.range() });
    }
  }

  protected setCustom(part: keyof DateRange, value: string): void {
    this.custom.update((r) => ({ ...r, [part]: value }));
  }

  protected applyCustom(): void {
    const problem = rangeProblem(this.custom());
    this.problem.set(problem);
    if (!problem) {
      this.range.set({ ...this.custom() });
      this.load();
    }
  }

  protected money(column: string): boolean {
    return MONEY.has(column);
  }

  protected isNumeric(column: string): boolean {
    return MONEY.has(column) || column === 'Orders' || column === 'Dishes' || column === 'Payments';
  }

  protected exportCsv(): void {
    const r = this.report();
    if (r) {
      downloadCsv(rangeSlug(r.type.toLowerCase().replace(/_/g, '-'), this.range()), r.columns, [...r.rows, { [r.columns[0]]: 'Total', [r.columns[r.columns.length - 1]]: r.total }]);
    }
  }
}
