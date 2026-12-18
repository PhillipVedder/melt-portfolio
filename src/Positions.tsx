import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowRightLeft,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { CASH, money, sharesText, type Holding, type Quotes } from './domain';
import { Change, StockMark, IconButton, Modal } from './components';

type Sort = 'value' | 'symbol' | 'changePct' | 'price' | 'weight' | 'shares';
interface Props {
  rows: Holding[];
  quotes: Quotes;
  compact: boolean;
  onAll: () => void;
  onMove: (row: Holding) => void;
  onRemove: (symbol: string) => void;
  onAdd: () => void;
  selected: string | null;
  inspect: (symbol: string | null) => void;
}

export function Positions({
  rows,
  quotes,
  compact,
  onAll,
  onMove,
  onRemove,
  onAdd,
  selected,
  inspect,
}: Props) {
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<Sort>('value');
  const [asc, setAsc] = useState(false);
  const complete = rows.length > 0 && rows.every((r) => r.quoted);
  const visible = rows
    .filter((r) =>
      (r.name + ' ' + r.symbol + ' ' + r.sector)
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
    )
    .sort((a, b) => {
      if (a[sort] === null || b[sort] === null)
        return Number(a[sort] === null) - Number(b[sort] === null);
      return (
        (asc ? 1 : -1) *
        (sort === 'symbol' ? a.symbol.localeCompare(b.symbol) : Number(a[sort]) - Number(b[sort]))
      );
    });
  const selectedRow = rows.find((r) => r.symbol === selected);
  const quote = selected ? quotes[selected] : undefined;
  const head = (key: Sort, label: string) => (
    <th
      className={'col-' + key}
      aria-sort={sort === key ? (asc ? 'ascending' : 'descending') : undefined}
      scope="col"
    >
      <button
        onClick={() => {
          setSort(key);
          setAsc(sort === key ? !asc : key === 'symbol');
        }}
      >
        {label}
        {key === sort && (asc ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}
      </button>
    </th>
  );
  return (
    <section className={'positions' + (compact ? ' compact-list' : '')}>
      <div className="section-toolbar">
        <h2>
          {compact ? 'Holdings' : 'All positions'}{' '}
          <span className="count-badge">{rows.length}</span>
        </h2>
        {compact ? (
          <button className="text-button" onClick={onAll}>
            View all <ArrowUpRight size={15} />
          </button>
        ) : (
          <label className="search-input">
            <Search size={16} />
            <input
              type="search"
              aria-label="Filter holdings"
              value={filter}
              placeholder="Search"
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
        )}
      </div>
      <div className="table-scroll">
        <table>
          <caption className="sr-only">Holdings and current allocations</caption>
          <thead>
            <tr>
              {head('symbol', 'Asset')}
              {head('price', 'Price')}
              {head('changePct', 'Day change')}
              {head('shares', 'Shares')}
              {head('value', 'Market value')}
              {head('weight', 'Weight')}
              <th scope="col" className="col-actions">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.symbol}>
                <th scope="row">
                  <button
                    className="asset-cell"
                    aria-label={'View details for ' + r.symbol}
                    onClick={() => inspect(r.symbol)}
                  >
                    <StockMark row={r} small />
                    <strong>{r.symbol === CASH ? 'Cash' : r.symbol}</strong>
                    <small>{r.name}</small>
                  </button>
                </th>
                <td className="col-price">{r.price === null ? '—' : money(r.price)}</td>
                <td className="col-changePct">
                  <Change value={r.changePct} />
                </td>
                <td className="col-shares">{r.symbol === CASH ? '—' : sharesText(r.shares)}</td>
                <td>{r.quoted ? money(r.value) : 'Unpriced'}</td>
                <td>
                  <div className="weight-cell">
                    <div>
                      <div style={{ width: r.weight + '%', background: r.color }} />
                    </div>
                    {complete ? r.weight.toFixed(1) + '%' : '—'}
                  </div>
                </td>
                <td className="col-actions">
                  <div className="row-actions">
                    <IconButton
                      label={r.value ? 'Move capital from ' + r.symbol : 'Fund ' + r.symbol}
                      onClick={() => onMove(r)}
                    >
                      <ArrowRightLeft size={16} />
                    </IconButton>
                    {!compact && r.symbol !== CASH && !Number(r.shares) && (
                      <IconButton label={'Remove ' + r.symbol} onClick={() => onRemove(r.symbol)}>
                        <Trash2 size={15} />
                      </IconButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <p className="empty-text">
          {filter ? 'No holdings match this search.' : 'Waiting for quotes.'}
        </p>
      )}
      {!compact && rows.length < 13 && !!rows.length && (
        <button className="text-button more" onClick={onAdd}>
          <Plus size={14} /> Add a position
        </button>
      )}
      {selectedRow && (
        <Modal title={selectedRow.name} onClose={() => inspect(null)}>
          <div className="stock-summary">
            <StockMark row={selectedRow} />
            <strong>{selectedRow.symbol}</strong>
            <span>{selectedRow.sector}</span>
            <Change value={selectedRow.changePct} />
          </div>
          <dl className="detail-list">
            <div>
              <dt>Market value</dt>
              <dd>{selectedRow.quoted ? money(selectedRow.value) : 'Unpriced'}</dd>
            </div>
            <div>
              <dt>Weight</dt>
              <dd>{complete ? selectedRow.weight.toFixed(2) + '%' : '—'}</dd>
            </div>
            {selected !== CASH && (
              <>
                <div>
                  <dt>Shares</dt>
                  <dd>{sharesText(selectedRow.shares)}</dd>
                </div>
                <div>
                  <dt>Share price</dt>
                  <dd>{quote ? money(quote.price) : '—'}</dd>
                </div>
                <div>
                  <dt>Previous close</dt>
                  <dd>{quote ? money(quote.previousClose) : '—'}</dd>
                </div>
                <div>
                  <dt>Position change vs. close</dt>
                  <dd>
                    {quote
                      ? money(Number(selectedRow.shares) * (quote.price - quote.previousClose))
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Last trade</dt>
                  <dd>
                    {quote?.tradeAt
                      ? new Date(quote.tradeAt).toLocaleString()
                      : quote
                        ? 'Practice price'
                        : '—'}
                  </dd>
                </div>
              </>
            )}
          </dl>
          <div className="modal-actions">
            {selectedRow.symbol !== CASH && !Number(selectedRow.shares) && (
              <button
                className="button danger"
                onClick={() => {
                  inspect(null);
                  onRemove(selectedRow.symbol);
                }}
              >
                Remove
              </button>
            )}
            <button
              className="button primary"
              onClick={() => {
                inspect(null);
                onMove(selectedRow);
              }}
            >
              <ArrowRightLeft size={16} /> {selectedRow.value ? 'Move from' : 'Fund'}{' '}
              {selectedRow.symbol}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
