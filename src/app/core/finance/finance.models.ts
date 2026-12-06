export type DayCountConvention = 'EXACT_360' | 'EXACT_365' | '30_360';
export type TransactionType = 'CREDIT' | 'DEBIT';

export interface BankConfig {
  bankName: string;
  currency: string;                    // e.g. 'TND'
  convention: DayCountConvention;      // Default: 'EXACT_360'
  /** Annual TMM in % per month (1 = Jan ... 12 = Dec), e.g. { 7: 4.52, 8: 4.61, 9: 4.52 } */
  tmmByMonth: Record<number, number>;
  defaultTmm: number;                  // Fallback TMM in % if month not specified
  overdraftMargin: number;             // Bank margin in %, e.g. 3 or 4
  bankDaysCredit: number;              // Jours de banque for credits, e.g. +1
  bankDaysDebit: number;               // Jours de banque for debits, e.g. -1 (stored as positive 1)
  cpfdRate: number;                    // Monthly peak overdraft fee in %, e.g. 0.05 or 0.10
  cdRate: number;                      // Debit movement fee in %, e.g. 0.025 or 0.03
  tvaRate: number;                     // Optional VAT in % on commissions (0 if exempt)
  holidays: string[];                  // ISO 'YYYY-MM-DD' list of public holidays
  enableSameDayCompensation: boolean;  // Cancels CD & synthetic overdraft if Credit >= Debit same opDate
}

export interface SimpleInterestResult {
  principal: number;           // C0
  interest: number;            // I
  futureValue: number;         // Cn
  annualRatePercent: number;   // i (%)
  days: number;                // n
  commercialInterest: number;  // Exact/360
  civilInterest: number;       // Exact/365
  difference: number;          // I_com - I_civ
  netReceivedIfPrepaid: number;
  tegPercent: number;          // Effective rate if prepaid (%)
}

export interface PlacementItem {
  capital: number;
  ratePercent: number;
  duration: number;            // Days or months (must be consistent across items)
}

export interface Transaction {
  id: string;
  opDate: string;              // ISO 'YYYY-MM-DD'
  label: string;
  type: TransactionType;
  amount: number;              // Always positive
}

export interface ScaleRow {
  opDate: string;
  valueDate: string;
  label: string;
  debit: number;
  credit: number;
  balance: number;             // Positive = SC (Créditeur), Negative = SD (Débiteur)
  days: number;                // Nj
  annualRatePercent: number;   // TMM + Margin
  debitNumber: number;         // ND = |SD| * Nj (0 if balance >= 0)
  debitInterest: number;       // ID = (ND * rate) / 36000
  cdAmount: number;            // CD charged on this row
  isBankClosing: boolean;      // True for auto-inserted month/quarter-end rows
  isCompensated?: boolean;     // True if same-day compensation applied
}

export interface MonthlyCpfd {
  month: number;               // 1..12
  peakOverdraft: number;       // Positive magnitude of worst negative balance
  cpfdAmount: number;
}

export interface AccountReport {
  rows: ScaleRow[];
  totalDays: number;
  totalDebitNumbers: number;   // Sum of ND
  totalDebitInterest: number;  // Sum of ID
  cpfdBreakdown: MonthlyCpfd[];
  totalCpfd: number;
  totalCd: number;
  totalAgiosHT: number;
  tvaAmount: number;
  totalAgiosTTC: number;
  realCostRatePercent: number; // Tr on 365-day basis (%)
  closingBalanceBeforeAgios: number;
  closingBalanceAfterAgios: number;
}