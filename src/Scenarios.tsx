import type { CSSProperties, Dispatch, SetStateAction } from 'react';
import { ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react';
import { CASH, money, percent, scenarioValue, type Holding } from './domain';
import { stress } from './marketView';
import { IconButton, StockMark } from './components';

export function Scenarios({
  current,
  draft,
  shocks,
  setShocks,
  onBack,
}: {
  current: Holding[];
  draft: { rows: Holding[]; from: string; to: string; amount: number } | null;
  shocks: Record<string, number>;
  setShocks: Dispatch<SetStateAction<Record<string, number>>>;
  onBack: () => void;
}) {
  const rows = draft?.rows ?? current;
  const complete = !!rows.length && rows.every((r) => r.quoted);
  const stocks = rows.filter((r) => r.symbol !== CASH);
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const marked = stress(rows, shocks);
  const scenarioTotal = scenarioValue(rows, shocks);
  const baseline = scenarioValue(current, shocks);
  const difference = Math.abs(scenarioTotal - baseline) < 0.005 ? 0 : scenarioTotal - baseline;
  const scale = Math.max(1, ...rows.map((r) => r.weight), ...marked.map((r) => r.weight));
  return (
    <div className="scenario-layout">
      <section className="scenario-controls">
        <div className="section-toolbar">
          <div>
            <h2>Price shocks</h2>
            <span className="muted small-text">
              {draft
                ? 'Hypothetical · Includes unconfirmed transfer'
                : 'Hypothetical · Current holdings held constant'}
            </span>
          </div>
          <IconButton label="Reset scenario" onClick={() => setShocks({})}>
            <RotateCcw size={17} />
          </IconButton>
        </div>
        <div className="scenario-presets">
          <button
            className="button secondary"
            onClick={() => setShocks(Object.fromEntries(stocks.map((r) => [r.symbol, -10])))}
            disabled={!complete}
          >
            Market −10%
          </button>
          <button
            className="button secondary"
            onClick={() => setShocks(Object.fromEntries(stocks.map((r) => [r.symbol, 10])))}
            disabled={!complete}
          >
            Market +10%
          </button>
          <button
            className="button secondary"
            onClick={() =>
              setShocks(
                Object.fromEntries(
                  stocks.map((r) => [r.symbol, r.sector === 'Technology' ? -20 : 0]),
                ),
              )
            }
            disabled={!complete}
          >
            Technology −20%
          </button>
        </div>
        {stocks.map((r) => (
          <div className="shock-row" key={r.symbol}>
            <div className="shock-label">
              <StockMark row={r} small />
              <label htmlFor={`shock-${r.symbol}`}>
                {r.symbol}
                <small>{r.name}</small>
              </label>
              <output
                htmlFor={`shock-${r.symbol}`}
                className={(shocks[r.symbol] ?? 0) < 0 ? 'negative' : 'positive'}
              >
                {percent(shocks[r.symbol] ?? 0)}
              </output>
            </div>
            <input
              style={{ '--progress': 50 + (shocks[r.symbol] ?? 0) + '%' } as CSSProperties}
              id={`shock-${r.symbol}`}
              type="range"
              min="-50"
              max="50"
              step="1"
              value={shocks[r.symbol] ?? 0}
              onChange={(e) => setShocks((s) => ({ ...s, [r.symbol]: Number(e.target.value) }))}
              disabled={!complete}
            />
            <div className="range-scale">
              <span>−50%</span>
              <span>0%</span>
              <span>+50%</span>
            </div>
          </div>
        ))}
      </section>
      <aside className="scenario-result">
        <span className="eyebrow">{draft ? 'OUTCOME WITH TRANSFER' : 'HYPOTHETICAL OUTCOME'}</span>
        <h2>{complete ? money(scenarioTotal) : '—'}</h2>
        <span className={scenarioTotal >= total ? 'positive' : 'negative'}>
          {complete
            ? `${money(scenarioTotal - total)} (${percent(total ? (scenarioTotal / total - 1) * 100 : 0)})`
            : 'Awaiting prices'}
        </span>
        {draft && (
          <div className="draft-summary">
            <div className="section-toolbar">
              <strong>
                {draft.from} <ArrowRight size={14} /> {draft.to} · {money(draft.amount)}
              </strong>
              <button className="text-button" onClick={onBack}>
                Back to transfer <ArrowUpRight size={14} />
              </button>
            </div>
            <dl className="detail-list">
              <div>
                <dt>Same shock without transfer</dt>
                <dd>{money(baseline)}</dd>
              </div>
              <div>
                <dt>Difference from transfer</dt>
                <dd className={difference > 0 ? 'positive' : difference < 0 ? 'negative' : ''}>
                  {difference > 0 ? '+' : ''}
                  {money(difference)}
                </dd>
              </div>
            </dl>
          </div>
        )}
        <div className="scenario-comparison">
          {complete &&
            marked.map((r, i) => (
              <div key={r.symbol}>
                <strong>{r.symbol}</strong>
                <div className="comparison-track">
                  <span
                    style={{
                      width: (rows[i].weight / scale) * 100 + '%',
                      background: r.color + '77',
                    }}
                  />
                  <span style={{ width: (r.weight / scale) * 100 + '%', background: r.color }} />
                </div>
                <span>{r.weight.toFixed(1)}%</span>
                <strong>{money(r.value)}</strong>
              </div>
            ))}
        </div>
        <div className="scenario-key">
          <span>
            <i className="key-before" />
            {draft ? 'Draft weight' : 'Current weight'}
          </span>
          <span>
            <i />
            Scenario weight
          </span>
        </div>
        <p className="modal-note">
          Price-shock estimate, not a forecast. No trades, correlations, dividends, taxes, or fees.
          Cash is unchanged.
        </p>
      </aside>
    </div>
  );
}
