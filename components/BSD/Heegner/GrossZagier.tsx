'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bsdTerms } from '@/lib/bsd/formula';
import { canonicalHeight } from '@/lib/bsd/heights';
import {
  MODULAR_DEGREE_37A1,
  classNumber,
  grossZagierConstant,
  grossZagierRatio,
  heegnerDiscriminants,
  heegnerPoint,
  predictedSquare,
  twistValueAtOne,
  unitFactor,
} from '@/lib/bsd/heegner';
import { INK, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { ENTRY, LATTICE, coefficients37, fixed, num } from './shared';

/**
 * Gross–Zagier for 37a1, discriminant after discriminant. For each D the
 * arithmetic side builds the Heegner point y_K = k·(0, 0) from the series (as
 * in the previous demo); the analytic side computes L(E_D, 1) for the twist
 * from point counts, its conductor found by the functional equation. Gross and
 * Zagier's formula predicts k² = L′(E, 1)·L(E_D, 1)·u²√|D| / (C·ĥ((0, 0))) with
 * C = 8π²‖f‖², here 4 × the area of the period rectangle: bars (analytic) and
 * dots (arithmetic) meet at whole squares, including 0 where L(E_D, 1) = 0.
 */

const DS = heegnerDiscriminants(37, 200);
const SECONDS_PER_D = 0.3;
const G = ENTRY.generators[0];

interface Row {
  D: number;
  h: number;
  u: number;
  k: number | null;
  height: number | null;
  conductor: number;
  twist: number;
  predicted: number | null;
  ratio: number | null;
}

function computeRow(D: number, lPrime: number, constant: number, hG: number): Row | null {
  const point = heegnerPoint(ENTRY, D, coefficients37());
  const tw = twistValueAtOne(ENTRY, D);
  if (!point || !tw) return null;
  return {
    D,
    h: classNumber(D),
    u: unitFactor(D),
    k: point.k,
    height: point.height,
    conductor: tw.conductor,
    twist: tw.value,
    predicted: predictedSquare(lPrime, tw.value, D, constant, hG),
    ratio: grossZagierRatio(lPrime, tw.value, D, point.height),
  };
}

const minus = (x: number) => String(x).replace('-', '−');

export function GrossZagier() {
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<number>(-7);
  const clock = useRef(0);
  const lPrime = useMemo(() => bsdTerms(ENTRY).leading, []);
  const constant = useMemo(() => grossZagierConstant(LATTICE, MODULAR_DEGREE_37A1), []);
  const hG = useMemo(() => canonicalHeight(ENTRY.curve, G), []);

  // Start once the page is showing, so nothing computed in floating point is part of the first paint.
  useEffect(() => setRunning(true), []);

  const next = () => {
    if (rows.length >= DS.length) return;
    const row = computeRow(DS[rows.length], lPrime, constant, hG);
    const out = row ? [...rows, row] : rows;
    setRows(out);
    if (out.length >= DS.length || !row) setRunning(false);
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current >= SECONDS_PER_D) {
      clock.current = 0;
      next();
    }
  }, running);

  const reset = () => {
    setRunning(false);
    setRows([]);
    clock.current = 0;
  };

  const row = rows.find((r) => r.D === selected) ?? null;
  const ratios = rows.map((r) => r.ratio).filter((r): r is number => r !== null);
  const spread = ratios.length > 0 ? Math.max(...ratios.map((r) => Math.abs(r / constant - 1))) : null;
  const zeros = rows.filter((r) => r.k === 0).length;

  return (
    <DemoFrame>
      <div className="p-4">
        <div className="mb-1 text-xs text-muted-foreground">For each discriminant D: k² predicted from L-values (bars) and k² from the Heegner point itself (dots). Tap a column.</div>
        <SquaresCanvas rows={rows} selected={selected} onSelect={setSelected} />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (rows.length >= DS.length) {
              setRows([]);
              clock.current = 0;
            }
            setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            next();
          }}
          onReset={reset}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${rows.length} of ${DS.length}`} label="discriminants done (|D| ≤ 200)" />
          <DemoStat value={rows.length ? fixed(lPrime, 10) : '—'} label="L′(E, 1), from point counts" tone="fuchsia" />
          <DemoStat value={rows.length ? fixed(constant, 10) : '—'} label="C = 4 × area of the period rectangle" />
          <DemoStat
            value={spread !== null ? num(spread, 2) : '—'}
            label="largest relative gap between C and L′(E, 1)·L(E_D, 1)·u²√|D| / ĥ(y_K)"
          />
        </div>
        {row ? <RowCallout row={row} constant={constant} /> : <DemoCallout tone="fuchsia">Press Play or Step to start, then tap a column to see its numbers.</DemoCallout>}
        {rows.length === DS.length && (
          <DemoCallout tone="emerald">
            All {DS.length} discriminants: the bars and dots meet at whole squares every time, the ratio equals C to about 12 digits wherever y<sub>K</sub> ≠ O, and the{' '}
            {zeros} times y<sub>K</sub> = O are exactly the times L(E<sub>D</sub>, 1) = 0. The Heegner point has infinite order exactly when the L-value is not zero.
          </DemoCallout>
        )}
        <RowTable rows={rows} selected={selected} onSelect={setSelected} />
        <Legend>
          <Key colour={INK.analytic}>
            k² predicted from L′(E, 1)·L(E<sub>D</sub>, 1) (the analytic side)
          </Key>
          <Key colour={INK.point}>
            k² from the Heegner point y<sub>K</sub> = k·(0, 0) (the arithmetic side)
          </Key>
          <Key colour={INK.sha}>
            y<sub>K</sub> = O: the L-value is 0
          </Key>
        </Legend>
        <DemoNote>
          L(E<sub>D</sub>, 1) is summed from the coefficients a<sub>n</sub>χ<sub>D</sub>(n), with the twist’s conductor 37D² and root number +1 found by testing the
          functional equation (not assumed). u is half the number of units of ℚ(√D): 3 for D = −3, 2 for D = −4, else 1. C = 8π²‖f‖², which equals 2 × deg φ × area(Λ)
          = 4 × area here, since the modular parametrisation has degree 2. Heights are canonical heights in the normalisation used throughout this module.
        </DemoNote>
        <KnownGrid />
      </DemoControls>
    </DemoFrame>
  );
}

function RowCallout({ row, constant }: { row: Row; constant: number }) {
  const D = minus(row.D);
  if (row.k === 0) {
    return (
      <DemoCallout tone="rose">
        D = {D}: L(E<sub>D</sub>, 1) = {num(row.twist, 3)}, zero to the precision of the sum, so the formula predicts ĥ(y<sub>K</sub>) = 0, and indeed the sum of the {row.h}{' '}
        Heegner points is O. Twist conductor {row.conductor.toLocaleString('en-GB')}.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="fuchsia">
      D = {D} (h = {row.h}, u = {row.u}): L(E<sub>D</sub>, 1) = {fixed(row.twist, 10)} for the twist of conductor {row.conductor.toLocaleString('en-GB')}, so the analytic
      side predicts k² = {row.predicted !== null ? fixed(row.predicted, 9) : '—'}. The Heegner point is {row.k !== null ? `${minus(row.k)}·(0, 0)` : 'not recognised'}, with
      ĥ = {row.height !== null ? fixed(row.height, 10) : '—'}. Ratio L′·L·u²√|D|/ĥ = {row.ratio !== null ? fixed(row.ratio, 10) : '—'}, against C ={' '}
      {fixed(constant, 10)}.
    </DemoCallout>
  );
}

function RowTable({ rows, selected, onSelect }: { rows: Row[]; selected: number; onSelect: (D: number) => void }) {
  if (rows.length === 0) return null;
  return (
    <div className="relative max-h-64 overflow-auto rounded-lg border">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-muted text-muted-foreground">
          <tr>
            <th className="px-2 py-1 font-medium">D</th>
            <th className="px-2 py-1 font-medium">h</th>
            <th className="px-2 py-1 font-medium">
              L(E<sub>D</sub>, 1)
            </th>
            <th className="px-2 py-1 font-medium">k² predicted</th>
            <th className="px-2 py-1 font-medium">
              y<sub>K</sub>
            </th>
            <th className="px-2 py-1 font-medium">ratio</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {rows.map((r) => (
            <tr key={r.D} onClick={() => onSelect(r.D)} className={cn('cursor-pointer border-t', r.D === selected && 'bg-primary/10')}>
              <td className="px-2 py-1">{minus(r.D)}</td>
              <td className="px-2 py-1">{r.h}</td>
              <td className="px-2 py-1">{Math.abs(r.twist) < 1e-9 ? '0' : fixed(r.twist, 8)}</td>
              <td className="px-2 py-1">{r.predicted !== null ? fixed(Math.abs(r.predicted) < 1e-9 ? 0 : r.predicted, 6) : '—'}</td>
              <td className="whitespace-nowrap px-2 py-1">{r.k === null ? '—' : r.k === 0 ? 'O' : `${minus(r.k)}·(0, 0)`}</td>
              <td className="px-2 py-1">{r.ratio !== null ? fixed(r.ratio, 8) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SquaresCanvas({ rows, selected, onSelect }: { rows: Row[]; selected: number; onSelect: (D: number) => void }) {
  const geometry = useRef<{ left: number; width: number } | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const yMax = 40;
      const plot = makePlot(width, height, [0, DS.length], [0, yMax], { left: 40, right: 12, top: 14, bottom: 40 });
      geometry.current = { left: plot.left, width: plot.width };
      drawAxes(ctx, plot, [], [0, 1, 4, 9, 16, 25, 36], { fmtY: (v) => String(v) });
      const col = plot.width / DS.length;
      DS.forEach((D, i) => {
        const cx = plot.x(i + 0.5);
        if (D === selected) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
          ctx.fillRect(cx - col / 2, plot.top, col, plot.height);
        }
        if (i % 2 === 0 || col > 26) label(ctx, minus(D), cx, plot.top + plot.height + 10, INK.dim, 'center');
      });
      label(ctx, 'D', plot.left + plot.width, plot.top + plot.height + 28, INK.dim, 'right');
      label(ctx, 'k²', plot.left - 30, plot.top + 4, INK.dim);
      rows.forEach((r) => {
        const i = DS.indexOf(r.D);
        const cx = plot.x(i + 0.5);
        const w = Math.max(3, col * 0.6);
        if (r.predicted !== null) {
          const top = plot.y(Math.min(yMax, Math.max(0, r.predicted)));
          ctx.fillStyle = INK.analyticSoft;
          ctx.fillRect(cx - w / 2, top, w, plot.y(0) - top);
          ctx.fillStyle = INK.analytic;
          ctx.fillRect(cx - w / 2, top - 1, w, 2);
        }
        if (r.k !== null) {
          const y = plot.y(Math.min(yMax, r.k * r.k));
          ctx.fillStyle = r.k === 0 ? INK.sha : INK.point;
          ctx.beginPath();
          ctx.arc(cx, y, Math.min(5, Math.max(3, col * 0.25)), 0, 2 * Math.PI);
          ctx.fill();
        }
      });
    },
    [rows, selected],
  );
  return (
    <canvas
      ref={ref}
      className="h-[280px] w-full rounded-lg"
      aria-label="Bars of the predicted square k squared and dots of the computed square, one column per discriminant"
      onPointerDown={(e) => {
        const g = geometry.current;
        if (!g) return;
        const r = e.currentTarget.getBoundingClientRect();
        const i = Math.floor(((e.clientX - r.left - g.left) / g.width) * DS.length);
        if (i >= 0 && i < DS.length) onSelect(DS[i]);
      }}
    />
  );
}

function KnownGrid() {
  const cells = [
    {
      head: 'L(E, 1) ≠ 0 (analytic rank 0)',
      body: 'The rank is 0 and Sha is finite. Proved by Kolyvagin (1988–89), building on Gross–Zagier; Coates and Wiles had proved rank 0 earlier (1977) for curves with complex multiplication.',
      tone: 'border-emerald-500/40 bg-emerald-500/10',
      status: 'proved',
    },
    {
      head: 'L vanishes once (analytic rank 1)',
      body: 'The Heegner point has infinite order (Gross–Zagier, 1986), so the rank is at least 1; Kolyvagin shows it is exactly 1 and Sha is finite.',
      tone: 'border-emerald-500/40 bg-emerald-500/10',
      status: 'proved',
    },
    {
      head: 'L vanishes twice or more (analytic rank ≥ 2)',
      body: 'Open. The Heegner point is then always of finite order, so this method gives nothing. For no such curve is Sha known to be finite.',
      tone: 'border-red-500/40 bg-red-500/10',
      status: 'open',
    },
  ];
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {cells.map((c) => (
        <div key={c.head} className={cn('rounded-lg border p-3 text-xs', c.tone)}>
          <div className="mb-1 font-semibold text-foreground">{c.head}</div>
          <div className="mb-1 font-mono uppercase tracking-wide text-muted-foreground">{c.status}</div>
          <div className="text-muted-foreground">{c.body}</div>
        </div>
      ))}
    </div>
  );
}
