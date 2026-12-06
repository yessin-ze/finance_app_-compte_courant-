import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BankStateService } from '../../core/state/bank-state.service';
import { TransactionType } from '../../core/finance/finance.models';
import { buildAccountReportCsv, downloadTextFile } from '../../core/finance/export.utils';
import { BalanceChartComponent } from './balance-chart.component';

const MONTH_NAMES: Record<number, string> = {
  1: 'Janvier', 2: 'Février', 3: 'Mars', 4: 'Avril',
  5: 'Mai', 6: 'Juin', 7: 'Juillet', 8: 'Août',
  9: 'Septembre', 10: 'Octobre', 11: 'Novembre', 12: 'Décembre',
};

@Component({
  selector: 'app-current-account',
  standalone: true,
  imports: [CommonModule, FormsModule, BalanceChartComponent],
  templateUrl: './current-account.component.html',
  styleUrl: './current-account.component.scss',
})
export class CurrentAccountComponent {
  readonly state = inject(BankStateService);
  readonly monthNames = MONTH_NAMES;

  // New transaction form signals
  readonly txDate = signal<string>('2026-07-15');
  readonly txLabel = signal<string>('Virement émis');
  readonly txType = signal<TransactionType>('DEBIT');
  readonly txAmount = signal<number>(5000);

  onQuarterChange(q: number): void {
    this.state.quarter.set(q as 1 | 2 | 3 | 4);
  }

  onAddTransaction(): void {
    if (!this.txDate() || this.txAmount() <= 0) return;
    this.state.addTransaction({
      opDate: this.txDate(),
      label: this.txLabel().trim() || (this.txType() === 'CREDIT' ? 'Versement' : 'Retrait'),
      type: this.txType(),
      amount: this.txAmount(),
    });
    this.txAmount.set(0);
  }

  onExportCsv(): void {
    const csv = buildAccountReportCsv(
      this.state.accountReport(),
      this.state.config(),
      this.state.year(),
      this.state.quarter()
    );
    const filename = `echelle-interets-T${this.state.quarter()}-${this.state.year()}.csv`;
    downloadTextFile(csv, filename);
  }

  onPrint(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}