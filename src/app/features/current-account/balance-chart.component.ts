import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { ScaleRow } from '../../core/finance/finance.models';

interface ChartStep {
  x1: number;
  x2: number;
  y: number;
  balance: number;
  label: string;
  valueDate: string;
  days: number;
}

@Component({
  selector: 'app-balance-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card chart-card">
      <header class="chart-header">
        <div>
          <h3>Évolution du Solde en Date de Valeur</h3>
          <p class="chart-sub">
            <span class="dot pos"></span> Crédit (SC)
            <span class="dot neg"></span> Découvert (SD)
          </p>
        </div>
        @if (chartData().steps.length > 0) {
          <div class="chart-range">
            <span>Min: <strong class="neg-txt">{{ chartData().minBal | number:'1.0-3' }} {{ currency() }}</strong></span>
            <span>Max: <strong class="pos-txt">{{ chartData().maxBal | number:'1.0-3' }} {{ currency() }}</strong></span>
          </div>
        }
      </header>

      @if (chartData().steps.length === 0) {
        <p class="empty-msg">Aucune donnée à afficher pour cette période.</p>
      } @else {
        <div class="svg-wrap">
          <svg
            [attr.viewBox]="'0 0 ' + width + ' ' + height"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Graphique d'évolution du solde en date de valeur">
            <!-- Horizontal grid lines -->
            @for (tick of chartData().yTicks; track tick.y) {
              <line
                [attr.x1]="padLeft"
                [attr.x2]="width - padRight"
                [attr.y1]="tick.y"
                [attr.y2]="tick.y"
                [attr.class]="tick.isZero ? 'zero-line' : 'grid-line'" />
              <text
                [attr.x]="padLeft - 8"
                [attr.y]="tick.y + 4"
                text-anchor="end"
                class="axis-label">
                {{ tick.label }}
              </text>
            }

            <!-- Shaded step areas (Credit above 0, Overdraft below 0) -->
            @for (step of chartData().steps; track $index) {
              <rect
                [attr.x]="step.x1"
                [attr.y]="step.balance >= 0 ? step.y : chartData().zeroY"
                [attr.width]="Math.max(step.x2 - step.x1, 1)"
                [attr.height]="Math.abs(step.y - chartData().zeroY)"
                [attr.class]="step.balance >= 0 ? 'area-pos' : 'area-neg'">
                <title>{{ step.valueDate }} · {{ step.label }} : {{ step.balance | number:'1.3-3' }} {{ currency() }} ({{ step.days }} j)</title>
              </rect>
            }

            <!-- Step outline path -->
            <path
              [attr.d]="chartData().stepPath"
              fill="none"
              stroke="#354a2e"
              stroke-width="2"
              stroke-linejoin="miter" />

            <!-- X-axis date labels (start, mid, end) -->
            @for (xLabel of chartData().xLabels; track $index) {
              <text
                [attr.x]="xLabel.x"
                [attr.y]="height - 8"
                [attr.text-anchor]="xLabel.anchor"
                class="axis-label">
                {{ xLabel.text }}
              </text>
            }
          </svg>
        </div>
      }
    </section>
  `,
  styles: [`
    .chart-card {
      background: var(--bg-card);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 1.3rem 1.5rem;
      box-shadow: var(--shadow-card);
    }
    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 0.85rem;
      h3 { margin: 0; font-size: 1rem; font-weight: 700; color: var(--text-primary); }
    }
    .chart-sub {
      margin: 0.25rem 0 0;
      font-size: 0.78rem;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }
    .dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 2px;
      &.pos { background: rgba(107, 142, 84, 0.3); border: 1px solid var(--olive-600); }
      &.neg { background: rgba(158, 59, 43, 0.28); border: 1px solid var(--debit-700); }
    }
    .chart-range {
      display: flex;
      gap: 1rem;
      font-size: 0.8rem;
      color: var(--text-secondary);
      .pos-txt { color: var(--olive-700); }
      .neg-txt { color: var(--debit-700); }
    }
    .svg-wrap {
      width: 100%;
      overflow: hidden;
      svg { width: 100%; height: auto; display: block; }
    }
    .grid-line { stroke: var(--border-subtle); stroke-dasharray: 3 3; stroke-width: 1; }
    .zero-line { stroke: var(--noisette-600); stroke-width: 1.5; }
    .axis-label { fill: var(--text-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
    .area-pos { fill: rgba(107, 142, 84, 0.24); }
    .area-neg { fill: rgba(158, 59, 43, 0.24); }
    .empty-msg { color: var(--text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
  `],
})
export class BalanceChartComponent {
  readonly rows = input.required<ScaleRow[]>();
  readonly currency = input<string>('TND');

  protected readonly Math = Math;
  protected readonly width = 820;
  protected readonly height = 220;
  protected readonly padLeft = 72;
  protected readonly padRight = 18;
  protected readonly padTop = 16;
  protected readonly padBottom = 28;

  readonly chartData = computed(() => {
    const rows = this.rows();
    if (!rows.length) {
      return { steps: [] as ChartStep[], stepPath: '', zeroY: 0, yTicks: [], xLabels: [], minBal: 0, maxBal: 0 };
    }

    const totalDays = rows.reduce((sum, r) => sum + Math.max(r.days, 0), 0);
    const balances = rows.map((r) => r.balance);
    const minBal = Math.min(0, ...balances);
    const maxBal = Math.max(0, ...balances);
    const span = maxBal - minBal || 1;

    const plotW = this.width - this.padLeft - this.padRight;
    const plotH = this.height - this.padTop - this.padBottom;
    const toY = (val: number) => this.padTop + ((maxBal - val) / span) * plotH;
    const zeroY = toY(0);

    const steps: ChartStep[] = [];
    let dayCursor = 0;
    const effectiveTotal = totalDays > 0 ? totalDays : rows.length;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const dur = totalDays > 0 ? Math.max(r.days, 0) : 1;
      const x1 = this.padLeft + (dayCursor / effectiveTotal) * plotW;
      dayCursor += dur;
      const x2 = this.padLeft + (dayCursor / effectiveTotal) * plotW;
      steps.push({
        x1,
        x2,
        y: toY(r.balance),
        balance: r.balance,
        label: r.label,
        valueDate: r.valueDate,
        days: r.days,
      });
    }

    const pathParts: string[] = [];
    steps.forEach((s, idx) => {
      if (idx === 0) {
        pathParts.push(`M ${s.x1.toFixed(1)} ${s.y.toFixed(1)}`);
      } else {
        pathParts.push(`L ${s.x1.toFixed(1)} ${s.y.toFixed(1)}`);
      }
      pathParts.push(`L ${s.x2.toFixed(1)} ${s.y.toFixed(1)}`);
    });

    const yTicks = [
      { y: toY(maxBal), label: this.formatCompact(maxBal), isZero: maxBal === 0 },
      ...(minBal < 0 && maxBal > 0 ? [{ y: zeroY, label: '0', isZero: true }] : []),
      ...(minBal !== maxBal ? [{ y: toY(minBal), label: this.formatCompact(minBal), isZero: minBal === 0 }] : []),
    ];

    const firstDate = rows[0].valueDate;
    const midDate = rows[Math.floor(rows.length / 2)].valueDate;
    const lastDate = rows[rows.length - 1].valueDate;
    const xLabels = [
      { x: this.padLeft, text: firstDate, anchor: 'start' },
      { x: this.padLeft + plotW / 2, text: midDate, anchor: 'middle' },
      { x: this.width - this.padRight, text: lastDate, anchor: 'end' },
    ];

    return {
      steps,
      stepPath: pathParts.join(' '),
      zeroY,
      yTicks,
      xLabels,
      minBal,
      maxBal,
    };
  });

  private formatCompact(val: number): string {
    if (Math.abs(val) >= 1000) {
      return (val / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    }
    return val.toFixed(0);
  }
}
