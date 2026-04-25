import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '@core/services/api.service';
import {
  EvidenceTier,
  FirmFinancials,
  FirmFinancialsInput,
} from '@core/models/api.models';

/**
 * Firm financials editor — captures the P&L + BS primitives that drive
 * the ROIC driver tree.
 *
 * Each save creates a NEW FirmFinancials row (one per period). The
 * dashboard's driver-tree tile uses the latest period; previous periods
 * are kept for the eventual YoY comparison view.
 */
@Component({
  selector: 'nb-firm-financials',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="max-w-4xl mx-auto space-y-6">
      <header>
        <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
          Firm data · ROIC inputs
        </div>
        <h1 class="font-display text-4xl mt-1">Financial periods</h1>
        <p class="text-midnight-500 mt-2">
          Enter one row per fiscal year. The Dashboard's driver tree uses
          your latest period and applies approved-initiative uplifts for
          the 12-month projection.
        </p>
      </header>

      <!-- New period form -->
      <div class="nb-card p-6">
        <div class="font-display text-lg mb-4">Add a period</div>
        <div class="grid md:grid-cols-3 gap-4">
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Period code
            </span>
            <input class="nb-input mt-1" type="text"
                   [(ngModel)]="form.period_code" placeholder="FY25" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Period-end year
            </span>
            <input class="nb-input mt-1" type="number"
                   [(ngModel)]="form.period_end_year" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Evidence tier
            </span>
            <select class="nb-input mt-1" [(ngModel)]="form.evidence_tier">
              @for (t of tiers; track t) { <option [value]="t">{{ t }}</option> }
            </select>
          </label>

          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Revenue (INR)
            </span>
            <input class="nb-input mt-1 font-mono" type="number"
                   [(ngModel)]="form.revenue" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Operating profit (EBIT)
            </span>
            <input class="nb-input mt-1 font-mono" type="number"
                   [(ngModel)]="form.operating_profit" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Profit before tax
            </span>
            <input class="nb-input mt-1 font-mono" type="number"
                   [(ngModel)]="form.profit_before_tax" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Tax
            </span>
            <input class="nb-input mt-1 font-mono" type="number"
                   [(ngModel)]="form.tax" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Invested capital
            </span>
            <input class="nb-input mt-1 font-mono" type="number"
                   [(ngModel)]="form.invested_capital" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Total assets (asset-intensive sectors)
            </span>
            <input class="nb-input mt-1 font-mono" type="number"
                   [(ngModel)]="form.total_assets" />
          </label>
        </div>

        <div class="flex items-center gap-3 mt-4 pt-4 border-t border-midnight-100">
          <button class="nb-btn-primary" (click)="save()" [disabled]="saving()">
            {{ saving() ? 'Saving…' : 'Save period' }}
          </button>
          <a [routerLink]="['/dashboard']" class="nb-btn-secondary">
            View driver tree
          </a>
          @if (message(); as m) {
            <span class="text-sm"
                  [class.text-success]="!error()"
                  [class.text-danger]="error()">{{ m }}</span>
          }
        </div>
      </div>

      <!-- Existing periods -->
      <div class="nb-card p-6">
        <div class="font-display text-lg mb-4">Saved periods</div>
        @if (rows().length === 0) {
          <div class="text-midnight-500 text-sm">
            No financial periods yet. Add one above to activate the
            driver tree on the Dashboard.
          </div>
        } @else {
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">Period</th>
                <th class="pb-2">Revenue</th>
                <th class="pb-2">EBIT</th>
                <th class="pb-2">PBT</th>
                <th class="pb-2">Tax</th>
                <th class="pb-2">Invested cap.</th>
                <th class="pb-2">Assets</th>
                <th class="pb-2">Tier</th>
              </tr>
            </thead>
            <tbody>
              @for (r of rows(); track r.id) {
                <tr class="border-t border-midnight-100 font-mono text-xs">
                  <td class="py-2">{{ r.period_code }}</td>
                  <td class="py-2">{{ r.revenue | number:'1.0-0' }}</td>
                  <td class="py-2">{{ r.operating_profit | number:'1.0-0' }}</td>
                  <td class="py-2">{{ r.profit_before_tax | number:'1.0-0' }}</td>
                  <td class="py-2">{{ r.tax | number:'1.0-0' }}</td>
                  <td class="py-2">{{ r.invested_capital | number:'1.0-0' }}</td>
                  <td class="py-2">{{ r.total_assets ? (r.total_assets | number:'1.0-0') : '—' }}</td>
                  <td class="py-2"><span [class]="'nb-pill-' + r.evidence_tier">{{ r.evidence_tier }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class FirmFinancialsComponent {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  private firmId = this.route.snapshot.paramMap.get('firmId') ?? '';

  tiers: EvidenceTier[] = ['L0a', 'L0b', 'L1', 'L2', 'L3', 'L4'];

  form: FirmFinancialsInput = {
    period_code: 'FY25',
    period_end_year: new Date().getFullYear(),
    revenue: 0,
    operating_profit: 0,
    profit_before_tax: 0,
    tax: 0,
    invested_capital: 1,
    total_assets: undefined,
    evidence_tier: 'L0a',
    source: 'owner_input',
  };

  rows = signal<FirmFinancials[]>([]);
  saving = signal(false);
  message = signal<string | null>(null);
  error = signal(false);

  constructor() { this.reload(); }

  private reload(): void {
    if (!this.firmId) return;
    this.api.listFirmFinancials(this.firmId).subscribe({
      next: (rs) => this.rows.set(rs),
    });
  }

  save(): void {
    if (!this.firmId) return;
    this.saving.set(true);
    this.message.set(null);
    this.error.set(false);
    this.api.createFirmFinancials(this.firmId, this.form).subscribe({
      next: () => {
        this.message.set('Period saved.');
        this.reload();
      },
      error: (e) => {
        this.error.set(true);
        this.message.set(e?.error?.message ?? 'Save failed');
      },
      complete: () => this.saving.set(false),
    });
  }
}
