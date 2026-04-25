import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '@core/services/api.service';
import {
  AssessmentHorizon,
  DimensionCode,
  NRAQuestion,
  NraResult,
  PriorityDriver,
  PriorityMode,
  TransformationType,
} from '@core/models/api.models';

interface NraResultV31 extends NraResult {
  transformation_type: TransformationType | null;
  transformation_secondary: TransformationType | null;
}

const HORIZONS: { code: AssessmentHorizon; label: string; sub: string }[] = [
  { code: 'immediate', label: 'Immediate', sub: '0–3 months' },
  { code: 'short',     label: 'Short',     sub: '3–12 months' },
  { code: 'medium',    label: 'Medium',    sub: '1–3 years' },
  { code: 'long',      label: 'Long',      sub: '3+ years' },
];

const DRIVERS: { code: PriorityDriver; label: string }[] = [
  { code: 'revenue_growth',     label: 'Revenue growth' },
  { code: 'margin',             label: 'Margin' },
  { code: 'working_capital',    label: 'Working capital' },
  { code: 'productivity',       label: 'Productivity' },
  { code: 'market_expansion',   label: 'Market expansion' },
  { code: 'customer_retention', label: 'Customer retention' },
  { code: 'compliance_risk',    label: 'Compliance / risk' },
];

const TRANSFORMATION_LABELS: Record<TransformationType, string> = {
  process:        'Process transformation',
  cx:             'Customer-experience transformation',
  business_model: 'Business-model transformation',
  organisational: 'Organisational transformation',
  digital:        'Digital transformation',
  hybrid:         'Hybrid transformation',
};
import { EvidencePillComponent } from '@shared/components/evidence-pill.component';

interface DimensionBlock {
  code: DimensionCode;
  name: string;
  questions: NRAQuestion[];
}

const DIMENSION_NAMES: Record<DimensionCode, string> = {
  S: 'Strategy & Leadership',
  O: 'Operations & Supply Chain',
  SM: 'Sales & Marketing',
  T: 'Technology',
  SK: 'Skills & Capabilities',
};

/**
 * W1 — 40-question NRA rendered from the real dTAS v2 catalogue.
 * Each question shows its 5-level rubric. Respondents may skip ONE
 * question per dimension (the scoring engine uses the dim's median
 * to fill in the gap).
 */
@Component({
  selector: 'nb-nra',
  standalone: true,
  imports: [CommonModule, FormsModule, EvidencePillComponent],
  template: `
    <div class="max-w-5xl mx-auto space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-500">W1</div>
          <h1 class="font-display text-4xl mt-1">Needs & Readiness Assessment</h1>
          <p class="text-midnight-500 mt-2">
            40 questions across 5 dimensions, ~25 minutes. Up to one
            question per dimension may be skipped.
          </p>
        </div>
        <div class="text-sm text-midnight-500">
          Firm: <span class="font-mono">{{ selectedFirmId() || '(select)' }}</span>
        </div>
      </div>

      @if (loadingCatalogue()) {
        <div class="nb-card p-10 text-center text-midnight-500">
          Loading dTAS v2 catalogue…
        </div>
      } @else {
        <!-- DDExpert v3.1 §7.1 — Horizon + Priority captured BEFORE the 40 Qs -->
        <section class="nb-card p-6">
          <div class="text-xs uppercase tracking-widest text-midnight-500 mb-4">
            Set context · upstream of dTAS
          </div>

          <div class="grid md:grid-cols-2 gap-6">
            <!-- Horizon -->
            <div>
              <div class="text-sm font-medium text-midnight-700 mb-2">Horizon</div>
              <div class="grid grid-cols-2 gap-2">
                @for (h of horizons; track h.code) {
                  <button type="button"
                          class="text-left p-3 rounded-xl border transition"
                          [class.border-midnight-500]="horizon === h.code"
                          [class.bg-midnight-50]="horizon === h.code"
                          [class.border-midnight-200]="horizon !== h.code"
                          (click)="horizon = h.code">
                    <div class="text-sm font-medium">{{ h.label }}</div>
                    <div class="text-[11px] text-midnight-500">{{ h.sub }}</div>
                  </button>
                }
              </div>
            </div>

            <!-- Priority -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <div class="text-sm font-medium text-midnight-700">Priority</div>
                <div class="text-[11px] text-midnight-500">
                  Mode A = dimension · Mode B = driver
                </div>
              </div>

              <!-- Mode toggle -->
              <div class="flex gap-1 mb-3">
                <button type="button"
                        class="flex-1 py-1.5 rounded-lg border text-xs"
                        [class.bg-midnight-500]="priorityMode === 'mode_a_dimension'"
                        [class.text-white]="priorityMode === 'mode_a_dimension'"
                        [class.border-midnight-500]="priorityMode === 'mode_a_dimension'"
                        [class.border-midnight-200]="priorityMode !== 'mode_a_dimension'"
                        (click)="setPriorityMode('mode_a_dimension')">
                  Mode A
                </button>
                <button type="button"
                        class="flex-1 py-1.5 rounded-lg border text-xs"
                        [class.bg-midnight-500]="priorityMode === 'mode_b_driver'"
                        [class.text-white]="priorityMode === 'mode_b_driver'"
                        [class.border-midnight-500]="priorityMode === 'mode_b_driver'"
                        [class.border-midnight-200]="priorityMode !== 'mode_b_driver'"
                        (click)="setPriorityMode('mode_b_driver')">
                  Mode B
                </button>
              </div>

              @if (priorityMode === 'mode_a_dimension') {
                <select class="nb-input" [(ngModel)]="priorityDimension"
                        name="priorityDimension">
                  <option value="">— pick a dimension —</option>
                  @for (d of dimensions(); track d.code) {
                    <option [value]="d.code">{{ d.code }} · {{ d.name }}</option>
                  }
                </select>
              } @else if (priorityMode === 'mode_b_driver') {
                <select class="nb-input" [(ngModel)]="priorityDriver"
                        name="priorityDriver">
                  <option value="">— pick a driver —</option>
                  @for (d of drivers; track d.code) {
                    <option [value]="d.code">{{ d.label }}</option>
                  }
                </select>
              }
            </div>
          </div>
        </section>

        @for (dim of dimensions(); track dim.code) {
          <section class="nb-card p-6">
            <div class="flex items-center justify-between mb-4">
              <div>
                <div class="text-xs uppercase tracking-wider text-midnight-500">
                  {{ dim.code }}
                </div>
                <div class="font-display text-lg">{{ dim.name }}</div>
              </div>
              <div class="text-right text-sm">
                <div class="text-midnight-600">
                  sum {{ sums()[dim.code] }} / 32
                </div>
                @if (skipCount(dim.code) > 0) {
                  <div class="text-[11px] text-amber_ink-700">
                    {{ skipCount(dim.code) }} skipped · median fill
                  </div>
                }
              </div>
            </div>

            <ol class="space-y-5">
              @for (q of dim.questions; track q.code; let qi = $index) {
                <li>
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex-1">
                      <span class="font-mono text-xs text-midnight-400 mr-2">
                        {{ q.code }}
                      </span>
                      <span class="text-sm text-midnight-900">{{ q.text }}</span>
                    </div>
                    <button type="button"
                            class="text-[11px] text-midnight-500 hover:text-midnight-900
                                   underline decoration-dotted underline-offset-4"
                            (click)="toggleRubric(q.code)">
                      {{ expandedRubric() === q.code ? 'hide rubric' : 'show rubric' }}
                    </button>
                  </div>

                  <!-- 5-level picker -->
                  <div class="flex gap-1 mt-2">
                    @for (v of [0,1,2,3,4]; track v) {
                      <button type="button"
                              class="flex-1 py-1.5 rounded-lg border text-sm transition"
                              [class.border-midnight-500]="answers[q.code] === v"
                              [class.bg-midnight-500]="answers[q.code] === v"
                              [class.text-white]="answers[q.code] === v"
                              [class.border-midnight-200]="answers[q.code] !== v"
                              [class.hover:border-midnight-400]="answers[q.code] !== v"
                              (click)="setAnswer(q.code, v)">
                        {{ v }}
                      </button>
                    }
                    <button type="button"
                            class="flex-1 py-1.5 rounded-lg border text-xs font-mono transition"
                            [class.border-amber_ink-500]="answers[q.code] === null"
                            [class.bg-amber_ink-100]="answers[q.code] === null"
                            [class.text-amber_ink-700]="answers[q.code] === null"
                            [class.border-midnight-200]="answers[q.code] !== null"
                            (click)="setAnswer(q.code, null)">
                      skip
                    </button>
                  </div>

                  <!-- Expandable rubric -->
                  @if (expandedRubric() === q.code) {
                    <ol class="mt-3 grid grid-cols-5 gap-2 text-[11px]">
                      @for (r of q.rubric; track $index) {
                        <li class="p-2 rounded-md bg-midnight-50 border border-midnight-100
                                   text-midnight-700 leading-snug">
                          <div class="font-mono text-midnight-400 mb-0.5">
                            {{ $index }}
                          </div>
                          {{ r }}
                        </li>
                      }
                    </ol>
                  }
                </li>
              }
            </ol>
          </section>
        }

        <div class="flex items-center gap-3">
          <button class="nb-btn-primary"
                  (click)="submit()"
                  [disabled]="!selectedFirmId() || loading() || hasBlockingSkips()">
            {{ loading() ? 'Scoring…' : 'Submit for scoring' }}
          </button>
          @if (hasBlockingSkips(); as blocker) {
            <span class="text-danger text-sm">
              {{ blocker }}
            </span>
          } @else if (error()) {
            <span class="text-danger text-sm">{{ error() }}</span>
          }
        </div>

        @if (result(); as r) {
          <div class="nb-card p-6">
            <div class="font-display text-lg">Result</div>
            <div class="text-5xl font-display mt-2">{{ r.composite_score }}</div>
            <div class="text-sm uppercase tracking-widest text-midnight-500 mt-1">
              {{ r.band }}
            </div>

            @if (r.transformation_type; as t) {
              <div class="mt-4 p-4 rounded-xl bg-midnight-50 border border-midnight-100">
                <div class="text-[10px] uppercase tracking-widest text-midnight-500">
                  Inferred transformation type · DDExpert v3.1 Table 4
                </div>
                <div class="font-display text-xl mt-1">
                  {{ transformationLabel(t) }}
                </div>
                @if (r.transformation_secondary; as s) {
                  <div class="text-xs text-amber_ink-700 mt-1">
                    Hybrid: also {{ transformationLabel(s) }}
                    (top two dims within 5 pts)
                  </div>
                }
                <div class="text-[11px] text-midnight-500 mt-2">
                  Never asked — derived from the dimension-gap pattern.
                </div>
              </div>
            }
            <table class="w-full mt-6 text-sm">
              <thead class="text-left text-midnight-500 text-xs uppercase">
                <tr><th>Dimension</th><th>Score</th><th>Raw</th><th>Evidence</th></tr>
              </thead>
              <tbody>
                @for (s of r.scores; track s.dimension_code) {
                  <tr class="border-t border-midnight-100">
                    <td class="py-2">{{ s.dimension_code }}</td>
                    <td class="py-2 font-mono">{{ s.value }}</td>
                    <td class="py-2 font-mono text-midnight-500">{{ s.raw_sum }}/32</td>
                    <td class="py-2"><nb-evidence-pill [tier]="s.evidence_tier" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </div>
  `,
})
export class NraComponent {
  private api = inject(ApiService);

  loadingCatalogue = signal(true);
  catalogue = signal<NRAQuestion[]>([]);
  expandedRubric = signal<string | null>(null);

  // DDExpert v3.1 §7.1 — captured before the 40 Qs.
  horizons = HORIZONS;
  drivers = DRIVERS;
  horizon: AssessmentHorizon | '' = '';
  priorityMode: PriorityMode | '' = '';
  priorityDimension: DimensionCode | '' = '';
  priorityDriver: PriorityDriver | '' = '';

  // answers is a map q.code -> 0..4 | null (null = explicitly skipped).
  answers: Record<string, number | null> = {};
  // Reactive refresh trigger — mutate-then-increment to re-evaluate sums().
  private _refresh = signal(0);

  selectedFirmId = signal<string>('');
  loading = signal(false);
  error = signal<string | null>(null);
  result = signal<NraResultV31 | null>(null);

  setPriorityMode(m: PriorityMode): void {
    this.priorityMode = m;
    // Clear the irrelevant field so we never submit both.
    if (m === 'mode_a_dimension') this.priorityDriver = '';
    else this.priorityDimension = '';
  }

  transformationLabel(t: TransformationType): string {
    return TRANSFORMATION_LABELS[t] ?? t;
  }

  dimensions = computed<DimensionBlock[]>(() => {
    const codes: DimensionCode[] = ['S', 'O', 'SM', 'T', 'SK'];
    return codes.map((c) => ({
      code: c,
      name: DIMENSION_NAMES[c],
      questions: this.catalogue()
        .filter((q) => q.dimension === c)
        .sort((a, b) => a.order - b.order),
    }));
  });

  sums = computed<Record<DimensionCode, number>>(() => {
    this._refresh();   // track
    const out: Record<DimensionCode, number> = { S: 0, O: 0, SM: 0, T: 0, SK: 0 };
    for (const q of this.catalogue()) {
      const a = this.answers[q.code];
      if (typeof a === 'number') out[q.dimension] += a;
    }
    return out;
  });

  constructor() {
    this.api.getNraQuestions().subscribe({
      next: (qs) => {
        this.catalogue.set(qs);
        // default every answer to 2 (the rubric's "median" posture).
        for (const q of qs) this.answers[q.code] = 2;
        this.loadingCatalogue.set(false);
      },
      error: () => this.loadingCatalogue.set(false),
    });
    this.api.listFirms().subscribe({
      next: (firms) => { if (firms[0]) this.selectedFirmId.set(firms[0].id); },
    });
  }

  toggleRubric(code: string): void {
    this.expandedRubric.set(this.expandedRubric() === code ? null : code);
  }

  setAnswer(code: string, value: number | null): void {
    this.answers[code] = value;
    this._refresh.update((n) => n + 1);
  }

  /** Per-dimension count of skipped (null) answers. */
  skipCount(code: DimensionCode): number {
    return this.catalogue()
      .filter((q) => q.dimension === code && this.answers[q.code] === null)
      .length;
  }

  /** Spec rule: max ONE skip per dimension. Returns null when OK, else a message. */
  hasBlockingSkips(): string | null {
    for (const c of ['S', 'O', 'SM', 'T', 'SK'] as DimensionCode[]) {
      if (this.skipCount(c) >= 2) {
        return `Too many skips in ${c} — only 1 skip per dimension is allowed.`;
      }
    }
    return null;
  }

  submit(): void {
    const firmId = this.selectedFirmId();
    if (!firmId) return;
    if (this.hasBlockingSkips()) return;
    this.loading.set(true);
    this.error.set(null);
    // Build the v3.1 payload — only include set fields so the backend's
    // optional-validation accepts them.
    const payload: any = { firm_id: firmId, raw_sums: this.sums() };
    if (this.horizon) payload.horizon = this.horizon;
    if (this.priorityMode) payload.priority_mode = this.priorityMode;
    if (this.priorityDimension) payload.priority_dimension = this.priorityDimension;
    if (this.priorityDriver) payload.priority_driver = this.priorityDriver;

    this.api.createNraV31(payload).subscribe({
      next: (r) => this.result.set(r as NraResultV31),
      error: (e) => this.error.set(e?.error?.message ?? 'Scoring failed'),
      complete: () => this.loading.set(false),
    });
  }
}
