import { forceCollide, forceSimulation, type SimulationNodeDatum } from 'd3-force';
import { percent, type Holding } from './domain';
import { marks, initials } from './marks';

export type Body = SimulationNodeDatum & {
  x: number;
  y: number;
  r: number;
  symbol: string;
  seed: number;
};
export type Display = 'Value' | 'Weight' | 'Day change';
const wide = [
  [0.435, 0.433],
  [0.173, 0.29],
  [0.737, 0.26],
  [0.882, 0.689],
  [0.236, 0.768],
  [0.587, 0.78],
];
const tall = [
  [0.34, 0.46],
  [0.28, 0.159],
  [0.755, 0.228],
  [0.73, 0.557],
  [0.24, 0.822],
  [0.685, 0.843],
];
// The same area scale applies to every holding. If the packing is too tight,
// retry the entire set at a smaller scale instead of clipping individual assets.
export function pack(rows: Holding[], w: number, h: number): Body[] {
  const active = rows.filter((r) => r.value > 0);
  if (!active.length || w < 5 || h < 5) return [];
  const total = active.reduce((sum, r) => sum + r.value, 0);
  const crowded = active.length > 6;
  const anchors = w / h >= 1.18 ? wide : tall;
  const padding = Math.min(w, h) < 380 ? 3.5 : 6;
  const maxShare = Math.max(...active.map((r) => r.value / total));
  let area = Math.min(
    w * h * (crowded ? 0.47 : 0.51),
    (Math.PI * (Math.min(w, h) * 0.405) ** 2) / maxShare,
  );
  let nodes: Body[] = [];
  for (let i = 0; i < 18; i++) {
    nodes = active.map((row, k) => {
      const angle = k * 2.39996;
      const d = Math.sqrt((k + 0.2) / active.length) * 0.43;
      const [x, y] = crowded
        ? [0.5 + d * Math.cos(angle), 0.5 + d * Math.sin(angle)]
        : active.length === 1
          ? [0.5, 0.5]
          : anchors[rows.length <= 6 ? rows.indexOf(row) : k];
      const r = Math.sqrt(((row.value / total) * area) / Math.PI);
      return { symbol: row.symbol, x: w * x, y: h * y, r, seed: k * 1.77 + 0.7 };
    });
    const margin = (b: Body) => b.r * 1.092 + padding;
    const solve = forceSimulation(nodes)
      .stop()
      .velocityDecay(0.48)
      .force('collision', forceCollide<Body>(margin).iterations(3));
    for (let t = 0; t < 60; t++) {
      solve.tick();
      for (const n of nodes) {
        const m = margin(n);
        n.x = Math.max(m, Math.min(w - m, n.x));
        n.y = Math.max(m, Math.min(h - m, n.y));
      }
    }
    if (
      nodes.every((a, k) =>
        nodes
          .slice(k + 1)
          .every((b) => Math.hypot(a.x - b.x, a.y - b.y) >= margin(a) + margin(b) - 1),
      )
    )
      break;
    area *= 0.93;
  }
  return nodes;
}
type Ctx = CanvasRenderingContext2D;
const paths = new Map<string, Path2D>();
const font = '"Inter Variable", sans-serif';
const tau = Math.PI * 2;
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
function caption(ctx: Ctx, b: Body, row: Holding, mode: Display) {
  const { x, y, r, symbol } = b;
  if (r < 20) return;
  const ink = '#11131a';
  const scale = Math.min(1.21, r / 96);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const logo = r >= 40;
  const size = r < 41 ? 10 : Math.max(13, Math.round(20 * scale));
  const main =
    mode === 'Value'
      ? currency.format(row.value)
      : mode === 'Weight'
        ? row.weight.toFixed(1) + '%'
        : row.changePct === null
          ? 'USD'
          : percent(row.changePct);
  const small = mode === 'Value' ? row.weight.toFixed(1) + '%' : currency.format(row.value);
  if (logo) {
    const s = Math.max(17, 29 * scale);
    const cy = y - Math.max(14, (r > 74 ? 32 : 25) * scale);
    ctx.save();
    if (marks[symbol]) {
      ctx.translate(x - s / 2, cy - s / 2);
      ctx.scale(s / 24, s / 24);
      if (!paths.has(symbol)) paths.set(symbol, new Path2D(marks[symbol]));
      ctx.fill(paths.get(symbol)!);
    } else {
      ctx.font = '720 ' + s + 'px ' + font;
      ctx.fillText(initials[symbol] ?? symbol[0], x, cy + 1, r * 0.63);
    }
    ctx.restore();
  }
  const base = y + (r > 74 ? 1 : logo ? 7 : r >= 33 ? -7 : 0) * scale;
  ctx.font = '740 ' + size + 'px ' + font;
  ctx.fillText(symbol, x, base, r * 1.52);
  if (r >= 33) {
    ctx.font = '590 ' + Math.max(10, Math.round(15.5 * scale)) + 'px ' + font;
    ctx.fillText(main, x, base + Math.max(13, 21 * scale), r * 1.46);
  }
  if (r > 74) {
    ctx.font = '530 ' + Math.max(11, Math.round(12.5 * scale)) + 'px ' + font;
    ctx.fillStyle = '#191b29cb';
    ctx.fillText(small, x, base + 40 * scale, r * 1.25);
  }
}

// Draw in unit coordinates. All highlights follow the same animated contour.
export function paint(
  ctx: Ctx,
  b: Body,
  row: Holding,
  time: number,
  mode: Display,
  accent: boolean,
) {
  const { x, y, r, seed } = b;
  if (r < 0.5) return;
  const point = (a: number, f = 1) => {
    const radius =
      (f *
        (1 +
          0.064 * Math.sin(3 * a + seed + 0.57 * time) +
          0.036 * Math.cos(4 * a - seed + 0.37 * time) +
          0.025 * Math.sin(2 * a + seed - time * 0.32))) /
      0.999;
    return [Math.cos(a) * radius, Math.sin(a) * radius] as const;
  };
  const path = new Path2D();
  for (let i = 0; i < 144; i++) {
    const p = point((i / 144) * tau);
    if (!i) path.moveTo(...p);
    else path.lineTo(...p);
  }
  path.closePath();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  const color = row.color;
  if (accent) {
    ctx.save();
    ctx.scale(1.062, 1.062);
    ctx.lineWidth = 1.6 / r;
    ctx.setLineDash([4 / r, 4 / r]);
    ctx.strokeStyle = color;
    ctx.stroke(path);
    ctx.restore();
  }
  const fill = ctx.createRadialGradient(-0.22, -0.38, 0, 0, 0, 1.08);
  fill.addColorStop(0, color);
  fill.addColorStop(0.66, color);
  fill.addColorStop(1, color + 'af');
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.clip(path);
  function glow(x: number, y: number, radius: number, shade: string, opacity: string) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, shade + opacity);
    g.addColorStop(1, shade + '00');
    ctx.fillStyle = g;
    ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
  }
  glow(-0.35, -0.47, 1.22, '#ffffff', '68');
  glow(0.55, 0.36, 0.94, '#340b59', '30');
  glow(0.14, 0.97, 0.73, color, 'ff');
  glow(-0.27, 0.94, 0.55, '#ffffff', '66');
  // Layered translucent meniscus, a bright lower caustic and curved reflections.
  const rim = ctx.createLinearGradient(-0.35, -1, 0.53, 0.98);
  rim.addColorStop(0, '#ffffffb0');
  rim.addColorStop(0.23, '#ffffff14');
  rim.addColorStop(0.58, '#2a114330');
  rim.addColorStop(0.85, '#10042f79');
  rim.addColorStop(1, '#ffffff83');
  for (const [width, opacity] of [
    [0.48, 0.15],
    [0.29, 0.23],
    [0.17, 0.38],
    [0.087, 0.76],
  ]) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity;
    ctx.stroke(path);
  }
  ctx.globalAlpha = 1;
  const band = (start: number, end: number, depth: number, thickness: number, shade: string) => {
    ctx.beginPath();
    for (let i = 0; i <= 42; i++) ctx.lineTo(...point(start + ((end - start) * i) / 42, depth));
    for (let i = 42; i >= 0; i--)
      ctx.lineTo(
        ...point(
          start + ((end - start) * i) / 42,
          depth - thickness * Math.sin((i / 42) * Math.PI) ** 0.65,
        ),
      );
    ctx.closePath();
    ctx.fillStyle = shade;
    ctx.fill();
  };
  band(3.43, 4.88, 0.92, 0.145, '#ffffff38');
  band(3.63, 4.27, 0.895, 0.073, '#ffffffbb');
  band(4.34, 4.54, 0.889, 0.035, '#ffffff88');
  band(0.36, 2.37, 0.941, 0.057, '#ffffff3b');
  band(0.84, 1.78, 0.936, 0.022, '#ffffff99');
  band(5.55, 6.58, 0.958, 0.04, '#ffffff50');
  band(2.2, 2.83, 0.927, 0.037, '#ffffff58');
  ctx.lineWidth = Math.max(0.025, 2 / r);
  ctx.strokeStyle = '#ffffff73';
  ctx.stroke(path);
  if (r > 50) {
    for (let i = 0; i < 13; i++) {
      const angle = i * 2.4 + seed + time * 0.026;
      const [u, v] = point(angle, 0.69 + 0.13 * Math.sin(i * 12.1 + seed + time * 0.44));
      const s = 0.009 + 0.018 * (1 + Math.cos(i * 1.8 + seed)) * 0.5;
      ctx.beginPath();
      ctx.arc(u, v, s, 0, tau);
      ctx.fillStyle = '#3720441a';
      ctx.fill();
      ctx.strokeStyle = '#ffffff40';
      ctx.lineWidth = 0.006;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(u - s * 0.26, v - s * 0.4, s * 0.39, 0, tau);
      ctx.fillStyle = '#ffffffa6';
      ctx.fill();
    }
  }
  ctx.restore();
  caption(ctx, b, row, mode);
}
