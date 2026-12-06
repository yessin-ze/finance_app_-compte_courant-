import Decimal from 'decimal.js';
import { DayCountConvention, PlacementItem, SimpleInterestResult } from './finance.models';

export const roundMoney = (val: Decimal): number =>
  val.toDecimalPlaces(3, Decimal.ROUND_HALF_UP).toNumber();

export const roundRate = (val: Decimal): number =>
  val.toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toNumber();

function getYearBasis(convention: DayCountConvention): number {
  return convention === 'EXACT_365' ? 365 : 360;
}

function safeDecimal(val: number): Decimal {
  return Number.isFinite(val) ? new Decimal(val) : new Decimal(0);
}

/** Full simple interest calculation given C0, annual rate (%), and days */
export function calculateSimpleInterest(
  principal: number,
  annualRatePercent: number,
  days: number,
  convention: DayCountConvention = 'EXACT_360'
): SimpleInterestResult {
  const C0 = safeDecimal(principal);
  const i = safeDecimal(annualRatePercent).div(100);
  const n = safeDecimal(days);
  const basis = new Decimal(getYearBasis(convention));

  const interest = C0.mul(i).mul(n).div(basis);
  const futureValue = C0.plus(interest);

  const commercialInterest = C0.mul(i).mul(n).div(360);
  const civilInterest = C0.mul(i).mul(n).div(365);

  // Prepaid interest (intérêt précompté) & TEG = i / (1 - i*n/basis)
  const netPrepaid = C0.minus(interest);
  const discountFactor = new Decimal(1).minus(i.mul(n).div(basis));
  const teg = discountFactor.gt(0)
    ? i.div(discountFactor).mul(100)
    : new Decimal(0);

  return {
    principal: roundMoney(C0),
    interest: roundMoney(interest),
    futureValue: roundMoney(futureValue),
    annualRatePercent: Number.isFinite(annualRatePercent) ? annualRatePercent : 0,
    days: Number.isFinite(days) ? days : 0,
    commercialInterest: roundMoney(commercialInterest),
    civilInterest: roundMoney(civilInterest),
    difference: roundMoney(commercialInterest.minus(civilInterest)),
    netReceivedIfPrepaid: roundMoney(netPrepaid),
    tegPercent: roundRate(teg),
  };
}

/** Reverse solver: find C0 from Cn, rate (%), and days */
export function solvePrincipalFromFutureValue(
  futureValue: number,
  annualRatePercent: number,
  days: number,
  convention: DayCountConvention = 'EXACT_360'
): number {
  const Cn = safeDecimal(futureValue);
  const i = safeDecimal(annualRatePercent).div(100);
  const n = safeDecimal(days);
  const basis = new Decimal(getYearBasis(convention));
  const denom = new Decimal(1).plus(i.mul(n).div(basis));
  if (denom.lte(0)) return 0;
  return roundMoney(Cn.div(denom));
}

/** Weighted Average Placement Rate (Taux Moyen): Sum(C*i*n) / Sum(C*n) */
export function calculateAverageRate(items: PlacementItem[]): number {
  let numerator = new Decimal(0);
  let denominator = new Decimal(0);

  for (const item of items) {
    const cn = safeDecimal(item.capital).mul(safeDecimal(item.duration));
    numerator = numerator.plus(cn.mul(safeDecimal(item.ratePercent)));
    denominator = denominator.plus(cn);
  }
  if (denominator.isZero()) return 0;
  return roundRate(numerator.div(denominator));
}