import { useState } from 'react';
import { ArrowRight, ChevronRight, History, RotateCcw } from 'lucide-react';
import { CASH, money, sharesText, type Portfolio } from './domain';
import { Modal } from './components';
export function dateLabel(value: number) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
export function Activity({
  portfolio,
  onUndo,
  onSandbox,
}: {
  portfolio: Portfolio | null;
  onUndo: () => void;
  onSandbox: () => void;
}) {
  const [receipt, setReceipt] = useState<Portfolio['events'][number] | null>(null);
  return (
    <section className="activity-section">
      <div className="section-toolbar">
        <h2>
          Transfer journal <span className="count-badge">{portfolio?.events.length ?? 0}</span>
        </h2>
        <button
          className="button secondary"
          disabled={!portfolio?.events.some((e) => !e.undone)}
          onClick={onUndo}
        >
          <RotateCcw size={15} /> Undo last transfer
        </button>
      </div>
      {portfolio?.events.length ? (
        <div className="table-scroll">
          <table>
            <caption className="sr-only">Virtual transfer history</caption>
            <thead>
              <tr>
                <th scope="col">Transfer</th>
                <th scope="col">Time</th>
                <th scope="col">Amount</th>
                <th scope="col">Units received</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {portfolio.events.map((e) => (
                <tr key={e.id}>
                  <th scope="row">
                    <button
                      className="journal-route"
                      aria-label={'View receipt for ' + e.from + ' to ' + e.to}
                      onClick={() => setReceipt(e)}
                    >
                      {e.from}
                      <ArrowRight size={15} />
                      {e.to}
                      <ChevronRight size={14} />
                    </button>
                  </th>
                  <td className="muted">{dateLabel(e.at)}</td>
                  <td>{money(Number(e.amount))}</td>
                  <td className="numeric muted">
                    {sharesText(e.toUnits)} {e.to === CASH ? 'USD' : 'shares'}
                  </td>
                  <td>
                    <span className={e.undone ? 'event-status muted' : 'event-status positive'}>
                      {e.undone ? 'Inactive' : 'Completed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="journal-empty">
          <History size={38} strokeWidth={1} />
          <h3>No transfers yet</h3>
          <p>Your portfolio starts here.</p>
          <button className="button secondary" onClick={onSandbox}>
            Open sandbox <ArrowRight size={16} />
          </button>
        </div>
      )}
      {receipt && (
        <Modal title="Transfer receipt" onClose={() => setReceipt(null)}>
          <div className="review-amount">{money(Number(receipt.amount))}</div>
          <div className="review-route">
            <span>{receipt.from}</span>
            <ArrowRight size={20} />
            <span>{receipt.to}</span>
          </div>
          <dl className="detail-list">
            <div>
              <dt>Status</dt>
              <dd>{receipt.undone ? 'Inactive' : 'Completed'}</dd>
            </div>
            <div>
              <dt>Recorded</dt>
              <dd>{new Date(receipt.at).toLocaleString()}</dd>
            </div>
            <div>
              <dt>Source price</dt>
              <dd>{money(Number(receipt.fromPrice))}</dd>
            </div>
            <div>
              <dt>Destination price</dt>
              <dd>{money(Number(receipt.toPrice))}</dd>
            </div>
            <div>
              <dt>{receipt.from === CASH ? 'Cash out' : 'Shares sold'}</dt>
              <dd>
                {receipt.from === CASH
                  ? money(Number(receipt.amount))
                  : sharesText(receipt.fromUnits)}
              </dd>
            </div>
            <div>
              <dt>{receipt.to === CASH ? 'Cash in' : 'Shares bought'}</dt>
              <dd>
                {receipt.to === CASH ? money(Number(receipt.amount)) : sharesText(receipt.toUnits)}
              </dd>
            </div>
          </dl>
        </Modal>
      )}
    </section>
  );
}
