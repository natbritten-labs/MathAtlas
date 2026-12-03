'use client';

import React, { useMemo, useState } from 'react';
import { FIGURE_EIGHT_VOLUME, fillingHomology, neumannZagier, slopeLength, solveFilling, type Solution } from '@/lib/poincare/ideal';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { INK, MONO, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, fmtComplex } from './kit';

/**
 * Demo 2: Dehn filling the figure-eight knot complement. Every slope p/q with |p| ≤ 12 and q ≤ 6 is
 * solved by Newton's method on the filling equations; the grid colours each by its volume and marks the
 * ten slopes with no hyperbolic structure, and the chart plots volume against slope length, climbing
 * towards the complement's 2.0299 without reaching it.
 */

const P_MAX = 12;
const Q_MAX = 6;
const GRID_HEIGHT = 250;
const CHART_HEIGHT = 300;
const L_MAX = 25;

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const valid = (p: number, q: number) => q >= 0 && q <= Q_MAX && Math.abs(p) <= P_MAX && gcd(p, q) === 1 && (q > 0 || p === 1);

interface Filling {
  p: number;
  q: number;
  solution: Solution;
}

/** What the exceptional fillings are (only the standard facts). */
function exceptionalNote(p: number, q: number): string {
  if (q === 0) return 'the trivial filling: the knot is put back, and the result is S³ itself.';
  if (p === 0) return 'a torus bundle over the circle, with Sol geometry: one of Thurston’s eight geometries, but not hyperbolic.';
  if (Math.abs(p) <= 3) return 'Seifert fibred: a union of circles, with one of Thurston’s other geometries, not hyperbolic.';
  return 'not geometric in one piece: it contains an incompressible torus and splits along it into Seifert fibred pieces.';
}

const slopeText = (p: number, q: number) => (q === 0 ? '1/0' : `${p < 0 ? '−' : ''}${Math.abs(p)}/${q}`);

/** Teal ramp for volumes: dark at the Meyerhoff manifold’s 0.98, bright near 2.03. */
function volumeColour(v: number): string {
  const t = Math.max(0, Math.min(1, (v - 0.95) / (FIGURE_EIGHT_VOLUME - 0.95)));
  const stops = [
    [19, 78, 74],
    [45, 212, 191],
    [204, 251, 241],
  ];
  const s = t < 0.5 ? 0 : 1;
  const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const c = stops[s].map((x, i) => Math.round(x + (stops[s + 1][i] - x) * u));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function gridLayout(width: number, height: number) {
  const cols = 2 * P_MAX + 1;
  const rows = Q_MAX + 1;
  const cell = Math.max(8, Math.min((width - 38) / cols, (height - 36) / rows));
  // Centre the grid, leaving room for the p labels above and the q labels to the left.
  const left = Math.max(30, (width - cols * cell) / 2 + 11);
  const top = Math.max(26, (height - rows * cell) / 2 + 8);
  return { cols, rows, left, top, cell };
}

export function FillItIn() {
  const [sel, setSel] = useState<{ p: number; q: number }>({ p: 5, q: 1 });

  const fillings = useMemo(() => {
    const list: Filling[] = [];
    for (let q = 0; q <= Q_MAX; q++) for (let p = -P_MAX; p <= P_MAX; p++) if (valid(p, q)) list.push({ p, q, solution: solveFilling(p, q) });
    return list;
  }, []);
  const line = useMemo(() => {
    const pts: [number, number][] = [];
    for (let p = 5; slopeLength(p, 1) <= L_MAX; p++) {
      const v = solveFilling(p, 1).volume;
      if (v !== null) pts.push([slopeLength(p, 1), v]);
    }
    return pts;
  }, []);
  const estimate = useMemo(() => {
    const pts: [number, number][] = [];
    for (let p = 2; slopeLength(p, 1) <= L_MAX; p += 0.25) pts.push([slopeLength(p, 1), neumannZagier(p, 1) ?? NaN]);
    return pts;
  }, []);

  const current = fillings.find((f) => f.p === sel.p && f.q === sel.q) ?? fillings[0];
  const s = current.solution;
  const hyperbolic = s.status === 'geometric';
  const exceptionalCount = fillings.filter((f) => f.solution.status !== 'geometric').length;

  const gridRef = useCanvas(
    (ctx, width, height) => {
      const { cols, rows, left, top, cell } = gridLayout(width, height);
      const every = cell < 18 ? 4 : 2;
      ctx.font = MONO;
      for (let c = 0; c < cols; c++) {
        const p = c - P_MAX;
        if (p % every === 0) label(ctx, p < 0 ? `−${-p}` : String(p), left + (c + 0.5) * cell, top - 8, INK.muted, 'center');
      }
      label(ctx, 'p', left - 12, top - 8, INK.text, 'center');
      for (let q = 0; q < rows; q++) label(ctx, String(q), left - 12, top + (q + 0.5) * cell + 4, INK.muted, 'center');
      label(ctx, 'q', left - 26, top + (rows * cell) / 2 + 4, INK.text, 'center');
      for (const f of fillings) {
        const x = left + (f.p + P_MAX) * cell;
        const y = top + f.q * cell;
        if (f.solution.status === 'geometric') {
          ctx.fillStyle = volumeColour(f.solution.volume!);
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        } else {
          ctx.strokeStyle = INK.bad;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 3);
          ctx.lineTo(x + cell - 3, y + cell - 3);
          ctx.moveTo(x + cell - 3, y + 3);
          ctx.lineTo(x + 3, y + cell - 3);
          ctx.stroke();
        }
      }
      const sx = left + (sel.p + P_MAX) * cell;
      const sy = top + sel.q * cell;
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sx - 1, sy - 1, cell + 2, cell + 2);
    },
    [fillings, sel],
  );

  const onGridTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const { left, top, cell } = gridLayout(r.width, r.height);
    const p = Math.floor((x - left) / cell) - P_MAX;
    const q = Math.floor((y - top) / cell);
    if (valid(p, q)) setSel({ p, q });
  };

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, L_MAX], [0.85, 2.1], { left: 48, right: 12, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 5, 10, 15, 20, 25], [1, 1.25, 1.5, 1.75, 2], { xLabel: 'slope length (meridian = 1)', yLabel: 'volume', fmtY: (v) => v.toFixed(2) });
      // The complement's volume: the ceiling.
      drawCurve(ctx, plot, [[0, FIGURE_EIGHT_VOLUME], [L_MAX, FIGURE_EIGHT_VOLUME]], INK.hyperbolic, 1.5, [6, 4]);
      label(ctx, 'knot complement 2.0299', plot.left + 6, plot.y(FIGURE_EIGHT_VOLUME) - 6, INK.hyperbolic);
      drawCurve(ctx, plot, estimate, INK.flow, 1.5, [3, 3]);
      drawCurve(ctx, plot, line, SERIES[0], 2);
      for (const f of fillings) {
        const L = slopeLength(f.p, f.q);
        const colour = SERIES[(f.q + 7) % SERIES.length];
        if (f.solution.status === 'geometric') disc(ctx, plot.x(L), plot.y(f.solution.volume!), 3, colour);
        else {
          const x = plot.x(L);
          const y = plot.y(0.9);
          ctx.strokeStyle = INK.bad;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - 3.5, y - 3.5);
          ctx.lineTo(x + 3.5, y + 3.5);
          ctx.moveTo(x + 3.5, y - 3.5);
          ctx.lineTo(x - 3.5, y + 3.5);
          ctx.stroke();
        }
      }
      const L = slopeLength(current.p, current.q);
      const y = hyperbolic ? plot.y(s.volume!) : plot.y(0.9);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(plot.x(L), y, 7, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, slopeText(current.p, current.q), Math.min(plot.x(L) + 10, plot.left + plot.width - 30), y - 8, INK.accent);
    },
    [fillings, line, estimate, current, hyperbolic, s],
  );

  const move = (dp: number, dq: number) => {
    let { p, q } = sel;
    for (let k = 0; k < 2 * P_MAX + 2; k++) {
      p += dp;
      q += dq;
      if (Math.abs(p) > P_MAX || q < 0 || q > Q_MAX) return;
      if (valid(p, q)) {
        setSel({ p, q });
        return;
      }
      // Moving in q, slide sideways to the nearest p in lowest terms.
      if (dq !== 0) {
        for (const d of [1, -1, 2, -2, 3, -3]) {
          if (valid(p + d, q)) {
            setSel({ p: p + d, q });
            return;
          }
        }
      }
    }
  };

  const H1 = fillingHomology(current.p, current.q) ?? '—';
  const statusText: Record<Solution['status'], string> = {
    geometric: 'hyperbolic',
    'non-geometric': 'not hyperbolic (inside-out tetrahedron)',
    degenerate: 'not hyperbolic (flat tetrahedron)',
    failed: 'not hyperbolic (no solution)',
  };
  const nz = neumannZagier(current.p, current.q);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border">
        <div className="bg-card">
          <canvas ref={gridRef} onPointerDown={onGridTap} aria-label="Grid of slopes p/q, coloured by volume" className="w-full cursor-pointer" style={{ height: GRID_HEIGHT }} />
        </div>
        <div className="bg-card">
          <canvas ref={chartRef} aria-label="Volume against slope length" className="w-full" style={{ height: CHART_HEIGHT }} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm">slope {slopeText(current.p, current.q)}</span>
          <ActionButton onClick={() => move(-1, 0)} aria-label="Decrease p">
            p − 1
          </ActionButton>
          <ActionButton onClick={() => move(1, 0)} aria-label="Increase p">
            p + 1
          </ActionButton>
          <ActionButton onClick={() => move(0, -1)} aria-label="Decrease q">
            q − 1
          </ActionButton>
          <ActionButton onClick={() => move(0, 1)} aria-label="Increase q">
            q + 1
          </ActionButton>
          <ActionButton onClick={() => setSel({ p: 5, q: 1 })}>Meyerhoff 5/1</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="volume" value={hyperbolic ? fmt(s.volume!, 8) : '—'} tone={hyperbolic ? 'teal' : undefined} alarming={!hyperbolic} />
          <DemoStat label="shape z" value={hyperbolic ? fmtComplex(s.z, 3) : '—'} />
          <DemoStat label="shape w" value={hyperbolic ? fmtComplex(s.w, 3) : '—'} />
          <DemoStat label="Newton steps" value={String(s.steps)} />
          <DemoStat label="H₁ of the filled manifold" value={H1} />
          <DemoStat label="slope length" value={fmt(slopeLength(current.p, current.q), 3)} />
          <DemoStat label="Neumann–Zagier estimate" value={nz !== null && hyperbolic ? fmt(nz, 4) : '—'} />
          <DemoStat label="hyperbolic slopes in the grid" value={`${fillings.length - exceptionalCount} of ${fillings.length}`} />
        </div>
        <DemoCallout tone={hyperbolic ? 'teal' : 'rose'}>
          {hyperbolic
            ? `Filling along ${slopeText(current.p, current.q)} gives a closed hyperbolic manifold of volume ${fmt(s.volume!, 6)}, ${fmt(FIGURE_EIGHT_VOLUME - s.volume!, 4)} less than the knot complement it came from.${
                current.p === 5 && current.q === 1 ? ' This is the Meyerhoff manifold.' : ''
              }`
            : `Slope ${slopeText(current.p, current.q)} is ${statusText[s.status]}: Newton’s method found no solution with both tetrahedra the right way out, from any of its starting points. This filling is ${exceptionalNote(current.p, current.q)}`}
        </DemoCallout>
        <Legend>
          <Key colour={volumeColour(1.0)}>small volume</Key>
          <Key colour={volumeColour(2.0)}>volume near 2.03</Key>
          <Key colour={INK.bad}>no hyperbolic structure (×)</Key>
          <Key colour={SERIES[0]}>p/1 fillings</Key>
          <Key colour={INK.flow} dashed>
            Neumann–Zagier estimate
          </Key>
          <Key colour={INK.hyperbolic} dashed>
            knot complement
          </Key>
        </Legend>
        <DemoNote>
          Tap a square, or use the buttons, to pick a slope p/q: p times round the meridian and q times along the longitude. Only slopes in lowest terms appear, and
          p/q is the same slope as −p/−q. Each one is solved live by Newton’s method from the complete structure. Chart dots are coloured by q.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
