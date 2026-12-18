import { describe, expect, it } from 'vitest';
import { addPosition, CATALOG, holdings, seedPortfolio } from '../src/domain';
import { pack } from '../src/liquid';
import { amountForTarget, fractionAmount, practiceFeed, project, stress } from '../src/marketView';

const { quotes } = practiceFeed(Date.now());
const portfolio = seedPortfolio(quotes);
const rows = holdings(portfolio, quotes);
describe('allocation math', () => {
  it('converts weights to dollars, and rejects invalid percentages', () => {
    expect(amountForTarget(25000, 6000, '30')).toBe('1500.00');
    expect(amountForTarget(120.27, 21.65, '70.35')).toBe('62.96');
    for (const invalid of ['-3', '100.01', '1e2', '..', '1.999', ''])
      expect(amountForTarget(25000, 6000, invalid)).toBe('');
    expect(fractionAmount(7.99, 50)).toBe('3.99');
    expect(fractionAmount(7.99, 100)).toBe('ALL');
  });
  it('rejects unavailable funds and previews an exit without mutating the source', () => {
    const draft = { from: 'AAPL', to: 'CASH', amount: '6001' };
    expect(project(rows, portfolio, quotes, draft)).toBeNull();
    const result = project(rows, portfolio, quotes, { ...draft, amount: 'ALL' })!;
    expect(result[0].value).toBe(0);
    expect(result.at(-1)?.value).toBe(11000);
    expect(rows[0].value).toBe(6000);
  });
  it('rebases all weights after a shock, including unaffected cash', () => {
    const result = stress(rows, { AAPL: -50, CASH: 10 });
    expect(result.at(-1)?.weight).toBeCloseTo((5000 / 22000) * 100);
    expect(result.reduce((s, r) => s + r.weight, 0)).toBeCloseTo(100);
  });
});
describe('liquid field layout', () => {
  const full = CATALOG.slice(5).reduce(addPosition, portfolio);
  const crowded = holdings(full, quotes).map((r, i) => ({ ...r, value: (i + 1) * 100 }));
  it.each([
    [300, 400],
    [360, 500],
    [740, 420],
    [948, 440],
    [1500, 760],
  ])('preserves scale, bounds and separation at %d x %d', (w, h) => {
    for (const data of [
      rows,
      crowded,
      rows.map((r, i) => ({ ...r, value: i === 0 ? 22000 : 600 })),
    ]) {
      const nodes = pack(data, w, h);
      expect(nodes).toHaveLength(data.length);
      const scale = nodes[0].r ** 2 / data[0].value;
      for (const [i, a] of nodes.entries()) {
        expect(a.r ** 2 / data[i].value).toBeCloseTo(scale, 8);
        expect(Math.min(a.x, a.y, w - a.x, h - a.y)).toBeGreaterThanOrEqual(a.r);
        for (const b of nodes.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r);
      }
    }
  });
});
