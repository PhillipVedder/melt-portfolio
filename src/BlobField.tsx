import { useEffect, useRef, useState } from 'react';
import { fractionAmount, type Draft } from './marketView';
import { money, type Holding } from './domain';
import { pack, paint, type Body, type Display } from './liquid';

type Props = {
  rows: Holding[];
  selected: string;
  source: string;
  onSelect: (symbol: string) => void;
  onFlow: (draft: Draft | null) => void;
  onPour: (from: string, to: string, pct: number, repeat: boolean) => void;
  paused: boolean;
  mode: Display;
  burst: { from: string; to: string; id: string } | null;
  preview?: Holding[] | null;
  practiceAvailable?: boolean;
  onPractice?: () => void;
};
type Drag = {
  id: number;
  from: string;
  x: number;
  y: number;
  startX: number;
  startY: number;
  moved: boolean;
  target: string | null;
  since: number;
  percent: number;
  origin: Body;
  lastValue: number;
};
export function BlobField(props: Props) {
  const latest = useRef(props);
  latest.current = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const nodes = useRef<Body[]>([]);
  const hover = useRef<string | null>(null);
  const drag = useRef<Drag | null>(null);
  const [hint, setHint] = useState('');
  const [target, setTarget] = useState<string | null>(null);
  const previousBurst = useRef(props.burst?.id);
  function aim(symbol: string | null) {
    hover.current = symbol;
    setTarget(symbol);
  }
  function clear() {
    if (drag.current) latest.current.onFlow(null);
    drag.current = null;
    aim(null);
    setHint('');
  }
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let w = 0,
      h = 0,
      frame = 0,
      previous = 0,
      clock = 0,
      key = '',
      started = -Infinity;
    let goals: Body[] = [];
    let original: Body[] = [];
    let flight: { from: Body; to: Body; color: string } | undefined;
    const size = () => {
      const rect = el.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      key = '';
      nodes.current = [];
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(el);
    let lastPaint = '';
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      const { rows, mode, selected, paused, burst, preview } = latest.current;
      const frozen = paused || reduce.matches;
      const dt = Math.min(60, time - previous);
      if (dt < 1000 / 48) return;
      previous = time;
      if (!frozen) clock += dt / 1000;
      if (!w || !h) return;
      const d = drag.current;
      if (d?.target) {
        const pct = Math.min(100, 5 + Math.floor(Math.max(0, time - d.since - 400) / 80));
        const value = rows.find((r) => r.symbol === d.from)?.value ?? 0;
        if (pct !== d.percent || d.lastValue !== value) {
          d.percent = pct;
          d.lastValue = value;
          const amount = fractionAmount(value, pct);
          latest.current.onFlow({ from: d.from, to: d.target, amount });
          setHint(
            d.from +
              ' → ' +
              d.target +
              '  ·  ' +
              money(amount === 'ALL' ? value : Number(amount)) +
              '  ·  ' +
              pct +
              '%',
          );
        }
      }
      const data = preview ?? rows;
      const layout = data.map((r) => r.symbol + ':' + r.value).join('|');
      const token = [
        layout,
        mode,
        selected,
        hover.current,
        document.fonts.status,
        rows.map((r) => r.changePct),
        burst?.id,
        d?.x,
        d?.y,
        d?.percent,
      ].join('/');
      if (frozen && key && token === lastPaint) return;
      lastPaint = token;
      const old = nodes.current;
      if (layout !== key) {
        goals = pack(data, w, h);

        nodes.current = goals.map((b) => {
          const source = old.find((n) => n.symbol === b.symbol);
          return source ? { ...source } : { ...b, r: old.length && !frozen ? 0 : b.r };
        });
        key = layout;
      }
      if (burst && burst.id !== previousBurst.current) {
        previousBurst.current = burst.id;
        const from =
            old.find((b) => b.symbol === burst.from) ??
            original.find((b) => b.symbol === burst.from),
          to = goals.find((b) => b.symbol === burst.to);
        if (from && to) {
          flight = {
            from: { ...from },
            to,
            color: rows.find((r) => r.symbol === burst.from)?.color ?? '#73efbb',
          };
          started = time;
        }
      }
      if (!d && !preview) original = goals;
      ctx.clearRect(0, 0, w, h);
      const easing = frozen ? 1 : 1 - Math.exp(-dt / 155);
      nodes.current.forEach((b, i) => {
        const goal = goals[i];
        b.x += (goal.x - b.x) * easing;
        b.y += (goal.y - b.y) * easing;
        b.r += (goal.r - b.r) * easing;
      });
      const body = (s: string) => nodes.current.find((n) => n.symbol === s);
      function flow(from: Body, to: { x: number; y: number }, color: string, progress?: number) {
        const dx = to.x - from.x,
          dy = to.y - from.y;
        const position = (t: number) =>
          [from.x + dx * t, from.y + dy * t - 35 * Math.sin(t * Math.PI)] as const;
        if (progress === undefined) {
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.quadraticCurveTo(from.x + dx / 2, from.y + dy / 2 - 70, to.x, to.y);
          ctx.strokeStyle = color + '8c';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.fillStyle = color;
        for (let i = 0; i < 10; i++) {
          const p = progress === undefined ? (clock * 1.12 + i / 10) % 1 : progress - i * 0.052;
          if (p < 0 || p > 1) continue;
          const [x, y] = position(p);
          ctx.beginPath();
          ctx.arc(x, y, 4 + Math.sin(i * 7) * 2, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      const source = d && (body(d.from) ?? d.origin);
      if (d?.moved && source)
        flow(source, d, rows.find((r) => r.symbol === d.from)?.color ?? '#73efbb');
      if (!frozen && flight && time - started < 930)
        flow(flight.from, flight.to, flight.color, (time - started) / 600);
      for (const b of nodes.current) {
        const row = data.find((r) => r.symbol === b.symbol)!;
        paint(ctx, b, row, clock, mode, b.symbol === hover.current || b.symbol === selected);
      }
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  function position(e: React.PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left,
      y = e.clientY - box.top;
    return {
      x,
      y,
      symbol: nodes.current.find((b) => Math.hypot(x - b.x, y - b.y) < b.r * 1.035)?.symbol ?? null,
    };
  }
  function pour(from: string, to: string, pct: number, repeat = false) {
    props.onPour(from, to, pct, repeat);
  }
  const row = props.rows.find((r) => r.symbol === target);
  return (
    <div className="blob-stage">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Portfolio allocation field. Arrow keys choose a holding, Enter selects a source and Space stages a transfer."
        aria-keyshortcuts="ArrowLeft ArrowRight Enter Space Escape"
        style={{ cursor: drag.current ? 'grabbing' : target ? 'grab' : 'default' }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          const { x, y, symbol } = position(e);
          if (!symbol) return;
          if (!props.rows.some((r) => r.symbol === symbol && r.value > 0)) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            origin: { ...nodes.current.find((n) => n.symbol === symbol)! },
            lastValue: 0,
            id: e.pointerId,
            from: symbol,
            x,
            y,
            startX: x,
            startY: y,
            moved: false,
            target: null,
            since: 0,
            percent: 0,
          };
          aim(null);
        }}
        onPointerMove={(e) => {
          if (!e.isPrimary) return;
          const { x, y, symbol } = position(e),
            d = drag.current;
          if (!d) {
            aim(symbol);
            return;
          }
          if (e.pointerId !== d.id) return;
          d.x = x;
          d.y = y;
          d.moved ||= Math.hypot(x - d.startX, y - d.startY) > 7;
          const next = d.moved && symbol !== d.from ? symbol : null;
          if (next !== d.target) {
            d.target = next;
            d.since = performance.now();
            d.percent = 0;
            props.onFlow(null);
            aim(next);
            setHint('');
          }
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const { x, y, symbol } = position(e);
          if (!d.moved) props.onSelect(d.from);
          else if (d.target && Math.hypot(x - d.x, y - d.y) < 4)
            pour(d.from, d.target, d.percent || 5);
          else if (symbol && symbol !== d.from) pour(d.from, symbol, 5);
          clear();
        }}
        onPointerLeave={() => {
          if (!drag.current) aim(null);
        }}
        onPointerCancel={clear}
        onLostPointerCapture={() => {
          if (drag.current) clear();
        }}
        onBlur={clear}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            if (drag.current) e.stopPropagation();
            clear();
            return;
          }
          if (drag.current) return;
          if (e.key.startsWith('Arrow')) {
            e.preventDefault();
            const list = nodes.current;
            const index = list.findIndex((n) => n.symbol === (hover.current || props.selected));
            const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
            const start = index < 0 && delta < 0 ? 0 : index;
            aim(list[(start + delta + list.length) % list.length]?.symbol ?? null);
          }
          if (e.key === 'Enter' && hover.current) {
            e.preventDefault();
            props.onSelect(hover.current);
          }
          if (e.code === 'Space') {
            e.preventDefault();
            if (!e.repeat && hover.current && hover.current !== props.source)
              pour(props.source, hover.current, 5, true);
          }
        }}
      />
      {!props.rows.length && (
        <div className="field-empty">
          <strong>Waiting for market data</strong>
          {props.practiceAvailable && (
            <button className="button primary" onClick={props.onPractice}>
              Open practice portfolio
            </button>
          )}
        </div>
      )}
      <div className="hover-caption" role="status">
        {hint ||
          (row && !drag.current ? (
            <>
              {row.name} ·{' '}
              {row.symbol === 'CASH' ? money(row.value) : row.price ? money(row.price) : 'Unpriced'}{' '}
              {row.changePct !== null && (
                <span className={row.changePct >= 0 ? 'positive' : 'negative'}>
                  {row.changePct >= 0 ? '+' : ''}
                  {row.changePct.toFixed(2)}%
                </span>
              )}
            </>
          ) : null)}
      </div>
    </div>
  );
}
