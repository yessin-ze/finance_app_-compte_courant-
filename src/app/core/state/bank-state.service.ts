import { Injectable, computed, effect, signal } from '@angular/core';
import { BankConfig, Transaction } from '../finance/finance.models';
import { generateCurrentAccountReport } from '../finance/current-account.engine';
import { BANK_PRESETS, BankPreset } from './bank-presets';

const STORAGE_KEY = 'bank_finance_app_state_v1';

interface PersistedState {
  year: number;
  quarter: 1 | 2 | 3 | 4;
  openingBalance: number;
  config: BankConfig;
  transactions: Transaction[];
}

@Injectable({ providedIn: 'root' })
export class BankStateService {
  private readonly initial = this.loadFromStorage() ?? this.presetToState(BANK_PRESETS[0]);

  readonly year = signal<number>(this.initial.year);
  readonly quarter = signal<1 | 2 | 3 | 4>(this.initial.quarter);
  readonly openingBalance = signal<number>(this.initial.openingBalance);
  readonly config = signal<BankConfig>(this.initial.config);
  readonly transactions = signal<Transaction[]>(this.initial.transactions);

  /** Automatically recalculates whenever config, period, balance, or transactions change */
  readonly accountReport = computed(() =>
    generateCurrentAccountReport(
      this.year(),
      this.quarter(),
      this.openingBalance(),
      this.transactions(),
      this.config()
    )
  );

  /** Months belonging to the currently selected quarter (e.g., Q3 -> [7, 8, 9]) */
  readonly activeQuarterMonths = computed<number[]>(() => {
    const start = (this.quarter() - 1) * 3 + 1;
    return [start, start + 1, start + 2];
  });

  constructor() {
    // Auto-save to localStorage whenever any state signal changes
    effect(() => {
      const payload: PersistedState = {
        year: this.year(),
        quarter: this.quarter(),
        openingBalance: this.openingBalance(),
        config: this.config(),
        transactions: this.transactions(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota / private mode errors
      }
    });
  }

  updateConfig(patch: Partial<BankConfig>): void {
    this.config.update((prev) => ({ ...prev, ...patch }));
  }

  setMonthTmm(month: number, value: number | null): void {
    this.config.update((prev) => {
      const nextMap = { ...prev.tmmByMonth };
      if (value === null || Number.isNaN(value)) {
        delete nextMap[month];
      } else {
        nextMap[month] = value;
      }
      return { ...prev, tmmByMonth: nextMap };
    });
  }

  addHoliday(isoDate: string): void {
    if (!isoDate) return;
    this.config.update((prev) => {
      if (prev.holidays.includes(isoDate)) return prev;
      return { ...prev, holidays: [...prev.holidays, isoDate].sort() };
    });
  }

  removeHoliday(isoDate: string): void {
    this.config.update((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((d) => d !== isoDate),
    }));
  }

  addTransaction(tx: Omit<Transaction, 'id'>): void {
    const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
    this.transactions.update((list) => [...list, { ...tx, id }]);
  }

  removeTransaction(id: string): void {
    this.transactions.update((list) => list.filter((tx) => tx.id !== id));
  }

  loadPreset(presetId: string): void {
    const found = BANK_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const state = this.presetToState(found);
    this.year.set(state.year);
    this.quarter.set(state.quarter);
    this.openingBalance.set(state.openingBalance);
    this.config.set(state.config);
    this.transactions.set(state.transactions);
  }

  private presetToState(preset: BankPreset): PersistedState {
    return {
      year: preset.year,
      quarter: preset.quarter,
      openingBalance: preset.openingBalance,
      config: {
        ...preset.config,
        tmmByMonth: { ...preset.config.tmmByMonth },
        holidays: [...preset.config.holidays],
      },
      transactions: preset.transactions.map((t) => ({ ...t })),
    };
  }

  private loadFromStorage(): PersistedState | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PersistedState) : null;
    } catch {
      return null;
    }
  }
}
