import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  ChartPie,
  ChevronDown,
  FlaskConical,
  History,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Upload,
  WifiOff,
  X,
  Wallet,
  BriefcaseBusiness,
  Radio,
} from 'lucide-react';
import {
  addPosition,
  STARTER,
  CASH,
  CATALOG,
  csvCell,
  holdings,
  money,
  parseBackup,
  percent,
  removePosition,
  seedPortfolio,
  transfer,
  undo,
  usableQuote,
  type Quotes,
} from './domain';
import { usePortfolio } from './usePortfolio';
import { AddStock, IconButton, Modal, TransferReview, TransferTicket } from './components';
import { BlobField } from './BlobField';
import { Scenarios } from './Scenarios';
import { Activity, dateLabel } from './Activity';
import { Positions } from './Positions';
import { amountForTarget, fractionAmount, project, type Draft } from './marketView';
import type { Display } from './liquid';

type View = 'sandbox' | 'holdings' | 'scenarios' | 'activity';
type Review = { from: string; to: string; amount: string; quotes: Quotes; at: number };
const NAV = [
  { id: 'sandbox', label: 'Sandbox', icon: LayoutGrid },
  { id: 'holdings', label: 'Holdings', icon: ChartPie },
  { id: 'scenarios', label: 'Scenarios', icon: FlaskConical },
  { id: 'activity', label: 'Activity', icon: History },
] as const;
const demo = import.meta.env.MODE === 'demo';
const practice =
  demo ||
  (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('practice'));
function switchFeed() {
  const url = new URL(window.location.href);
  if (practice) url.searchParams.delete('practice');
  else url.searchParams.set('practice', '1');
  window.location.assign(url);
}

function download(name: string, data: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const sectorColors = [
  '#80e6bd',
  '#ac95ff',
  '#ffb861',
  '#87caff',
  '#ec94bf',
  '#d1f471',
  '#fd8488',
  '#c0c0cd',
];

export function App() {
  const { portfolio, setPortfolio, feed, now, storageError, recovery, clearRecovery } =
    usePortfolio(practice);
  const [view, setView] = useState<View>('sandbox');
  const [selected, setSelected] = useState('');
  const [from, setFrom] = useState('CASH'),
    [to, setTo] = useState(portfolio?.positions[0]?.symbol ?? 'AAPL'),
    [inputAmount, setInputAmount] = useState('500.00');
  const [weight, setWeight] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [modal, setModal] = useState<
    'feed' | 'performance' | 'add' | 'settings' | 'reset' | 'import' | null
  >(null);
  const [review, setReview] = useState<Review | null>(null),
    [reviewError, setReviewError] = useState('');
  const [toast, setToast] = useState('');
  const [burst, setBurst] = useState<{ from: string; to: string; id: string } | null>(null);
  const [shocks, setShocks] = useState<Record<string, number>>({});
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseBackup> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const rows = portfolio ? holdings(portfolio, feed.quotes) : [];
  const complete = !!portfolio && rows.every((r) => r.quoted);
  const total = rows.reduce((s, r) => s + r.value, 0);
  const stocks = rows.filter((r) => r.symbol !== CASH);
  const largest = [...stocks].sort((a, b) => b.value - a.value)[0];
  const sectors = Object.entries(
    rows.reduce<Record<string, number>>((a, r) => {
      a[r.sector] = (a[r.sector] ?? 0) + r.weight;
      return a;
    }, Object.create(null)),
  ).sort((a, b) => b[1] - a[1]);
  const stale = portfolio?.positions.some((p) => !usableQuote(feed.quotes[p.symbol], now)) ?? true;
  const feedTimes = Object.values(feed.quotes).map((q) => q.receivedAt);
  const checkedAgo = feedTimes.length
    ? Math.max(0, Math.floor((now - Math.min(...feedTimes)) / 1000))
    : null;
  const quoteTimes = Object.values(feed.quotes).map((q) => q.tradeAt);
  const feedLabel =
    feed.transport === 'streaming'
      ? 'Stream connected'
      : feed.transport === 'polling'
        ? 'Quote polling'
        : feed.transport === 'connecting'
          ? 'Connecting'
          : 'Feed offline';
  const currentTitle = NAV.find((n) => n.id === view)!.label;
  useEffect(() => {
    document.title = `${currentTitle} | Melt`;
  }, [currentTitle]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 5500);
    return () => clearTimeout(t);
  }, [toast]);
  function attempt(fn: () => void) {
    try {
      fn();
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'This action could not be completed.');
    }
  }
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<Display>('Value');
  const [inspect, setInspect] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [pour, setPour] = useState<Draft | null>(null);
  const spaceRoute = useRef<{ route: string; percent: number } | null>(null);
  const canReset = STARTER.every((p) => usableQuote(feed.quotes[p.symbol], now));
  const amount =
    weight === null
      ? inputAmount
      : complete
        ? amountForTarget(total, rows.find((r) => r.symbol === to)?.value ?? 0, weight)
        : '';
  function setAmount(dollars: string) {
    spaceRoute.current = null;
    setWeight(null);
    setInputAmount(dollars);
  }
  const draft = pour ?? { from, to, amount };
  const projection =
    (preview || pour) && complete ? project(rows, portfolio, feed.quotes, draft) : null;
  const previous = complete
    ? rows.reduce(
        (s, r) =>
          s +
          (r.symbol === CASH
            ? r.value
            : Number(r.shares) * (feed.quotes[r.symbol]?.previousClose ?? 0)),
        0,
      )
    : 0;
  const delta = complete && Math.abs(total - previous) > 0.005 ? total - previous : 0;
  useEffect(() => {
    if (!expanded) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setExpanded(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [expanded]);
  function navigate(next: View) {
    setPour(null);
    setView(next);
    spaceRoute.current = null;
    setExpanded(false);
    setInspect(null);
    if (next !== 'scenarios' && next !== 'sandbox') setPreview(false);
    window.scrollTo(0, 0);
  }
  function refresh() {
    if (demo) return;
    void fetch('/api/refresh', { method: 'POST' })
      .then((r) => setToast(r.ok ? 'Quote refresh requested.' : 'Quote refresh failed.'))
      .catch(() => setToast('The data service is unavailable.'));
  }
  function undoLast() {
    if (!portfolio) return;
    attempt(() => {
      const next = undo(portfolio);
      setPortfolio(next);
      setPreview(false);
      spaceRoute.current = null;
      setToast('Transfer undone. Original quantities restored.');
    });
  }
  function choose(symbol: string) {
    spaceRoute.current = null;
    if (weight !== null) setAmount(Number(amount) > 0 ? amount : '');
    setSelected(symbol);
    setFrom(symbol);
    setPreview(false);
    if (symbol === to) setTo(symbol === CASH ? (stocks[0]?.symbol ?? CASH) : CASH);
  }
  function focusTicket() {
    requestAnimationFrame(() => {
      document.getElementById('amount')?.focus({ preventScroll: true });
      if (window.innerWidth < 960)
        document.querySelector('.transfer-ticket')?.scrollIntoView({
          block: 'center',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    });
  }
  function stage(source: string, target: string, pct: number, repeat: boolean) {
    const route = source + '-' + target;
    const value = rows.find((r) => r.symbol === source)?.value ?? 0;
    if (!value) return;
    const prior = repeat && spaceRoute.current?.route === route ? spaceRoute.current.percent : 0;
    const percent = Math.min(100, prior + pct);
    const next = fractionAmount(value, percent);
    setFrom(source);
    setTo(target);
    setSelected(source);
    setAmount(next);
    if (repeat) spaceRoute.current = { route, percent };
    setExpanded(false);
    setPreview(true);
    if (!repeat) focusTicket();
    else
      setToast(
        (next === 'ALL' ? money(value) : money(Number(next))) +
          ' staged from ' +
          source +
          ' to ' +
          target +
          '.',
      );
  }
  function openReview() {
    setReviewError('');
    setReview({ from, to, amount, at: Date.now(), quotes: structuredClone(feed.quotes) });
  }
  function confirmTransfer() {
    if (!review || !portfolio) return;
    try {
      if (Date.now() - review.at > 30_000)
        throw new Error('The quote lock expired. Close this preview and review again.');
      if ([review.from, review.to].some((s) => s !== CASH && !usableQuote(feed.quotes[s])))
        throw new Error('The feed is stale. Refresh quotes before confirming.');
      const updated = transfer(
        portfolio,
        review.quotes,
        review.from,
        review.to,
        review.amount,
        Date.now(),
        crypto.randomUUID(),
        review.at,
      );
      setPortfolio(updated);
      setPreview(false);
      spaceRoute.current = null;
      setBurst({ from: review.from, to: review.to, id: updated.events[0].id });
      setToast(
        `${money(Number(updated.events[0].amount))} moved from ${review.from} to ${review.to}.`,
      );
      setReview(null);
      setAmount('0.00');
    } catch (e) {
      setReviewError((e as Error).message);
    }
  }
  function exportCSV() {
    if (!complete) return;
    const body = [
      ['Symbol', 'Name', 'Shares', 'Price USD', 'Value USD', 'Weight percent', 'Trade timestamp'],
      ...rows.map((r) => [
        r.symbol,
        r.name,
        r.shares,
        r.price,
        r.value.toFixed(2),
        r.weight.toFixed(4),
        feed.quotes[r.symbol]?.tradeAt ? new Date(feed.quotes[r.symbol].tradeAt).toISOString() : '',
      ]),
    ]
      .map((row) => row.map(csvCell).join(','))
      .join('\n');
    download(practice ? 'melt-practice-holdings.csv' : 'melt-holdings.csv', body, 'text/csv');
    setToast('Holdings exported.');
  }
  async function readImport(file?: File) {
    if (!file) return;
    try {
      if (file.size > 200_000) throw new Error('Backup is too large.');
      const next = parseBackup(await file.text());
      if (next.positions.some((p) => !CATALOG.some((c) => c.symbol === p.symbol)))
        throw new Error('The backup includes unsupported stocks.');
      setPendingImport(next);
      setModal('import');
    } catch {
      setToast('This file is not a valid Melt backup. Your portfolio has not changed.');
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <>
      <a inert={expanded} href="#main" className="skip-link">
        Skip to workspace
      </a>
      <header inert={expanded} className="app-header">
        <div className="header-inner">
          <a
            className="brand"
            href="#"
            aria-label="Melt home"
            onClick={(e) => {
              e.preventDefault();
              navigate('sandbox');
            }}
          >
            <img src={import.meta.env.BASE_URL + 'melt.svg'} width="37" height="32" alt="" />
            Melt
          </a>
          <nav className="main-nav" aria-label="Workspace">
            {NAV.map((n) => (
              <button
                key={n.id}
                className={view === n.id ? 'active' : ''}
                aria-current={view === n.id ? 'page' : undefined}
                onClick={() => navigate(n.id)}
              >
                <n.icon size={17} />
                {n.label}
              </button>
            ))}
          </nav>
          <div className="header-end">
            <button
              className="feed-status"
              onClick={() => setModal('feed')}
              title="Market data and quote status"
            >
              <i
                className={
                  practice
                    ? 'demo-dot'
                    : !complete || stale
                      ? 'pending-dot'
                      : feed.market === 'open'
                        ? 'open-dot'
                        : 'closed-dot'
                }
              />
              {practice
                ? 'Practice prices'
                : !complete
                  ? feed.error
                    ? 'Feed unavailable'
                    : 'Connecting'
                  : stale
                    ? 'Stale quotes'
                    : feed.market === 'closed'
                      ? 'Market closed'
                      : feed.market === 'open'
                        ? 'Market open'
                        : 'Market status'}
              <ChevronDown size={13} />
            </button>
            <IconButton label="Workspace settings" onClick={() => setModal('settings')}>
              <Settings2 size={19} />
            </IconButton>
            <button
              className="avatar"
              title="Portfolio performance"
              aria-label="Portfolio performance"
              disabled={!complete}
              onClick={() => setModal('performance')}
            >
              <Wallet size={18} />
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <section inert={expanded} className="summary" aria-label="Portfolio summary">
          <div className="summary-primary">
            <h1>
              {view === 'sandbox'
                ? 'Portfolio value'
                : view === 'holdings'
                  ? 'Your holdings'
                  : view === 'activity'
                    ? 'Transfer activity'
                    : 'Scenarios'}
            </h1>
            <div className="total-value" data-testid="portfolio-total">
              {complete ? money(total) : '—'}
              <span>USD</span>
            </div>
            <button
              className="performance"
              disabled={!complete}
              onClick={() => setModal('performance')}
            >
              {complete ? (
                <>
                  <span className={delta >= 0 ? 'positive' : 'negative'}>
                    {delta >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                    {delta >= 0 ? '+' : ''}
                    {money(delta)} ({percent(previous ? (delta / previous) * 100 : 0)})
                  </span>
                  vs. prev close
                </>
              ) : (
                '$25,000 starting capital'
              )}
            </button>
          </div>
          <div className="minor">
            <span>
              <BriefcaseBusiness size={15} /> Invested
            </span>
            <strong>{complete ? money(total - Number(portfolio?.cash)) : '—'}</strong>
          </div>
          <div className="minor">
            <span>
              <Wallet size={15} /> Available cash
            </span>
            <strong>{portfolio ? money(Number(portfolio.cash)) : '—'}</strong>
          </div>
          <div className="page-actions">
            <button
              className="button secondary"
              aria-label="Export"
              title="Export holdings as CSV"
              onClick={exportCSV}
              disabled={!complete}
            >
              <ArrowDownToLine size={16} />
              <span aria-hidden="true" className="sr-only">
                CSV
              </span>{' '}
              Export
            </button>
            <button
              title="Add stock"
              className="button primary"
              onClick={() => setModal('add')}
              disabled={!portfolio || portfolio.positions.length >= 12}
            >
              <Plus size={17} />
              Add stock
            </button>
          </div>
        </section>
        {(storageError || feed.error || (portfolio && stale)) && (
          <div className="notice" inert={expanded} role="status">
            <WifiOff size={16} />
            <span>
              {storageError ||
                feed.error ||
                'Some quotes are stale or missing. Affected transfers are paused.'}
            </span>
            {storageError ? (
              <button className="text-button" onClick={() => setModal('settings')}>
                Recovery
              </button>
            ) : (
              <IconButton label="Retry market data" onClick={refresh}>
                <RefreshCw size={16} />
              </IconButton>
            )}
          </div>
        )}

        {view === 'sandbox' && (
          <div className={'workspace-grid' + (expanded ? ' expanded' : '')}>
            <section className="field-section">
              <div className="field-toolbar">
                <div className="section-heading">
                  <h2>{projection ? 'Transfer preview' : 'Allocation map'}</h2>
                  {projection ? (
                    <IconButton label="Close preview" onClick={() => setPreview(false)}>
                      <X size={16} />
                    </IconButton>
                  ) : (
                    <span className="count-badge">{rows.filter((r) => r.value > 0).length}</span>
                  )}
                </div>
                <div className="field-tools">
                  <div className="modes" aria-label="Blob labels" role="group">
                    {(['Value', 'Weight', 'Day change'] as const).map((m) => (
                      <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m}>
                        {m}
                      </button>
                    ))}
                  </div>
                  <IconButton
                    label={paused ? 'Resume motion' : 'Pause motion'}
                    onClick={() => setPaused((p) => !p)}
                    pressed={paused}
                  >
                    {paused ? <Play size={16} /> : <Pause size={16} />}
                  </IconButton>
                  <IconButton
                    label={expanded ? 'Exit expanded map' : 'Expand map'}
                    onClick={() => setExpanded((p) => !p)}
                  >
                    {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                  </IconButton>
                </div>
              </div>
              <BlobField
                rows={complete ? rows : []}
                selected={pour?.from ?? selected}
                onFlow={setPour}
                source={from}
                onSelect={choose}
                onPour={stage}
                paused={paused}
                mode={mode}
                burst={burst}
                preview={projection}
                practiceAvailable={!practice && !!feed.error && !storageError}
                onPractice={switchFeed}
              />
              <div className="asset-legend" aria-label="Select a holding">
                {(projection ?? rows).map((r) => (
                  <button
                    key={r.symbol}
                    aria-pressed={(pour?.from ?? selected) === r.symbol}
                    onClick={() => choose(r.symbol)}
                  >
                    <i style={{ background: r.color }} />
                    {r.symbol === CASH ? 'Cash' : r.symbol}
                    <small>{complete ? r.weight.toFixed(1) + '%' : '—'}</small>
                  </button>
                ))}
              </div>
            </section>
            <TransferTicket
              portfolio={portfolio}
              quotes={feed.quotes}
              rows={rows}
              {...draft}
              busy={!!pour}
              weight={pour ? null : weight}
              setWeight={(v) => {
                spaceRoute.current = null;
                setWeight(v);
              }}
              setRoute={(source, target) => {
                setSelected(source);
                setFrom(source);
                setTo(target);
                setAmount(amount === 'ALL' || Number(amount) > 0 ? amount : '');
              }}
              setAmount={setAmount}
              onReview={openReview}
              onUndo={undoLast}
              previewing={!!projection}
              onStress={() => navigate('scenarios')}
              onPreview={() => setPreview(true)}
              onDismiss={() => setPreview(false)}
            />
          </div>
        )}
        {!expanded && (view === 'sandbox' || view === 'holdings') && (
          <Positions
            key={view}
            rows={rows}
            quotes={feed.quotes}
            compact={view === 'sandbox'}
            onAll={() => navigate('holdings')}
            onMove={(row) => {
              navigate('sandbox');
              setPreview(false);
              const source = row.value
                ? row
                : Number(portfolio?.cash)
                  ? rows.find((r) => r.symbol === CASH)
                  : largest;
              const symbol = source?.symbol ?? CASH;
              setTo(
                !row.value ? row.symbol : row.symbol === CASH ? (stocks[0]?.symbol ?? CASH) : CASH,
              );
              setFrom(symbol);
              setSelected(symbol);
              setAmount(fractionAmount(source?.value ?? 0, 10));
              focusTicket();
            }}
            onRemove={(symbol) =>
              attempt(() => {
                const next = removePosition(portfolio!, symbol);
                setPortfolio(next);
                if (symbol === from || symbol === to) {
                  setSelected('');
                  setFrom(CASH);
                  setTo(next.positions[0]?.symbol ?? CASH);
                  setAmount('500.00');
                  setPreview(false);
                }
                setToast(symbol + ' removed.');
              })
            }
            onAdd={() => setModal('add')}
            selected={inspect}
            inspect={setInspect}
          />
        )}
        {view === 'scenarios' && (
          <Scenarios
            current={rows}
            shocks={shocks}
            setShocks={setShocks}
            draft={
              projection
                ? {
                    rows: projection,
                    from: draft.from,
                    to: draft.to,
                    amount:
                      draft.amount === 'ALL'
                        ? rows.find((r) => r.symbol === draft.from)!.value
                        : Number(draft.amount),
                  }
                : null
            }
            onBack={() => {
              navigate('sandbox');
              focusTicket();
            }}
          />
        )}

        {view === 'activity' && (
          <Activity portfolio={portfolio} onUndo={undoLast} onSandbox={() => navigate('sandbox')} />
        )}

        {view === 'holdings' && (
          <section className="exposure">
            <h2>Sector exposure</h2>
            <div className="sector-bar">
              {sectors.map(([sector, weight], i) => (
                <div
                  key={sector}
                  style={{
                    background: sectorColors[i],
                    width: weight + '%',
                  }}
                />
              ))}
            </div>
            <div className="sectors">
              {sectors.map(([sector, weight], i) => (
                <div key={sector}>
                  <i
                    style={{
                      background: sectorColors[i],
                    }}
                  />
                  {sector} <strong>{complete ? weight.toFixed(1) + '%' : '—'}</strong>
                </div>
              ))}
            </div>
          </section>
        )}
        <footer inert={expanded} className="app-footer">
          <span>
            <ShieldCheck size={14} />
            Paper portfolio · {practice ? 'Practice prices' : 'Virtual USD'}
          </span>
          <button className="text-button" onClick={() => setModal('feed')}>
            <Radio size={14} />
            {practice ? 'Practice data' : 'Finnhub · ' + feedLabel}
          </button>
        </footer>
      </main>
      {modal === 'performance' && (
        <Modal title="Portfolio performance" onClose={() => setModal(null)}>
          <dl className="detail-list">
            <div>
              <dt>Portfolio value</dt>
              <dd>{money(total)}</dd>
            </div>
            <div>
              <dt>Initial funding</dt>
              <dd>$25,000.00</dd>
            </div>
            <div>
              <dt>Since start</dt>
              <dd>
                {money(total - 25000)} ({percent((total / 25000 - 1) * 100)})
              </dd>
            </div>
            <div>
              <dt>At previous close</dt>
              <dd>{money(previous)}</dd>
            </div>
            <div>
              <dt>Change vs. close</dt>
              <dd>
                {money(delta)} ({percent(previous ? (delta / previous) * 100 : 0)})
              </dd>
            </div>
            <div>
              <dt>Largest stock position</dt>
              <dd>
                {largest?.value ? largest.symbol + ' · ' + largest.weight.toFixed(1) + '%' : '—'}
              </dd>
            </div>
          </dl>
          <p className="modal-note">
            The close comparison values your current share quantities at each stock’s previous
            close. It excludes changes to your holdings during the day.
          </p>
        </Modal>
      )}
      {modal === 'feed' && (
        <Modal title="Market data" onClose={() => setModal(null)}>
          {practice ? (
            <p className="confirm-copy">
              {demo
                ? 'This demo uses fixed sample prices. Your virtual portfolio is saved in this browser. Market quotes are available in the local app.'
                : 'Practice uses fixed sample prices and a separate paper portfolio. Your Finnhub workspace stays on this device.'}
            </p>
          ) : (
            <>
              <dl className="detail-list">
                <div>
                  <dt>Finnhub</dt>
                  <dd>{feedLabel}</dd>
                </div>
                <div>
                  <dt>US market</dt>
                  <dd>
                    {feed.market === 'unknown'
                      ? 'Unconfirmed'
                      : feed.market === 'open'
                        ? 'Open'
                        : 'Closed'}
                  </dd>
                </div>
                <div>
                  <dt>Oldest quote check</dt>
                  <dd>{checkedAgo === null ? 'Unavailable' : checkedAgo + 's ago'}</dd>
                </div>
                <div>
                  <dt>Latest trade</dt>
                  <dd>{quoteTimes.length ? dateLabel(Math.max(...quoteTimes)) : 'Unavailable'}</dd>
                </div>
              </dl>
              <p className="modal-note">
                {feed.error ||
                  'Finnhub supplies trades and recent quotes. Prices may be delayed depending on market hours and provider access.'}
              </p>
            </>
          )}
          <div className="modal-actions">
            {!practice && (
              <button
                className="button secondary"
                onClick={() => {
                  refresh();
                  setModal(null);
                }}
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            )}
            {demo ? (
              <a
                className="button primary"
                href="https://github.com/PhillipVedder/melt-portfolio#quick-start"
                target="_blank"
                rel="noreferrer"
              >
                Local setup <ArrowUpRight size={16} />
              </a>
            ) : (
              <button className="button primary" onClick={switchFeed}>
                {practice ? 'Return to Finnhub' : 'Open practice portfolio'}
              </button>
            )}
          </div>
        </Modal>
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        tabIndex={-1}
        aria-label="Import portfolio backup"
        onChange={(e) => void readImport(e.target.files?.[0])}
      />
      {modal === 'add' && portfolio && (
        <AddStock
          portfolio={portfolio}
          onClose={() => setModal(null)}
          onAdd={(s) =>
            attempt(() => {
              setPortfolio(addPosition(portfolio, s));
              const source = Number(portfolio.cash) ? CASH : (largest?.symbol ?? CASH);
              setTo(s.symbol);
              setFrom(source);
              setAmount(fractionAmount(rows.find((r) => r.symbol === source)?.value ?? 0, 10));
              setView('sandbox');
              setModal(null);
              setSelected(source);
              setPreview(false);
              setExpanded(false);
              setToast(s.symbol + ' added to your holdings.');
              focusTicket();
            })
          }
        />
      )}
      {review && portfolio && (
        <TransferReview
          {...review}
          portfolio={portfolio}
          onClose={() => setReview(null)}
          onConfirm={confirmTransfer}
          error={reviewError}
        />
      )}
      {modal === 'settings' && (
        <Modal title="Workspace settings" onClose={() => setModal(null)}>
          <dl className="detail-list">
            <div>
              <dt>Market data</dt>
              <dd>{practice ? 'Practice prices' : 'Finnhub'}</dd>
            </div>
            <div>
              <dt>API key</dt>
              <dd>
                {practice ? 'Unused' : feed.configured ? 'Configured on server' : 'Not configured'}
              </dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>USD</dd>
            </div>
            <div>
              <dt>Portfolio storage</dt>
              <dd>This browser only</dd>
            </div>
            <div>
              <dt>Virtual starting capital</dt>
              <dd>$25,000.00</dd>
            </div>
            <div>
              <dt>Last trade (oldest)</dt>
              <dd>
                {!practice && quoteTimes.length
                  ? dateLabel(Math.min(...quoteTimes))
                  : 'Unavailable'}
              </dd>
            </div>
          </dl>
          <div className="settings-actions">
            {recovery !== null && (
              <button
                className="button secondary"
                onClick={() =>
                  download(
                    'melt-recovery.json',
                    recovery || JSON.stringify({ error: storageError }),
                  )
                }
              >
                <ArrowDownToLine size={16} /> Export recovery data
              </button>
            )}
            <button
              className="button secondary"
              disabled={!portfolio}
              onClick={() => {
                download(
                  practice ? 'melt-practice-backup.json' : 'melt-backup.json',
                  JSON.stringify(portfolio, null, 2),
                );
                setToast('Portfolio backup exported.');
              }}
            >
              <ArrowDownToLine size={16} /> Export backup
            </button>
            <button
              className="button secondary"
              onClick={() => {
                setModal(null);
                fileRef.current?.click();
              }}
            >
              <Upload size={16} /> Import backup
            </button>
            {!demo && (
              <button className="button secondary" onClick={switchFeed}>
                <Radio size={16} />
                {practice ? 'Use Finnhub' : 'Practice mode'}
              </button>
            )}
            <button className="button danger" onClick={() => setModal('reset')}>
              <RotateCcw size={16} /> Reset sandbox
            </button>
          </div>
          <p className="modal-note">
            No real money, investment advice, brokerage access, or execution guarantees.
            {demo
              ? ' This demo uses fixed practice prices.'
              : ' Quote availability depends on your Finnhub plan.'}
          </p>
        </Modal>
      )}
      {modal === 'reset' && (
        <Modal title="Reset this sandbox?" onClose={() => setModal(null)}>
          <p className="confirm-copy">
            Your positions and transfer history will be replaced by a new $25,000 starter portfolio
            at current quotes. This cannot be undone.
          </p>
          {!canReset && <p role="status">Waiting for fresh prices for all five starter stocks.</p>}
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setModal(null)}>
              Cancel
            </button>
            <button
              disabled={!canReset}
              className="button danger"
              onClick={() =>
                attempt(() => {
                  setPortfolio(seedPortfolio(feed.quotes));
                  clearRecovery();
                  setShocks({});
                  setFrom(CASH);
                  setTo('AAPL');
                  setAmount('500.00');
                  setSelected('');
                  setPreview(false);
                  setModal(null);
                  setToast('Sandbox reset to $25,000.');
                })
              }
            >
              Reset sandbox
            </button>
          </div>
        </Modal>
      )}
      {modal === 'import' && pendingImport && (
        <Modal title="Replace this portfolio?" onClose={() => setModal(null)}>
          <p className="confirm-copy">
            Import {pendingImport.positions.length} positions and{' '}
            {money(Number(pendingImport.cash))} cash? Existing positions and history will be
            replaced. Imported journal entries are read-only.
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setModal(null)}>
              Cancel
            </button>
            <button
              className="button primary"
              onClick={() => {
                setPortfolio(pendingImport);
                clearRecovery();
                setFrom(CASH);
                setTo(pendingImport.positions[0]?.symbol ?? CASH);
                setSelected('');
                setPreview(false);
                setAmount('500.00');
                setShocks({});
                setModal(null);
                setPendingImport(null);
                setToast('Portfolio imported. Waiting for fresh quotes.');
              }}
            >
              Replace portfolio
            </button>
          </div>
        </Modal>
      )}
      <div className={`toast ${toast ? 'visible' : ''}`} role="status">
        {toast && (
          <>
            <Check size={16} />
            <span>{toast}</span>
            <button aria-label="Dismiss notification" onClick={() => setToast('')}>
              <X size={15} />
            </button>
          </>
        )}
      </div>
    </>
  );
}
