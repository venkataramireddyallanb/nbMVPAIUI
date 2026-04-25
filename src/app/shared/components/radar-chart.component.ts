import { CommonModule } from '@angular/common';
import { Component, Input, computed, signal } from '@angular/core';
import { DimensionScore } from '@core/models/api.models';

/**
 * 5-axis SVG radar — again pure SVG for portability.
 *
 * Renders a pentagon with each vertex labelled by dimension code and the
 * score polygon overlaid. Hover tooltips are intentionally omitted here;
 * the full-density version with tooltips ships in `radar-chart-pro`
 * (deferred to W2 for layering complexity out of the MVP).
 */
@Component({
  selector: 'nb-radar-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full flex justify-center">
      <svg viewBox="-60 -60 120 120" class="w-full max-w-[320px]">
        <!-- Concentric rings -->
        @for (r of rings; track r) {
          <polygon [attr.points]="ringPoints(r)"
                   fill="none" stroke="#d3daf3" stroke-width="0.4" />
        }
        <!-- Axis lines -->
        @for (p of axisPoints(); track p.code) {
          <line x1="0" y1="0"
                [attr.x2]="p.x" [attr.y2]="p.y"
                stroke="#d3daf3" stroke-width="0.3" />
        }
        <!-- Score polygon -->
        <polygon [attr.points]="polygon()"
                 fill="rgba(47,76,182,0.22)" stroke="#253b8f" stroke-width="0.8" />
        <!-- Vertex dots -->
        @for (p of scoredPoints(); track p.code) {
          <circle [attr.cx]="p.x" [attr.cy]="p.y" r="1.6" fill="#1b2c69" />
        }
        <!-- Labels -->
        @for (p of labelPoints(); track p.code) {
          <text [attr.x]="p.x" [attr.y]="p.y"
                text-anchor="middle" dominant-baseline="middle"
                font-size="4" fill="#1b2c69"
                font-weight="600">{{ p.code }}</text>
        }
      </svg>
    </div>
  `,
})
export class RadarChartComponent {
  private _scores = signal<DimensionScore[]>([]);

  @Input({ required: true })
  set scores(v: DimensionScore[]) { this._scores.set(v); }

  readonly rings = [20, 40, 60, 80, 100];

  axisPoints = computed(() =>
    this._scores().map((s, i) => ({
      code: s.dimension_code,
      ...this.project(100, i, this._scores().length),
    })),
  );

  scoredPoints = computed(() =>
    this._scores().map((s, i) => ({
      code: s.dimension_code,
      ...this.project(s.value, i, this._scores().length),
    })),
  );

  labelPoints = computed(() =>
    this._scores().map((s, i) => ({
      code: s.dimension_code,
      ...this.project(118, i, this._scores().length),
    })),
  );

  polygon = computed(() =>
    this.scoredPoints().map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' '),
  );

  ringPoints(pct: number): string {
    const n = this._scores().length || 5;
    return Array.from({ length: n })
      .map((_, i) => {
        const p = this.project(pct, i, n);
        return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
      })
      .join(' ');
  }

  /** Place point on a regular n-gon. Axis 0 points up. */
  private project(pct: number, index: number, n: number) {
    const r = (pct / 100) * 50;
    // Start at angle -π/2 so axis 0 is at 12 o'clock.
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / n;
    return { x: r * Math.cos(angle), y: r * Math.sin(angle) };
  }
}
