import { AccountReport, BankConfig } from './finance.models';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates a semicolon-delimited UTF-8 CSV (with BOM for Excel) for the Échelle d'Intérêts
 * and Relevé d'Agios summary.
 */
export function buildAccountReportCsv(
  report: AccountReport,
  config: BankConfig,
  year: number,
  quarter: number
): string {
  const cur = config.currency;
  const lines: string[] = [];

  lines.push(`Echelle d'Interets;${escapeCsvCell(config.bankName)};T${quarter} ${year};Devise: ${cur}`);
  lines.push('');
  lines.push(
    [
      'Date Operation',
      'Date Valeur',
      'Libelle',
      `Debit (${cur})`,
      `Credit (${cur})`,
      `Solde (${cur})`,
      'Jours (Nj)',
      'Taux (%)',
      'Nombres Debiteurs (ND)',
      `Interets Debiteurs (${cur})`,
      `CD (${cur})`,
      'Compense',
    ].join(';')
  );

  for (const row of report.rows) {
    lines.push(
      [
        row.opDate,
        row.valueDate,
        escapeCsvCell(row.label),
        row.debit > 0 ? row.debit.toFixed(3) : '',
        row.credit > 0 ? row.credit.toFixed(3) : '',
        row.balance.toFixed(3),
        row.days,
        row.annualRatePercent.toFixed(2),
        Math.round(row.debitNumber),
        row.debitInterest.toFixed(3),
        row.cdAmount.toFixed(3),
        row.isCompensated ? 'Oui' : 'Non',
      ].join(';')
    );
  }

  lines.push(
    [
      'TOTAUX',
      '',
      '',
      '',
      '',
      '',
      report.totalDays,
      '',
      Math.round(report.totalDebitNumbers),
      report.totalDebitInterest.toFixed(3),
      report.totalCd.toFixed(3),
      '',
    ].join(';')
  );

  lines.push('');
  lines.push(`Releve d'Agios;;Montant (${cur})`);
  lines.push(`Interets Debiteurs (ID);;${report.totalDebitInterest.toFixed(3)}`);
  lines.push(`CPFD;;${report.totalCpfd.toFixed(3)}`);
  lines.push(`CD;;${report.totalCd.toFixed(3)}`);
  if (report.tvaAmount > 0) {
    lines.push(`TVA (${config.tvaRate}%);;${report.tvaAmount.toFixed(3)}`);
  }
  lines.push(`Total Agios TTC;;${report.totalAgiosTTC.toFixed(3)}`);
  lines.push(`Solde final apres Agios;;${report.closingBalanceAfterAgios.toFixed(3)}`);
  lines.push(`Cout Reel du Decouvert (Tr %);;${report.realCostRatePercent.toFixed(4)}%`);

  return '\uFEFF' + lines.join('\r\n');
}

/**
 * Triggers a browser file download for the given text content.
 */
export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'text/csv;charset=utf-8;'
): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
