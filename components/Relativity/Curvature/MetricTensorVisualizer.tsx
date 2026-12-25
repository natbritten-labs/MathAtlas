'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { christoffel, gaussian, geodesic, inner, makeMetric, metricAt, smooth, type GeodesicRun, type Matrix, type Metric } from '@/lib/relativity/geometry';
import { SURFACES, type SurfacePreset } from '@/lib/relativity/presets';
import { arrow, Callout, clamp, disc, drawAxes, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, makePlot, polyline, SMALL, Stage, ticks } from '../shared/kit';

/** Two-dimensional spacetimes, with time upwards. */
const TIMES: readonly SurfacePreset[] = [
  { id: 'fall', name: 'Black hole', coords: ['x', 'y'], g: ['1/(1 - 1/x)', '0', '-(1 - 1/x)'], window: [1.1, 7.1, 0, 5], note: 'Height x above a black hole and time y. The cones narrow towards x = 1, where clocks stop.' },
  { id: 'grow', name: 'Growing space', coords: ['x', 'y'], g: ['y^(4/3)', '0', '-1'], window: [-3, 3, 0.15, 4.15], note: 'A universe full of matter: distances across the map grow with time y.' },
];
const PRESETS = [...SURFACES, ...TIMES];
const NAMES = [['g', 'xx', 'dx²'], ['g', 'xy', '2 dx dy'], ['g', 'yy', 'dy²']] as const;

interface Frame {
  /** 1 for a surface, −1 for a spacetime, 0 where the metric fails. */
  sign: number;
  /** Two directions at right angles by g, each of length 1; for a spacetime the second is time. */
  e: [number[], number[]];
}
/** Unit directions at right angles, from the eigenvectors of g. */
function frame(g: Matrix | null): Frame {
  const none: Frame = { sign: 0, e: [[0, 0], [0, 0]] };
  if (!g || !g.flat().every(Number.isFinite)) return none;
  const [a, b, c] = [g[0][0], g[0][1], g[1][1]];
  const angle = 0.5 * Math.atan2(2 * b, a - c);
  const dirs = [angle, angle + Math.PI / 2].map((q) => [Math.cos(q), Math.sin(q)]);
  const sizes = dirs.map((d) => inner(g, d, d));
  if (sizes.some((v) => Math.abs(v) < 1e-9)) return none;
  const e = dirs.map((d, i) => d.map((v) => v / Math.sqrt(Math.abs(sizes[i]))));
  if (sizes[0] > 0 && sizes[1] > 0) return { sign: 1, e: [e[0], e[1]] };
  if (sizes[0] < 0 && sizes[1] < 0) return none;
  let time = e[sizes[0] < 0 ? 0 : 1];
  if (time[1] < 0) time = time.map((v) => -v);
  return { sign: -1, e: [e[sizes[0] < 0 ? 1 : 0], time] };
}
const COLS = 36;
const ROWS = 24;

/** Write any metric in two coordinates; see its rulers or light cones, its curvature and its straightest lines. */
export function MetricTensorVisualizer() {
  const [text, setText] = useState<readonly string[]>(SURFACES[3].g);
  const [win, setWin] = useState(SURFACES[3].window);
  const [at, setAt] = useState<[number, number]>([-1.7, -0.45]);
  const [reach, setReach] = useState(4.5);
  const preset = PRESETS.find((p) => p.g.every((v, i) => v === text[i]));

  const { metric, errors } = useMemo(() => {
    const errs = ['', '', ''];
    text.forEach((t, i) => {
      try {
        makeMetric(['x', 'y'], { 'x,x': t });
      } catch (e) {
        errs[i] = e instanceof Error ? e.message : 'This cannot be read.';
      }
    });
    if (errs.some(Boolean)) return { metric: null, errors: errs };
    return { metric: makeMetric(['x', 'y'], { 'x,x': text[0], 'x,y': text[1], 'y,y': text[2] }), errors: errs };
  }, [text]);

  const field = useMemo(() => (metric ? sample(metric, win) : null), [metric, win]);
  const here = useMemo(() => (metric ? frame(metricAt(metric, at)) : null), [metric, at]);
  const fan = useMemo<GeodesicRun[]>(() => {
    if (!metric || !here || here.sign === 0) return [];
    const starts = here.sign > 0
      ? Array.from({ length: 24 }, (_, k) => [Math.cos((2 * Math.PI * k) / 24), Math.sin((2 * Math.PI * k) / 24)])
      : Array.from({ length: 13 }, (_, k) => [Math.sinh((k - 6) * 0.28), Math.cosh((k - 6) * 0.28)]);
    const pad = 0.04 * (win[1] - win[0]);
    return starts.map(([a, b]) =>
      geodesic(metric, at, here.e[0].map((v, i) => a * v + b * here.e[1][i]), reach, { tolerance: 1e-5, maxSteps: 900, hMax: reach / 11, inside: (x) => x[0] > win[0] - pad && x[0] < win[1] + pad && x[1] > win[2] - pad && x[1] < win[3] + pad }),
    );
  }, [metric, here, at, reach, win]);

  const K = metric ? gaussian(metric, at) : NaN;
  const G = metric ? christoffel(metric, at) : null;
  const stopped = fan.filter((r) => r.end === 'singular' || r.end === 'steps').length;
  const mixed = field ? field.cells.some((c) => c.sign === 0) : false;
  const spacetime = here?.sign === -1;
  const largest = G ? [0, 1].flatMap((a) => [[0, 0], [0, 1], [1, 1]].map(([b, c]) => ({ name: ['x', 'y'][a], low: ['x', 'y'][b] + ['x', 'y'][c], v: G[a][b][c] }))).sort((p, q) => Math.abs(q.v) - Math.abs(p.v))[0] : null;
  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setText(p.g);
    setWin(p.window);
    const time = TIMES.includes(p);
    setAt([p.window[0] + (time ? 0.5 : 0.24) * (p.window[1] - p.window[0]), p.window[2] + (time ? 0.1 : 0.4) * (p.window[3] - p.window[2])]);
  };
  const move = (x: number, y: number) => setAt([clamp(x, win[0] + 0.02, win[1] - 0.02), clamp(y, win[2] + 0.02, win[3] - 0.02)]);
  const geo = (w: number, h: number) => makePlot(w, h, [win[0], win[1]], [win[2], win[3]], { left: 38, right: 10, top: 26, bottom: 38 });

  return (
    <DemoFrame>
      <Stage
        label="Map of the metric: curvature as colour, rulers as ellipses or light cones, straightest lines from the marked point"
        height={(w) => clamp(w * 0.68, 300, 540)}
        draw={(ctx, w, h) => {
          const p = geo(w, h);
          const cw = p.width / COLS;
          const ch = p.height / ROWS;
          field?.cells.forEach((c, k) => {
            const i = k % COLS;
            const j = Math.floor(k / COLS);
            const s = Math.tanh(1.2 * Math.abs(c.K));
            ctx.fillStyle = c.sign === 0 || !Number.isFinite(c.K) ? 'rgba(127, 29, 29, 0.55)' : c.K > 0 ? `rgba(251, 146, 60, ${0.55 * s})` : `rgba(56, 132, 248, ${0.6 * s})`;
            ctx.fillRect(p.left + i * cw, p.top + p.height - (j + 1) * ch, cw + 0.6, ch + 0.6);
          });
          drawAxes(ctx, p, ticks(win[0], win[1], 6), ticks(win[2], win[3], 5), { xLabel: 'x' });
          label(ctx, 'y', p.left, 13, INK.dim, 'left', SMALL);
          ctx.save();
          ctx.beginPath();
          ctx.rect(p.left, p.top, p.width, p.height);
          ctx.clip();
          const sx = p.width / (win[1] - win[0]);
          const sy = p.height / (win[3] - win[2]);
          field?.glyphs.forEach(({ x, y, f }) => {
            const [X, Y] = [p.x(x), p.y(y)];
            const go = (a: number, b: number): [number, number] => [X + sx * (a * f.e[0][0] + b * f.e[1][0]), Y - sy * (a * f.e[0][1] + b * f.e[1][1])];
            if (f.sign > 0) {
              const pts = Array.from({ length: 33 }, (_, k) => go(0.22 * Math.cos((k * Math.PI) / 16), 0.22 * Math.sin((k * Math.PI) / 16)));
              polyline(ctx, pts, 'rgba(45, 212, 191, 0.85)', 1.6);
            } else if (f.sign < 0) {
              ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
              for (const s of [-1, 1]) {
                // Cones all drawn the same height on the page: only their opening matters.
                const a = go(-1, s);
                const b = go(1, s);
                const k = 13 / Math.max(6, Math.abs((a[1] + b[1]) / 2 - Y), Math.hypot(a[0] - X, a[1] - Y) / 1.6);
                const q = (v: [number, number]): [number, number] => [X + k * (v[0] - X), Y + k * (v[1] - Y)];
                ctx.beginPath();
                ctx.moveTo(X, Y);
                ctx.lineTo(...q(a));
                ctx.lineTo(...q(b));
                ctx.fill();
                polyline(ctx, [q(a), [X, Y], q(b)], INK.light, 1.3);
              }
            }
          });
          for (const r of fan) polyline(ctx, smooth(r).map((q) => [p.x(q[0]), p.y(q[1])]), INK.mover, 1.5);
          // The ends of the straightest lines: all points at the same distance from the start.
          if (here?.sign === 1) for (const r of fan) if (r.end === 'done') disc(ctx, p.x(r.points[r.points.length - 1].x[0]), p.y(r.points[r.points.length - 1].x[1]), 2.4, INK.event);
          if (here?.sign === 1) here.e.forEach((e) => arrow(ctx, p.x(at[0]), p.y(at[1]), p.x(at[0] + 0.5 * e[0]), p.y(at[1] + 0.5 * e[1]), INK.event, 1.8));
          ctx.restore();
        }}
        overlay={(w, h) => {
          const p = geo(w, h);
          return <Grip x={p.x(at[0])} y={p.y(at[1])} colour={INK.event} name="Starting point" value={`x ${fmt(at[0], 2)}, y ${fmt(at[1], 2)}`} onMove={(x, y) => move(p.xInv(x), win[2] + ((p.top + p.height - y) / p.height) * (win[3] - win[2]))} onNudge={(d, e) => move(at[0] + 0.05 * d, at[1] + 0.05 * e)} />;
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>straightest lines from your point</Key>
          <Key colour={spacetime ? INK.light : INK.exact}>{spacetime ? 'light cones' : 'circles of the same real size'}</Key>
          <Key colour="#fb923c" dot>positive curvature</Key>
          <Key colour="#3884f8" dot>negative</Key>
        </Legend>
        <OptionGroup aria-label="Start from" value={preset?.id ?? ''} onValueChange={choose} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div>
          <p className="mb-2 text-sm text-muted-foreground">
            ds² = g<sub>xx</sub> dx² + 2 g<sub>xy</sub> dx dy + g<sub>yy</sub> dy². Edit the three functions:
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {NAMES.map(([g, sub, part], i) => (
              <label key={sub} className="block text-sm">
                <span className="text-foreground">
                  {g}
                  <sub>{sub}</sub> <span className="text-muted-foreground">for {part}</span>
                </span>
                <input
                  type="text"
                  value={text[i]}
                  maxLength={200}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  aria-invalid={!!errors[i]}
                  onChange={(e) => setText(text.map((t, j) => (j === i ? e.target.value : t)))}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-module sm:text-sm"
                />
                {errors[i] && <span className="mt-1 block text-xs text-red-300">{errors[i]}</span>}
              </label>
            ))}
          </div>
        </div>
        <LabeledSlider label={spacetime ? 'How long each clock falls' : 'Length of the lines'} value={reach} min={0.5} max={9} step={0.1} displayValue={fmt(reach, 1)} onValueChange={setReach} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Number.isFinite(K) ? fmt(K, 3) : '—'} label="curvature at your point" />
          <DemoStat value={largest && Number.isFinite(largest.v) ? fmt(largest.v, 3) : '—'} label={largest ? <>largest symbol there, Γ<sup>{largest.name}</sup><sub>{largest.low}</sub></> : 'Christoffel symbol'} />
        </div>
        <Callout>
          {errors.some(Boolean) ? (
            <>One of the formulas cannot be read yet. You can use x, y, + − * / ^, brackets, and functions such as sin, cos, exp, sqrt and log.</>
          ) : !here || here.sign === 0 ? (
            <>At your point this is not a metric: some direction there has length zero in both senses. Move the point, or change a formula. Red marks where the metric fails.</>
          ) : spacetime ? (
            <>{preset ? preset.note : 'One of the two directions counts as negative, so this is a spacetime, with light cones in place of circles.'} The lines are free falls, started at different speeds.{stopped ? ` ${stopped} of them ${stopped === 1 ? 'runs' : 'run'} into a place where the metric breaks down.` : ''}</>
          ) : (
            <>
              {preset ? preset.note : 'Your own geometry.'} {K > 0.02 ? 'Lines leaving your point are drawn together by the curvature there.' : K < -0.02 ? 'Lines leaving your point spread faster than they would in a plane.' : 'Near your point it is almost flat.'} The white dots are all {fmt(reach, 1)} away from it.
              {stopped ? ` ${stopped} of the 24 lines ${stopped === 1 ? 'meets' : 'meet'} a place where the metric breaks down.` : mixed ? ' Red marks where the metric fails.' : ''}
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="across" value={at[0]} min={win[0]} max={win[1]} onRestore={(x) => setAt(([, y]) => [x, y])} />
      <Keep name="up" value={at[1]} min={win[2]} max={win[3]} onRestore={(y) => setAt(([x]) => [x, y])} />
    </DemoFrame>
  );
}

/** Curvature on a grid, and unit directions on a coarser one. */
function sample(m: Metric, [x0, x1, y0, y1]: readonly [number, number, number, number]) {
  const cells = Array.from({ length: COLS * ROWS }, (_, k) => {
    const at = [x0 + (((k % COLS) + 0.5) / COLS) * (x1 - x0), y0 + ((Math.floor(k / COLS) + 0.5) / ROWS) * (y1 - y0)];
    return { sign: frame(metricAt(m, at)).sign, K: gaussian(m, at) };
  });
  const glyphs = Array.from({ length: 9 * 6 }, (_, k) => {
    const x = x0 + (((k % 9) + 0.5) / 9) * (x1 - x0);
    const y = y0 + ((Math.floor(k / 9) + 0.5) / 6) * (y1 - y0);
    return { x, y, f: frame(metricAt(m, [x, y])) };
  });
  return { cells, glyphs };
}
