import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BankStateService } from '../../core/state/bank-state.service';
import { BANK_PRESETS } from '../../core/state/bank-presets';
import { DayCountConvention } from '../../core/finance/finance.models';

const MONTH_NAMES: Record<number, string> = {
  1: 'Janvier', 2: 'Février', 3: 'Mars', 4: 'Avril',
  5: 'Mai', 6: 'Juin', 7: 'Juillet', 8: 'Août',
  9: 'Septembre', 10: 'Octobre', 11: 'Novembre', 12: 'Décembre',
};

@Component({
  selector: 'app-bank-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bank-settings.component.html',
  styleUrl: './bank-settings.component.scss',
})
export class BankSettingsComponent {
  readonly state = inject(BankStateService);
  readonly presets = BANK_PRESETS;
  readonly monthNames = MONTH_NAMES;

  readonly newHolidayDate = signal('');

  onConventionChange(value: string): void {
    this.state.updateConfig({ convention: value as DayCountConvention });
  }

  onAddHoliday(): void {
    const date = this.newHolidayDate();
    if (!date) return;
    this.state.addHoliday(date);
    this.newHolidayDate.set('');
  }
}