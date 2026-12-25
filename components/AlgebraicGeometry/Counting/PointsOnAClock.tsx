'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/WavesAndOptics/shared/kit';
import { primesTo, reduceMod, solutions } from '@/lib/algebraic-geometry/counting';
import { degree } from '@/lib/algebraic-geometry/poly';
import { genusReport } from '@/lib/algebraic-geometry/monodromy';
import { DemoCallout, Examples, INK, Key, label, Legend, plural, PolyInput, usePoly } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const LIST = [
  { name: 'Smooth cubic', value: 'y^2 - x^3 + x - 1' },
  { name: 'Circle', value: 'x^2 + y^2 - 1' },
  { name: 'Line', value: 'y - 2x - 1' },
  { name: 'Fermat’s quartic', value: 'x^4 + y^4 - 1' },
  { name: 'Two lines', value: 'x^2 - y^2' },
  { name: 'Two lines, or none', value: 'x^2 + y^2' },
];
const PRIMES = primesTo(113);
const SHOWN = PRIMES.filter((p) => p <= 61);

export function PointsOnAClock() {
  const state = usePoly(LIST[0].value, 'xy', { maxDegree: 6, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : null) });
  const [k, setK] = useState(SHOWN.indexOf(31));
  const [centre, setCentre] = useState(false);
  const p = SHOWN[Math.min(k, SHOWN.length - 1)];
  const here = useMemo(() => solutions(state.poly, p), [state.poly, p]);
  const empty = useMemo(() => reduceMod(state.poly, p)?.length === 0, [state.poly, p]);
  const counts = useMemo(() => PRIMES.map((v) => (reduceMod(state.poly, v)?.length ? solutions(state.poly, v)!.length : null)), [state.poly]);
  const { c } = useCurve(state.poly);
  const report = useMemo(() => (c ? genusReport(c.reduced) : null), [c]);
  const pieces = report ? report.pieces.length + report.vertical : null;
  const genus = report && pieces === 1 ? (report.pieces[0]?.genus ?? 0) : null;
  const shift = centre ? Math.floor(p / 2) : 0;
  const chart = useCanvas((ctx, w, h) => {
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, w, h);
    const [x0, x1, y0, y1] = [44, w - 14, h - 30, 26];
    const top = Math.max(2.4, ...counts.map((n, i) => (n === null ? 0 : n / PRIMES[i]))) * 1.05;
    const X = (v: number) => x0 + ((x1 - x0) * v) / 116;
    const Y = (v: number) => y0 - ((y0 - y1) * v) / top;
    const g = genus;
    if (g !== null) {
      ctx.fillStyle = 'rgba(167, 139, 250, 0.2)';
      ctx.beginPath();
      for (let v = 3; v <= 116; v++) ctx.lineTo(X(v), Y(Math.min(top, 1 + (2 * g) / Math.sqrt(v))));
      for (let v = 116; v >= 3; v--) ctx.lineTo(X(v), Y(Math.max(0, 1 - (2 * g) / Math.sqrt(v))));
      ctx.fill();
    }
    ctx.lineWidth = 1;
    for (let v = 0; v <= top; v++) {
      ctx.strokeStyle = v === 1 ? 'rgba(251, 191, 36, 0.8)' : INK.grid;
      ctx.beginPath();
      ctx.moveTo(x0, Y(v));
      ctx.lineTo(x1, Y(v));
      ctx.stroke();
      label(ctx, `${v}`, x0 - 10, Y(v), INK.dim, 'right', '11px ui-sans-serif, system-ui, sans-serif');
    }
    for (const v of [20, 40, 60, 80, 100]) label(ctx, `${v}`, X(v), y0 + 14, INK.dim, 'center', '11px ui-sans-serif, system-ui, sans-serif');
    label(ctx, 'solutions divided by p, for each prime p', x0, 12, INK.text, 'left', '12px ui-sans-serif, system-ui, sans-serif');
    counts.forEach((n, i) => {
      if (n === null) return;
      const on = PRIMES[i] === p;
      mark(ctx, X(PRIMES[i]), Y(n / PRIMES[i]), 'disc', on ? INK.found : INK.curve, on ? 6 : 3.5);
    });
  }, [counts, p, genus]);
  const n = here?.length ?? 0;
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: (p - 1) / 2, cy: (p - 1) / 2, span: p / 2 + 0.7 }}
          grid={false}
          className="aspect-square"
          label={`${n} solutions on a grid of ${p} by ${p}`}
          deps={[here, p, shift]}
          draw={(ctx, f) => {
            const s = Math.max(2, f.unit * 0.82);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
            for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((x + y) % 2) ctx.fillRect(f.x(x) - f.unit / 2, f.y(y) - f.unit / 2, f.unit, f.unit);
            ctx.fillStyle = INK.curve;
            if (!empty) for (const [x, y] of here ?? []) ctx.fillRect(f.x((x + shift) % p) - s / 2, f.y((y + shift) % p) - s / 2, s, s);
          }}
        />
        <div className="relative min-h-[260px] border-t sm:border-l sm:border-t-0" style={{ background: INK.background }}>
          <canvas ref={chart} role="img" aria-label="The number of solutions divided by p, for each prime up to 113" className="absolute inset-0 h-full w-full" />
        </div>
      </div>
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples items={LIST} onPick={state.setText} />
        <LabeledSlider label="Hours on the clock, a prime p" value={Math.min(k, SHOWN.length - 1)} min={0} max={SHOWN.length - 1} displayValue={`p = ${p}`} onValueChange={setK} />
        <ToggleButton pressed={centre} onPressedChange={setCentre}>Put (0, 0) in the middle</ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={here && !empty ? n : '—'} label={`solutions modulo ${p}`} />
          <DemoStat value={here && !empty ? (n / p).toFixed(2) : '—'} label="divided by p" />
          <DemoStat value={pieces ?? '—'} label="pieces of the complex curve" />
        </div>
        <Legend>
          <Key colour={INK.curve} dot>a pair (x, y) that solves the equation (square), and one prime (disc)</Key>
          <Key colour={INK.other}>exactly p solutions</Key>
          {genus !== null && genus > 0 && <Key colour="rgba(167, 139, 250, 0.45)">a band of width 2g/√p each way</Key>}
        </Legend>
        <DemoCallout>
          {!here || empty ? (
            <p><strong>The equation breaks at p = {p}.</strong> {empty ? 'Every coefficient is a multiple of it, so nothing is left.' : 'It has a fraction whose lower part is a multiple of it.'} Choose another prime.</p>
          ) : (
            <p>
              <strong>{plural(n, 'solution')} among {p * p} pairs.</strong> {pieces === 1 ? `Roughly one pair in ${p} works, as if each x had one y on average. ${genus ? `This curve has genus ${genus}, and the counts wander in a band about the gold line that narrows as p grows.` : 'This curve has genus 0, and the count differs from p only by a small fixed amount.'}` : pieces ? `This curve has ${pieces} complex pieces. Each piece gives about p solutions, on those clocks where its own equation makes sense. On the others it can give almost none, as the lower row of dots shows when there is one.` : ''}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
