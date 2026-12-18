import { marks, initials } from './marks';
import { fractionAmount } from './marketView';
import { ChevronDown, RotateCcw, ArrowLeftRight, ShieldCheck } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpDown, Check, Plus, Search, X } from 'lucide-react';

import {
  CASH,
  CATALOG,
  stockColor,
  money,
  percent,
  previewTransfer,
  sharesText,
  type Holding,
  type Portfolio,
  type Quotes,
} from './domain';

export function IconButton({
  label,
  children,
  onClick,
  disabled,
  pressed,
}: {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      className="icon-button"
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
    >
      {children}
    </button>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const dialog = ref.current!,
      previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      dialog.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="modal-heading">
        <h2 id={id}>{title}</h2>
        <IconButton label="Close dialog" onClick={onClose}>
          <X size={18} />
        </IconButton>
      </div>
      {children}
    </dialog>
  );
}
export function StockMark({
  row,
  small = false,
}: {
  row: Pick<Holding, 'symbol' | 'color'>;
  small?: boolean;
}) {
  const path = marks[row.symbol];
  return (
    <span
      className={small ? 'stock-mark small' : 'stock-mark'}
      aria-hidden="true"
      style={{ background: row.color }}
    >
      {path ? (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d={path} />
        </svg>
      ) : (
        (initials[row.symbol] ?? row.symbol[0])
      )}
    </span>
  );
}
export function Change({ value }: { value: number | null }) {
  return value === null ? (
    <span className="muted">—</span>
  ) : (
    <span className={value >= 0 ? 'positive' : 'negative'}>{percent(value)}</span>
  );
}
export function TransferTicket({
  portfolio,
  quotes,
  rows,
  from,
  to,
  amount,
  weight,
  setWeight,
  setRoute,
  setAmount,
  onReview,
  onUndo,
  onPreview,
  onStress,
  busy,
  previewing,
  onDismiss,
}: {
  portfolio: Portfolio | null;
  quotes: Quotes;
  rows: Holding[];
  from: string;
  to: string;
  amount: string;
  weight: string | null;
  setWeight: (s: string) => void;
  setRoute: (from: string, to: string) => void;
  setAmount: (s: string) => void;
  onReview: () => void;
  onUndo?: () => void;
  onPreview?: () => void;
  onStress?: () => void;
  busy?: boolean;
  previewing?: boolean;
  onDismiss?: () => void;
}) {
  const source = rows.find((r) => r.symbol === from),
    target = rows.find((r) => r.symbol === to);
  const available = source?.value ?? 0;
  const total = rows.every((r) => r.quoted) ? rows.reduce((s, r) => s + r.value, 0) : 0;
  const targetMode = weight !== null;
  const dollars = amount === 'ALL' ? available : Number(amount) || 0;
  let error = '',
    valid = false;
  if (portfolio && amount && amount !== '0.00') {
    try {
      previewTransfer(portfolio, quotes, from, to, amount);
      valid = true;
    } catch (e) {
      error = (e as Error).message;
    }
  }
  if (targetMode && weight && (!amount || dollars <= 0)) {
    error = 'Choose a weight above the current allocation, up to 100%.';
    valid = false;
  }
  const pct = available ? Math.min(100, Math.max(0, (100 * dollars) / available)) : 0;
  function fraction(value: number) {
    setAmount(fractionAmount(available, value));
  }
  function select(id: 'from' | 'to', row: Holding | undefined) {
    return (
      <div className="asset-select">
        {row && <StockMark row={row} />}
        <div>
          <label htmlFor={id}>{id === 'from' ? 'From' : 'To'}</label>
          <strong>{row?.symbol === CASH ? 'Cash' : (row?.symbol ?? 'Select')}</strong>
        </div>
        <span>{row?.quoted ? money(row.value) : '—'}</span>
        <ChevronDown size={16} />
        <select
          id={id}
          value={id === 'from' ? from : to}
          onChange={(e) => {
            const symbol = e.target.value;
            if (id === 'from') setRoute(symbol, symbol === to ? from : to);
            else setRoute(symbol === from ? to : from, symbol);
          }}
          disabled={!portfolio}
        >
          {rows.map((r) => (
            <option key={r.symbol} value={r.symbol}>
              {r.symbol === CASH ? 'Cash · USD' : r.symbol + ' · ' + r.name}
            </option>
          ))}
        </select>
      </div>
    );
  }
  const projected = (r: Holding | undefined, sign: number) =>
    total && r ? Math.max(0, ((r.value + sign * dollars) * 100) / total) : 0;
  return (
    <aside inert={busy} className="transfer-ticket" aria-labelledby="transfer-title">
      <div className="section-heading">
        <ArrowLeftRight size={18} />
        <h2 id="transfer-title">Transfer</h2>
        {onUndo && (
          <IconButton
            label="Undo last transfer"
            onClick={onUndo}
            disabled={!portfolio?.events.some((e) => !e.undone)}
          >
            <RotateCcw size={16} />
          </IconButton>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onReview();
        }}
      >
        <div className="routes">
          {select('from', source)}
          <div className="swap-line">
            <IconButton
              label="Swap source and destination"
              onClick={() => {
                setRoute(to, from);
              }}
              disabled={!portfolio}
            >
              <ArrowUpDown size={16} />
            </IconButton>
          </div>
          {select('to', target)}
        </div>
        <div className="amount-label">
          <label htmlFor="amount">{targetMode ? 'Target weight' : 'Amount'}</label>
          <button
            type="button"
            className="text-button"
            disabled={!portfolio || !total || !target}
            onClick={() => {
              if (targetMode) {
                setAmount(valid ? amount : '');
                return;
              }
              setWeight(projected(target, valid ? 1 : 0).toFixed(2));
            }}
          >
            {targetMode ? 'Enter dollars' : 'Set target %'}
          </button>
        </div>
        <div className="dollar-input">
          <span>{targetMode ? '%' : '$'}</span>
          <input
            id="amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={targetMode ? weight : amount === 'ALL' ? available.toFixed(2) : amount}
            placeholder="0.00"
            aria-invalid={!!error}
            aria-describedby={error ? 'transfer-error' : undefined}
            disabled={!portfolio}
            onChange={(e) => {
              const value = e.target.value;
              if (targetMode) setWeight(value);
              else setAmount(value);
            }}
          />
          <small>
            {targetMode
              ? valid
                ? money(dollars)
                : '—'
              : amount === 'ALL'
                ? 'ALL UNITS · USD'
                : 'USD'}
          </small>
        </div>
        <input
          type="range"
          aria-label="Percentage of source holding"
          min="0"
          max="100"
          step="1"
          value={pct}
          style={{
            background:
              'linear-gradient(to right,var(--accent) ' +
              pct +
              '%,var(--track) ' +
              pct +
              '%) center / 100% 4px no-repeat',
          }}
          onChange={(e) => fraction(Number(e.target.value))}
          disabled={!portfolio || !available}
        />
        <div className="fraction-buttons">
          {[10, 25, 50, 100].map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={Math.abs(pct - f) < 0.001}
              onClick={() => fraction(f)}
              disabled={!portfolio || !available}
            >
              {f === 100 ? 'Max' : f + '%'}
            </button>
          ))}
        </div>
        <div className="transfer-outcome">
          {error ? (
            <p className="form-error" id="transfer-error" role="alert">
              {error}
            </p>
          ) : (
            <>
              <div className="outcome-heading">
                {previewing ? 'Preview' : 'Allocation change'}
                {previewing && onStress && (
                  <button type="button" className="text-button" onClick={onStress}>
                    Stress test
                  </button>
                )}
                {onPreview && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={previewing ? onDismiss : onPreview}
                    disabled={!valid || !total}
                    aria-pressed={!!previewing}
                  >
                    {previewing ? 'Show current' : 'Preview'}
                  </button>
                )}
              </div>
              {[source, target].map((r, i) => (
                <div key={i} className="outcome-row">
                  <i style={{ background: r?.color }} />
                  {r?.symbol === CASH ? 'Cash' : (r?.symbol ?? '—')}
                  <span>{total && r ? r.weight.toFixed(1) + '%' : '—'}</span>
                  <ArrowRight size={14} />
                  <strong>
                    {total && r && valid ? projected(r, i ? 1 : -1).toFixed(1) + '%' : '—'}
                  </strong>
                </div>
              ))}
            </>
          )}
        </div>
        <button className="button primary full" type="submit" disabled={!valid}>
          Review transfer <ArrowRight size={17} />
        </button>
        <div className="ticket-foot">
          <ShieldCheck size={14} />
          Virtual funds only
        </div>
      </form>
    </aside>
  );
}

export function AddStock({
  portfolio,
  onAdd,
  onClose,
}: {
  portfolio: Portfolio;
  onAdd: (s: (typeof CATALOG)[number]) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = CATALOG.filter((s) =>
    `${s.symbol} ${s.name} ${s.sector}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Modal title="Add a stock" onClose={onClose}>
      <label className="sr-only" htmlFor="stock-search">
        Search supported US stocks
      </label>
      <div className="search-input">
        <Search size={17} />
        <input
          id="stock-search"
          autoFocus
          placeholder="Search US stocks"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="stock-results">
        {filtered.map((s) => {
          const added = portfolio.positions.some((p) => p.symbol === s.symbol);
          return (
            <button
              className="stock-result"
              key={s.symbol}
              disabled={added}
              onClick={() => onAdd(s)}
            >
              <StockMark row={{ symbol: s.symbol, color: stockColor(s.symbol) }} />
              <span>
                <strong>{s.symbol}</strong>
                <small>{s.name}</small>
              </span>
              <span className="result-sector">{s.sector}</span>
              {added ? <Check size={17} /> : <Plus size={17} />}
            </button>
          );
        })}
        {!filtered.length && <p className="empty-text">No supported stocks match “{query}”.</p>}
      </div>
      <div className="modal-note">{portfolio.positions.length} of 12 positions · USD equities</div>
    </Modal>
  );
}

export function TransferReview({
  portfolio,
  quotes,
  from,
  to,
  amount,
  at,
  onClose,
  onConfirm,
  error,
}: {
  portfolio: Portfolio;
  quotes: Quotes;
  from: string;
  to: string;
  amount: string;
  at: number;
  onClose: () => void;
  onConfirm: () => void;
  error: string;
}) {
  let t: ReturnType<typeof previewTransfer> | null = null,
    previewError = '';
  try {
    t = previewTransfer(portfolio, quotes, from, to, amount, at);
  } catch (e) {
    previewError = (e as Error).message;
  }
  const [seconds, setSeconds] = useState(30);
  useEffect(() => {
    const timer = setInterval(
      () => setSeconds(Math.max(0, 30 - Math.floor((Date.now() - at) / 1000))),
      1000,
    );
    return () => clearInterval(timer);
  }, [at]);
  if (!t)
    return (
      <Modal title="Quote unavailable" onClose={onClose}>
        <p className="form-error" role="alert">
          {previewError}
        </p>
        <button className="button secondary" onClick={onClose}>
          Back to transfer
        </button>
      </Modal>
    );
  return (
    <Modal title="Review transfer" onClose={onClose}>
      <div className="review-amount">{money(t.dollars.toNumber())}</div>
      <div className="review-route">
        <span>{from}</span>
        <ArrowRight size={22} />
        <span>{to}</span>
      </div>
      <dl className="detail-list">
        <div>
          <dt>{from === CASH ? 'Cash out' : 'Shares sold'}</dt>
          <dd>
            {from === CASH ? money(t.dollars.toNumber()) : sharesText(t.fromUnits.toNumber())}
          </dd>
        </div>
        <div>
          <dt>{to === CASH ? 'Cash in' : 'Shares bought'}</dt>
          <dd>{to === CASH ? money(t.dollars.toNumber()) : sharesText(t.toUnits.toNumber())}</dd>
        </div>
        <div>
          <dt>Source price</dt>
          <dd>{money(t.fromPrice.toNumber())}</dd>
        </div>
        <div>
          <dt>Destination price</dt>
          <dd>{money(t.toPrice.toNumber())}</dd>
        </div>
        {amount === 'ALL' && (
          <div>
            <dt>Entire position value</dt>
            <dd>{money(t.dollars.toNumber(), 8)}</dd>
          </div>
        )}
        <div>
          <dt>Fees / slippage</dt>
          <dd>$0.00 / 0%</dd>
        </div>
        <div>
          <dt>Sandbox quote lock</dt>
          <dd>{seconds ? `${seconds}s remaining` : 'Expired'}</dd>
        </div>
      </dl>
      <div className="review-disclaimer">
        Virtual reallocation at the displayed prices. No brokerage order is placed.
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button className="button secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="button primary" onClick={onConfirm} disabled={!seconds}>
          Confirm transfer <ArrowRight size={16} />
        </button>
      </div>
    </Modal>
  );
}
