import { describe, expect, it, vi } from 'vitest';
import { Market, parseQuote, parseSymbols } from '../server/market';

describe('provider boundary', () => {
  it('validates and deduplicates only supported symbols', () => {
    expect(parseSymbols('AAPL,NVDA,AAPL')).toEqual(['AAPL', 'NVDA']);
    expect(() => parseSymbols('AAPL,https://evil.test')).toThrow();
    expect(() => parseSymbols('aapl')).toThrow();
    expect(() => parseSymbols('')).toThrow();
  });
  it('normalizes real quote timestamps without calling old trades live', () => {
    const q = parseQuote('AAPL', { c: 200, pc: 190, t: 1700000000 }, 1800000000000);
    expect(q?.tradeAt).toBe(1700000000000);
    expect(q?.receivedAt).toBe(1800000000000);
  });
  it.each([
    {},
    null,
    { c: 0, pc: 100, t: 1700000000 },
    { c: Infinity, pc: 100, t: 1700000000 },
    { c: 10, pc: 0, t: 1700000000 },
    { c: 10, pc: 100, t: Infinity },
  ])('rejects invalid upstream payloads', (raw) => {
    expect(parseQuote('AAPL', raw)).toBeNull();
  });
  it('starts unconfigured without pretending to be live', () => {
    const market = new Market('');
    market.start();
    expect(market.state.configured).toBe(false);
    expect(market.state.transport).toBe('offline');
    expect(market.state.quotes).toEqual({});
    market.stop();
  });

  it.each([
    { open: false, age: 120_000, useClose: true },
    { open: false, age: 5_000, useClose: false },
    { open: true, age: 120_000, useClose: false },
    { open: undefined, age: 120_000, useClose: false },
  ])('reconciles an after-hours trade (open=$open, age=$age)', async ({ open, age, useClose }) => {
    const now = Date.now();
    const market = new Market('fixture-token');
    const streamed = {
      symbol: 'AAPL',
      price: 205,
      previousClose: 199,
      tradeAt: now - 180_000,
      receivedAt: now - age,
    };
    market.state.quotes.AAPL = streamed;
    market.state.market = 'closed';
    const close = Math.floor(now / 1000) - 3600;
    const mock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) =>
        Response.json(
          String(url).includes('market-status') ? { isOpen: open } : { c: 200, pc: 199, t: close },
        ),
      );
    try {
      await market.refresh();
      const result = market.state.quotes.AAPL;
      if (useClose) {
        expect(result.price).toBe(200);
        expect(result.tradeAt).toBe(close * 1000);
        expect(result.receivedAt).toBeGreaterThanOrEqual(now);
      } else expect(result).toEqual(streamed);
    } finally {
      market.stop();
      mock.mockRestore();
    }
  });
});

it('only publishes safe provider errors when requests fail', async () => {
  const market = new Market('fixture-token');
  const mock = vi
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('private upstream response'));
  try {
    await market.refresh();
    expect(market.state.error).toBe('Unable to retrieve market data.');
    expect(JSON.stringify(market.state)).not.toContain('private upstream');
    expect(market.state.transport).toBe('offline');
  } finally {
    mock.mockRestore();
    market.stop();
  }
});
