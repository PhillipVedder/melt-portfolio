import Decimal from 'decimal.js';
import {
  CASH,
  CATALOG,
  previewTransfer,
  type Holding,
  type Quotes,
  type Portfolio,
  type Feed,
} from './domain';

export function practiceFeed(now: number): Feed {
  const prices = [212, 147, 425, 258, 198, 168, 563, 221, 280, 161, 105, 875];
  const previous = [208, 141, 431, 264, 195, 172, 552, 215, 283, 158, 98, 859];
  return {
    configured: false,
    transport: 'offline',
    market: 'unknown',
    error: null,
    quotes: Object.fromEntries(
      CATALOG.map(({ symbol }, i) => [
        symbol,
        { symbol, price: prices[i], previousClose: previous[i], tradeAt: 0, receivedAt: now },
      ]),
    ),
  };
}
export function fractionAmount(value: number, percent: number) {
  return percent >= 100
    ? 'ALL'
    : new Decimal(value).times(percent).div(100).toDecimalPlaces(2, Decimal.ROUND_DOWN).toFixed(2);
}
export function amountForTarget(total: number, targetValue: number, weight: string) {
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(weight) || Number(weight) > 100) return '';
  return new Decimal(total).times(weight).div(100).minus(targetValue).toDecimalPlaces(2).toFixed(2);
}

export type Draft = { from: string; to: string; amount: string };
export function project(
  rows: Holding[],
  portfolio: Portfolio | null,
  quotes: Quotes,
  draft: Draft,
) {
  if (!portfolio || !rows.every((r) => r.quoted)) return null;
  try {
    const { from, to, amount } = draft;
    const { dollars } = previewTransfer(portfolio, quotes, from, to, amount);
    return reallocate(rows, from, to, dollars.toNumber());
  } catch {
    return null;
  }
}

function reallocate(rows: Holding[], from: string, to: string, dollars: number) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  return rows.map((r) => {
    const value =
      r.symbol === from
        ? Math.max(0, r.value - dollars)
        : r.symbol === to
          ? r.value + dollars
          : r.value;
    return { ...r, value, weight: total ? (100 * value) / total : 0 };
  });
}

export function stress(rows: Holding[], shocks: Record<string, number>) {
  const marked = rows.map((r) => ({
    ...r,
    value: r.symbol === CASH ? r.value : r.value * (1 + (shocks[r.symbol] ?? 0) / 100),
  }));
  const total = marked.reduce((sum, r) => sum + r.value, 0);
  return marked.map((row) => ({ ...row, weight: total ? (100 * row.value) / total : 0 }));
}
