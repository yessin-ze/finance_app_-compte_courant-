# FinBank Studio (`bank-finance-app`)

An Angular web application for banking and financial mathematics, focused on **current account interest scales (*échelle d'intérêts*)**, **agios calculation**, and **simple interest** under Tunisian banking conventions (`TND`, `TMM`, public holidays).

## Features

### 1. Compte Courant & Agios
- **Quarterly Interest Scale (*Échelle d'Intérêts*):** Automatically sorts movements by value date (*date de valeur*), inserts month/quarter-end closing rows, and computes daily balances (`SC` / `SD`), day counts (`Nj`), and debit numbers (`ND`).
- **Value-Date Rules:** Configurable *jours de banque* for credits and debits, with weekend and Tunisian public holiday adjustments.
- **Same-Day Compensation:** Optional compensation when total same-day credits cover or exceed same-day debits.
- **Agios Breakdown:** Computes debit interest (`TMM + margin`), monthly peak overdraft fee (**CPFD**), debit movement fee (**CD**), optional **TVA**, and total agios (`HT` & `TTC`).
- **Visualization & Export:** Interactive balance evolution chart and semicolon-delimited UTF-8 CSV export (with BOM for Excel).

### 2. Intérêts Simples
- Calculates simple interest (`I`), future value (`Cn`), commercial (`EXACT_360`) vs. civil (`EXACT_365`) interest comparison, prepaid net proceeds, and effective rate (**TEG**).
- Supports multi-placement comparisons.

### 3. Paramètres Banque & Presets
- Configure bank name, currency, day-count convention (`EXACT_360`, `EXACT_365`, `30_360`), monthly **TMM** rates, overdraft margin, `CPFD`/`CD`/`TVA` rates, and holiday calendars.
- Includes built-in presets (such as *TD01 — Exercice 12* and Tunisian 2026 holidays).

## Tech Stack

- **Framework:** Angular 22 (`@angular/ssr`, Express 5)
- **Language:** TypeScript 6
- **Precision Arithmetic:** `decimal.js`
- **Testing:** Vitest (`jsdom`)

## Project Structure

```text
src/app/
├── core/
│   ├── finance/          # Interest & current-account engines, date & CSV export utils, models, unit tests
│   └── state/            # Reactive bank state service & built-in presets
└── features/
    ├── current-account/  # Current account ledger, agios summary, and balance chart
    ├── simple-interest/  # Simple interest & placement calculator
    └── bank-settings/    # Bank configuration & presets UI
```

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server (http://localhost:4200)
npm start

# Run unit tests
npm test

# Build for production
npm run build
```
