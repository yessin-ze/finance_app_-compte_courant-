import { BankConfig, Transaction } from '../finance/finance.models';

export interface BankPreset {
  id: string;
  name: string;
  description: string;
  year: number;
  quarter: 1 | 2 | 3 | 4;
  openingBalance: number;
  config: BankConfig;
  transactions: Transaction[];
}

export const TUNISIAN_HOLIDAYS_2026: string[] = [
  '2026-01-01', // Jour de l'An
  '2026-03-20', // Fête de l'Indépendance
  '2026-04-09', // Journée des Martyrs
  '2026-05-01', // Fête du Travail
  '2026-07-25', // Fête de la République
  '2026-08-13', // Fête de la Femme
  '2026-10-15', // Fête de l'Évacuation
  '2026-12-17', // Fête de la Révolution
];

export const BANK_PRESETS: BankPreset[] = [
  {
    id: 'td01-ex12',
    name: 'TD01 — Exercice 12 (Q3 Complet)',
    description: 'TMM variable (Juil/Août/Sept), jours fériés, compensation 16/08 et dates inversées.',
    year: 2026,
    quarter: 3,
    openingBalance: 5000,
    config: {
      bankName: 'Banque TD01 — Ex 12',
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
    },
    transactions: [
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
    ],
  },
  {
    id: 'td01-ex11',
    name: 'TD01 — Exercice 11 (Q2 Classique)',
    description: 'TMM fixe 5% + marge 3% (8%), CPFD 0.10%, CD 0.03%.',
    year: 2026,
    quarter: 2,
    openingBalance: 7000,
    config: {
      bankName: 'Banque TD01 — Ex 11',
      currency: 'TND',
      convention: 'EXACT_360',
      tmmByMonth: { 4: 5, 5: 5, 6: 5 },
      defaultTmm: 5,
      overdraftMargin: 3,
      bankDaysCredit: 1,
      bankDaysDebit: 1,
      cpfdRate: 0.10,
      cdRate: 0.03,
      tvaRate: 0,
      holidays: ['2026-05-01'],
      enableSameDayCompensation: false,
    },
    transactions: [
      { id: '1', opDate: '2026-04-09', label: 'Versement chèque', type: 'CREDIT', amount: 12000 },
      { id: '2', opDate: '2026-04-24', label: 'Virement effectué', type: 'DEBIT', amount: 25000 },
      { id: '3', opDate: '2026-05-20', label: 'Remise de chèque', type: 'CREDIT', amount: 8000 },
      { id: '4', opDate: '2026-06-10', label: 'Effet domicilié', type: 'DEBIT', amount: 30000 },
    ],
  },
  {
    id: 'blank-tunisian-bank',
    name: 'Nouvelle Banque (Vide)',
    description: 'Profil vierge avec jours fériés tunisiens 2026 et TMM standard.',
    year: 2026,
    quarter: 1,
    openingBalance: 10000,
    config: {
      bankName: 'Ma Banque Commerciale',
      currency: 'TND',
      convention: 'EXACT_360',
      tmmByMonth: {},
      defaultTmm: 7.99,
      overdraftMargin: 3.5,
      bankDaysCredit: 1,
      bankDaysDebit: 1,
      cpfdRate: 0.05,
      cdRate: 0.025,
      tvaRate: 19,
      holidays: [...TUNISIAN_HOLIDAYS_2026],
      enableSameDayCompensation: true,
    },
    transactions: [],
  },
];