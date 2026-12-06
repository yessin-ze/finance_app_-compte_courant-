import Decimal from 'decimal.js';
import {
  AccountReport,
  BankConfig,
  MonthlyCpfd,
  ScaleRow,
  Transaction,
} from './finance.models';
import {
  computeValueDate,
  diffDays,
  getMonthNumber,
  getQuarterBounds,
} from './date.utils';
import { roundMoney, roundRate } from './simple-interest.engine';

const safeDec = (val: number | undefined | null): Decimal =>
  typeof val === 'number' && Number.isFinite(val) ? new Decimal(val) : new Decimal(0);

interface InternalEvent {
  opDate: string;
  valueDate: string;
  label: string;
  debit: Decimal;
  credit: Decimal;
  isBankClosing: boolean;
  isCompensated: boolean;
  sortOrder: number; // 0 = opening, 1 = client op, 2 = month/quarter end closing
}

export function generateCurrentAccountReport(
  year: number,
  quarter: 1 | 2 | 3 | 4,
  openingBalance: number,
  transactions: Transaction[],
  config: BankConfig
): AccountReport {
  const { startIso, endIso, monthEnds } = getQuarterBounds(year, quarter);
  const events: InternalEvent[] = [];

  // 1. Opening balance row (Dv = first day of quarter, no bank-day shift)
  events.push({
    opDate: startIso,
    valueDate: startIso,
    label: 'Solde initial',
    debit: new Decimal(0),
    credit: new Decimal(0),
    isBankClosing: true,
    isCompensated: false,
    sortOrder: 0,
  });

  // 2. Detect same-day compensation (if enabled in BankConfig)
  const totalsByOpDate = new Map<string, { credit: Decimal; debit: Decimal }>();
  for (const tx of transactions) {
    const entry = totalsByOpDate.get(tx.opDate) ?? {
      credit: new Decimal(0),
      debit: new Decimal(0),
    };
    const amount = safeDec(tx.amount);
    if (tx.type === 'CREDIT') entry.credit = entry.credit.plus(amount);
    else entry.debit = entry.debit.plus(amount);
    totalsByOpDate.set(tx.opDate, entry);
  }

  // 3. Convert client transactions to value-dated events
  for (const tx of transactions) {
    const dayTotals = totalsByOpDate.get(tx.opDate)!;
    const isSameDayCompensated =
      config.enableSameDayCompensation &&
      dayTotals.credit.gt(0) &&
      dayTotals.debit.gt(0) &&
      dayTotals.credit.gte(dayTotals.debit);

    // If compensated, debit settles with the credit's valueDate so it creates no artificial overdraft or CD
    const effectiveType = isSameDayCompensated ? 'CREDIT' : tx.type;
    const dv = computeValueDate(
      tx.opDate,
      effectiveType,
      config.bankDaysCredit,
      config.bankDaysDebit,
      config.holidays
    );

    events.push({
      opDate: tx.opDate,
      valueDate: dv,
      label: tx.label,
      debit: tx.type === 'DEBIT' ? safeDec(tx.amount) : new Decimal(0),
      credit: tx.type === 'CREDIT' ? safeDec(tx.amount) : new Decimal(0),
      isBankClosing: false,
      isCompensated: isSameDayCompensated && tx.type === 'DEBIT',
      sortOrder: 1,
    });
  }

  // 4. Insert internal month-end closing rows (Dv = Dop, no shift) so TMM changes split cleanly
  for (const mEnd of monthEnds.slice(0, 2)) {
    events.push({
      opDate: mEnd,
      valueDate: mEnd,
      label: `Arrêté fin de mois (${mEnd})`,
      debit: new Decimal(0),
      credit: new Decimal(0),
      isBankClosing: true,
      isCompensated: false,
      sortOrder: 2,
    });
  }

  // 5. Sort chronologically by Value Date (Dv), then sortOrder
  events.sort((a, b) => {
    const cmp = a.valueDate.localeCompare(b.valueDate);
    return cmp !== 0 ? cmp : a.sortOrder - b.sortOrder;
  });

  // 6. Walk events to build ScaleRows, Nombres Débiteurs (ND), and monthly CPFD peaks
  const rows: ScaleRow[] = [];
  let runningBalance = safeDec(openingBalance);
  const peakOverdraftByMonth = new Map<number, Decimal>();

  let totalDays = 0;
  let totalND = new Decimal(0);
  let totalID = new Decimal(0);
  let totalCD = new Decimal(0);

  const basis = config.convention === 'EXACT_365' ? 36500 : 36000;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    runningBalance = runningBalance.plus(ev.credit).minus(ev.debit);

    // Days until next event; for the final row, include the quarter closing day (+1)
    const isLast = i === events.length - 1;
    const nextDate = isLast ? endIso : events[i + 1].valueDate;
    const days = isLast
      ? diffDays(ev.valueDate, nextDate) + 1
      : diffDays(ev.valueDate, nextDate);

    const month = getMonthNumber(ev.valueDate);
    const tmm = config.tmmByMonth[month] ?? config.defaultTmm;
    const annualRate = safeDec(tmm).plus(safeDec(config.overdraftMargin));

    // Only negative balances generate Nombres Débiteurs (ND) & CPFD peaks
    const isOverdraft = runningBalance.lt(0) && days > 0;
    const absOverdraft = runningBalance.lt(0) ? runningBalance.abs() : new Decimal(0);

    if (isOverdraft) {
      const prevPeak = peakOverdraftByMonth.get(month) ?? new Decimal(0);
      if (absOverdraft.gt(prevPeak)) {
        peakOverdraftByMonth.set(month, absOverdraft);
      }
    }

    const nd = isOverdraft ? absOverdraft.mul(days) : new Decimal(0);
    const id = nd.mul(annualRate).div(basis);
    const cd =
      !ev.isCompensated && ev.debit.gt(0)
        ? ev.debit.mul(safeDec(config.cdRate)).div(100)
        : new Decimal(0);

    totalDays += days;
    totalND = totalND.plus(nd);
    totalID = totalID.plus(id);
    totalCD = totalCD.plus(cd);

    rows.push({
      opDate: ev.opDate,
      valueDate: ev.valueDate,
      label: ev.label,
      debit: roundMoney(ev.debit),
      credit: roundMoney(ev.credit),
      balance: roundMoney(runningBalance),
      days,
      annualRatePercent: roundRate(annualRate),
      debitNumber: roundMoney(nd),
      debitInterest: roundMoney(id),
      cdAmount: roundMoney(cd),
      isBankClosing: ev.isBankClosing,
      isCompensated: ev.isCompensated,
    });
  }

  // 7. Compute monthly CPFD, Total Agios, and Real Cost (Tr on 365-day basis)
  const cpfdBreakdown: MonthlyCpfd[] = [];
  let totalCpfd = new Decimal(0);

  for (const mEnd of monthEnds) {
    const m = getMonthNumber(mEnd);
    const peak = peakOverdraftByMonth.get(m) ?? new Decimal(0);
    const cpfdAmount = peak.mul(safeDec(config.cpfdRate)).div(100);
    totalCpfd = totalCpfd.plus(cpfdAmount);
    cpfdBreakdown.push({
      month: m,
      peakOverdraft: roundMoney(peak),
      cpfdAmount: roundMoney(cpfdAmount),
    });
  }

  const totalAgiosHT = totalID.plus(totalCpfd).plus(totalCD);
  const tvaAmount = totalCpfd.plus(totalCD).mul(safeDec(config.tvaRate)).div(100);
  const totalAgiosTTC = totalAgiosHT.plus(tvaAmount);

  // Coût Réel du Découvert: Tr = (Agios * 36500) / Sum(ND)
  const realCost = totalND.gt(0)
    ? totalAgiosHT.mul(36500).div(totalND)
    : new Decimal(0);

  return {
    rows,
    totalDays,
    totalDebitNumbers: roundMoney(totalND),
    totalDebitInterest: roundMoney(totalID),
    cpfdBreakdown,
    totalCpfd: roundMoney(totalCpfd),
    totalCd: roundMoney(totalCD),
    totalAgiosHT: roundMoney(totalAgiosHT),
    tvaAmount: roundMoney(tvaAmount),
    totalAgiosTTC: roundMoney(totalAgiosTTC),
    realCostRatePercent: roundRate(realCost),
    closingBalanceBeforeAgios: roundMoney(runningBalance),
    closingBalanceAfterAgios: roundMoney(runningBalance.minus(totalAgiosTTC)),
  };
}