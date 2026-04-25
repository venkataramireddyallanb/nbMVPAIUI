import { CommonModule } from '@angular/common';
import { Component, Input, computed, signal } from '@angular/core';
import { DriverTree } from '@core/models/api.models';
import { EvidencePillComponent } from '@shared/components/evidence-pill.component';

/**
 * Driver-tree card — shows ROIC = OM × CT × (1 − ETR) visually.
 *
 * Layout:
 *   Left: big ROIC number with projected delta chip
 *   Right: three factor boxes (OM, CT, ETR) with values + mini labels
 *   Footer (asset-intensive sectors only): ROA strip
 */
@Component({
  selector: 'nb-driver-tree',
  standalone: true,
  imports: [CommonModule, EvidencePillComponent],
  template: `
    @if (data(); as d) {
      @if (!d.current) {
        <div class="text-midnight-500 text-sm py-6 text-center">
          No financial inputs yet. Add FY-end P&L + BS primitives to see your driver tree.
        </div>
      } @else {
        <div class="space-y-4">
          <!-- Header -->
          <div class="flex items-start justify-between">
            <div>
              <div class="text-xs uppercase tracking-widest text-midnight-500">
                Value creation · ROIC
              </div>
              <div class="text-xs text-midnight-400 mt-0.5">
                {{ d.period_code }} · reading from
                {{ d.is_asset_intensive ? 'asset-intensive' : 'service' }} sector
              </div>
            </div>
            <nb-evidence-pill [tier]="d.evidence_tier" />
          </div>

          <!-- Hero ROIC -->
          <div class="flex items-end gap-4">
            <div>
              <div class="text-5xl font-display text-midnight-900 leading-none">
                {{ d.current.roic_pct }}%
              </div>
              <div class="text-xs text-midnight-500 mt-1">
                Current ROIC
              </div>
            </div>
            @if (projectedDelta() !== null) {
              <div class="ml-auto text-right">
                <span class="nb-chip"
                      [class.bg-success]="projectedDelta()! > 0"
                      [class.text-white]="projectedDelta()! > 0"
                      [class.bg-midnight-100]="projectedDelta()! <= 0"
                      [class.text-midnight-700]="projectedDelta()! <= 0">
                  +{{ projectedDelta() }} bps
                </span>
                <div class="text-xs text-midnight-500 mt-1">
                  12-mo projected · {{ d.projected?.roic_pct }}%
                </div>
              </div>
            }
          </div>

          <!-- Factor decomposition: OM × CT × (1 − ETR) -->
          <div class="grid grid-cols-3 gap-3">
            <div class="rounded-xl bg-midnight-50 border border-midnight-100 p-3">
              <div class="text-[10px] uppercase tracking-widest text-midnight-500">
                Op. Margin
              </div>
              <div class="text-xl font-display mt-1">
                {{ d.current.operating_margin_pct }}%
              </div>
              <div class="text-[10px] text-midnight-400 mt-0.5">OP / Revenue</div>
            </div>
            <div class="rounded-xl bg-midnight-50 border border-midnight-100 p-3">
              <div class="text-[10px] uppercase tracking-widest text-midnight-500">
                Cap. Turnover
              </div>
              <div class="text-xl font-display mt-1">
                {{ d.current.capital_turnover }}×
              </div>
              <div class="text-[10px] text-midnight-400 mt-0.5">Revenue / IC</div>
            </div>
            <div class="rounded-xl bg-midnight-50 border border-midnight-100 p-3">
              <div class="text-[10px] uppercase tracking-widest text-midnight-500">
                Eff. Tax Rate
              </div>
              <div class="text-xl font-display mt-1">
                {{ d.current.effective_tax_rate_pct }}%
              </div>
              <div class="text-[10px] text-midnight-400 mt-0.5">Tax / PBT</div>
            </div>
          </div>

          <!-- Identity line -->
          <div class="text-[11px] font-mono text-midnight-500 text-center py-1 border-t border-midnight-100">
            ROIC = {{ d.current.operating_margin_pct }}%
            × {{ d.current.capital_turnover }}
            × (1 − {{ d.current.effective_tax_rate_pct }}%)
            = <span class="text-midnight-900">{{ d.current.roic_pct }}%</span>
          </div>

          <!-- Asset-intensive dual view: add ROA strip -->
          @if (d.is_asset_intensive && d.current.roa_pct !== null) {
            <div class="flex items-center justify-between bg-amber_ink-50
                        border border-amber_ink-100 rounded-xl px-4 py-3">
              <div>
                <div class="text-[10px] uppercase tracking-widest text-amber_ink-700">
                  Asset-intensive dual view
                </div>
                <div class="text-xs text-midnight-500 mt-0.5">
                  ROA = Net Income / Total Assets
                </div>
              </div>
              <div class="text-3xl font-display text-amber_ink-700">
                {{ d.current.roa_pct }}%
              </div>
            </div>
          }
        </div>
      }
    }
  `,
})
export class DriverTreeComponent {
  private _data = signal<DriverTree | null>(null);

  @Input({ required: true })
  set data_(v: DriverTree | null) { this._data.set(v); }

  data = this._data.asReadonly();

  projectedDelta = computed(() => {
    const d = this._data();
    if (!d || !d.projected || !d.current) return null;
    const deltaPct = d.projected.roic_pct - d.current.roic_pct;
    return Math.round(deltaPct * 100); // percentage points → bps
  });
}
