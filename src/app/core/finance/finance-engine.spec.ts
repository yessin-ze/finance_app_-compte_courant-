import { diffDays } from './date.utils';
import {
  calculateSimpleInterest,
  solvePrincipalFromFutureValue,
} from './simple-interest.engine';
import { generateCurrentAccountReport } from './current-account.engine';
import { BankConfig, Transaction } from './finance.models';

describe('Finance Engine — TD01 Ground-Truth Verification', () => {
  it('TD01 Ex 1 Q1: counts 117 days (13/03 -> 08/07) and finds C0 = 9000.000 DT', () => {
    const days = diffDays('2026-03-13', '2026-07-08');
    expect(days).toBe(117);
    expect(solvePrincipalFromFutureValue(9351, 12, days)).toBe(9000);
  });

  it('TD01 Ex 4 Q2: computes prepaid TEG = 10.6302% (42d) and 12.2449% (60d)', () => {
    expect(calculateSimpleInterest(21000, 10.5, 42).tegPercent).toBe(10.6302);
    expect(calculateSimpleInterest(15000, 12.0, 60).tegPercent).toBe(12.2449);
  });

  it('TD01 Ex 12: matches full Q3 Échelle d’Intérêts (Agios = 120.708 DT, Tr = 11.5944%)', () => {
    const config: BankConfig = {
      bankName: 'Banque TD01 Ex12',
      currency: 'TND',
      convention: 'EXACT_360',
      tmmByMonth: { 7: 4.52, 8: 4.61, 9: 4.52 },
      defaultTmm: 4.52,
      overdraftMargin: 4,
      bankDaysCredit: 1,
      bankDaysDebit: 1,
      cpfdRate: 0.05,
      cdRate: 0.025,
      tvaRate: 0,
      holidays: ['2026-07-25', '2026-08-13'],
      enableSameDayCompensation: true,
    };

    const transactions: Transaction[] = [
      { id: '1', opDate: '2026-07-07', label: 'Retrait', type: 'DEBIT', amount: 8000 },
      { id: '2', opDate: '2026-07-09', label: 'Versement', type: 'CREDIT', amount: 10000 },
      { id: '3', opDate: '2026-08-04', label: 'Virement émis', type: 'DEBIT', amount: 27000 },
      { id: '4', opDate: '2026-08-09', label: 'Remise chèque', type: 'CREDIT', amount: 10000 },
      { id: '5', opDate: '2026-08-16', label: 'Retrait espèces', type: 'DEBIT', amount: 25000 },
      { id: '6', opDate: '2026-08-16', label: 'Versement chèque', type: 'CREDIT', amount: 36000 },
      { id: '7', opDate: '2026-09-03', label: 'Effet domicilié', type: 'DEBIT', amount: 9000 },
      { id: '8', opDate: '2026-09-15', label: 'Retrait', type: 'DEBIT', amount: 3000 },
      { id: '9', opDate: '2026-09-17', label: 'Versement', type: 'CREDIT', amount: 10000 },
      { id: '10', opDate: '2026-09-29', label: 'Versement espèces', type: 'CREDIT', amount: 13000 },
      { id: '11', opDate: '2026-09-30', label: 'Effet domicilié', type: 'DEBIT', amount: 6000 },
    ];

    const report = generateCurrentAccountReport(2026, 3, 5000, transactions, config);

    expect(report.totalDays).toBe(92);
    expect(report.totalDebitNumbers).toBe(380000);
    expect(report.totalDebitInterest).toBe(90.458);
    expect(report.totalCpfd).toBe(17);
    expect(report.totalCd).toBe(13.25);
    expect(report.totalAgiosHT).toBe(120.708);
    expect(report.realCostRatePercent).toBe(11.5944);
  });
});