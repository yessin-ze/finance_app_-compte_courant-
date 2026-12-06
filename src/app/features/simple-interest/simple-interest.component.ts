import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BankStateService } from '../../core/state/bank-state.service';
import { diffDays } from '../../core/finance/date.utils';
import {
  calculateAverageRate,
  calculateSimpleInterest,
  solvePrincipalFromFutureValue,
} from '../../core/finance/simple-interest.engine';
import { PlacementItem } from '../../core/finance/finance.models';

@Component({
  selector: 'app-simple-interest',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './simple-interest.component.html',
  styleUrl: './simple-interest.component.scss',
})
export class SimpleInterestComponent {
  readonly state = inject(BankStateService);

  // Core Solver Mode: 'FORWARD' (given C0 -> find I, Cn) or 'REVERSE' (given Cn -> find C0)
  readonly mode = signal<'FORWARD' | 'REVERSE'>('FORWARD');
  readonly useDates = signal<boolean>(true);

  readonly principal = signal<number>(9000);
  readonly futureValueInput = signal<number>(9351);
  readonly annualRate = signal<number>(12);
  readonly manualDays = signal<number>(117);
  readonly startDate = signal<string>('2026-03-13');
  readonly endDate = signal<string>('2026-07-08');

  readonly effectiveDays = computed(() => {
    if (!this.useDates()) return Math.max(0, this.manualDays());
    return Math.max(0, diffDays(this.startDate(), this.endDate()));
  });

  readonly result = computed(() => {
    const conv = this.state.config().convention;
    const days = this.effectiveDays();
    const rate = this.annualRate();

    const c0 =
      this.mode() === 'FORWARD'
        ? this.principal()
        : solvePrincipalFromFutureValue(this.futureValueInput(), rate, days, conv);

    return calculateSimpleInterest(c0, rate, days, conv);
  });

  // Taux Moyen (Weighted Average Placement Rate)
  readonly placements = signal<PlacementItem[]>([
    { capital: 20000, ratePercent: 6.0, duration: 9 },
    { capital: 20900, ratePercent: 7.5, duration: 3 },
  ]);

  readonly averageRate = computed(() => calculateAverageRate(this.placements()));

  addPlacement(): void {
    this.placements.update((list) => [
      ...list,
      { capital: 10000, ratePercent: 7, duration: 6 },
    ]);
  }

  removePlacement(index: number): void {
    this.placements.update((list) => list.filter((_, i) => i !== index));
  }

  updatePlacement(index: number, patch: Partial<PlacementItem>): void {
    this.placements.update((list) =>
      list.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }
}