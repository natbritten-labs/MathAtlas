'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { makeBoard } from '@/components/Geometry/shared/board';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { negate, toFloat } from '@/lib/bsd/curve';
import { canonicalHeight } from '@/lib/bsd/heights';
import { orbit } from '@/lib/bsd/group-law';
import { INK, drawAxes, drawCurve, drawRealCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { CURVE_37A, dec, drawMarker, fullQ } from './shared';

/**
 * Multiples of the generator P = (0, 0) of 37a1, one chord at a time: (n − 1)P + P = nP. The points
 * jump around the real curve, and the fractions grow: the digits of x(nP) follow c·n² with
 * c = ĥ(P)/ln 10, because the canonical height is a quadratic form.
 */

const N_MAX = 40;
const SECONDS_PER_STEP = 0.55;
const E = CURVE_37A.E;
const P = CURVE_37A.generators[0];

export function ChainPanel() {
  const steps = useMemo(() => orbit(E, P, N_MAX), []);
  const c = useMemo(() => canonicalHeight(E, P) / Math.LN10, []);
  const [n, setN] = useState(8);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < SECONDS_PER_STEP) return;
    clock.current = 0;
    setN((k) => Math.min(N_MAX, k + 1));
  }, running);
  useEffect(() => {
    if (running && n >= N_MAX) setRunning(false);
  }, [running, n]);

  const toggle = () => {
    if (!running && n >= N_MAX) setN(1);
    clock.current = 0;
    setRunning((r) => !r);
  };

  const current = steps[n - 1];
  const prev = n > 1 ? steps[n - 2] : null;

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, CURVE_37A.view);
      b.grid(1);
      b.axes(1);
      drawRealCurve(b, E, INK.curve);
      // The chord that made nP: through P and (n − 1)P, meeting the curve at −nP.
      if (prev && prev.point) {
        const A = toFloat(P)!;
        const B = toFloat(prev.point)!;
        const third = toFloat(negate(E, current.point))!;
        if (Math.abs(A.x - B.x) > 1e-12) b.line(A, B, { colour: INK.chord, width: 1.2 });
        else {
          // P + P: the tangent at P, slope (3x² + 2a₂x + a₄ − a₁y)/(2y + a₁x + a₃); vertical if that denominator is 0.
          const num = 3 * A.x * A.x + 2 * E.a2 * A.x + E.a4 - E.a1 * A.y;
          const den = 2 * A.y + E.a1 * A.x + E.a3;
          const to = Math.abs(den) > 1e-12 ? { x: A.x + 1, y: A.y + num / den } : { x: A.x, y: A.y + 1 };
          b.line(A, to, { colour: INK.chord, width: 1.2 });
        }
        const now = toFloat(current.point)!;
        b.segment(third, now, { colour: INK.chord, width: 1, dash: [4, 4] });
        drawMarker(b, third, { colour: INK.chord, hollow: true, radius: 4.5 });
      }
      // Earlier multiples, fading.
      for (let k = 0; k < n - 1; k++) {
        const f = toFloat(steps[k].point);
        if (!f) continue;
        const alpha = 0.35 + 0.65 * ((k + 1) / n);
        b.ctx.globalAlpha = alpha;
        drawMarker(b, f, { colour: INK.point, radius: 4, name: k < 5 ? `${k + 1}P` : undefined });
        b.ctx.globalAlpha = 1;
      }
      const now = toFloat(current.point);
      if (now) drawMarker(b, now, { colour: INK.sum, radius: 6.5, name: `${n}P` });
    },
    [n],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const yMax = 40;
      const plot = makePlot(width, height, [0, N_MAX], [0, yMax], { left: 40, right: 12, top: 14, bottom: 34 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], [0, 10, 20, 30, 40], { xLabel: 'n', yLabel: 'digits of x(nP)' });
      const parabola: [number, number][] = [];
      for (let k = 0; k <= 200; k++) {
        const t = (k / 200) * N_MAX;
        parabola.push([t, c * t * t]);
      }
      drawCurve(ctx, plot, parabola, INK.measured, 1.5, [5, 4]);
      for (let k = 0; k < n; k++) {
        const s = steps[k];
        const colour = k === n - 1 ? INK.sum : INK.point;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(plot.x(s.n), plot.y(s.digits), k === n - 1 ? 4.5 : 3, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, `c·n², c = ${c.toFixed(4)}`, plot.x(4), plot.y(yMax * 0.88), INK.measured, 'left');
    },
    [n, c],
  );

  const rows = steps.slice(0, n).reverse();

  return (
    <>
      <div className="grid gap-px bg-border md:grid-cols-[3fr_2fr]">
        <canvas
          ref={curveRef}
          className="h-[340px] w-full bg-background"
          aria-label="The curve y² + y = x³ − x with the multiples P, 2P, 3P, … of P = (0, 0). The newest multiple is highlighted with the chord that made it."
        />
        <canvas
          ref={plotRef}
          className="h-[260px] w-full bg-background md:h-[340px]"
          aria-label="Number of digits of x(nP) against n, with the parabola c times n squared."
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={toggle}
          onStep={() => setN((k) => Math.min(N_MAX, k + 1))}
          onReset={() => {
            setRunning(false);
            setN(1);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${n}P`} label={`multiple (up to ${N_MAX})`} />
          <DemoStat value={current.digits} label="digits of x(nP)" tone="rose" />
          <DemoStat value={dec(c * n * n, 1)} label="c·n², the prediction" />
          <DemoStat value={current.growthExponent === null ? '—' : dec(current.growthExponent, 2)} label="log(digits)/log n, heading for 2" />
        </div>
        <div className="relative max-h-64 overflow-auto rounded-lg border border-border/60">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>
                <th className="px-2 py-1.5 font-medium">n</th>
                <th className="px-2 py-1.5 font-medium">x(nP), every digit</th>
                <th className="px-2 py-1.5 font-medium">digits</th>
                <th className="px-2 py-1.5 font-medium">log₁₀ digits</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((s) => (
                <tr key={s.n} className={s.n === n ? 'text-rose-300' : ''}>
                  <td className="px-2 py-1 align-top">{s.n}</td>
                  <td className="max-w-[16rem] px-2 py-1 align-top sm:max-w-md">
                    <div className="overflow-x-auto whitespace-nowrap">{s.point ? fullQ(s.point.x) : 'O'}</div>
                  </td>
                  <td className="px-2 py-1 align-top">{s.digits}</td>
                  <td className="px-2 py-1 align-top">{dec(Math.log10(s.digits), 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          Each new point is the third point of the chord through P and the previous one, reflected. Its x-coordinate needs about c·n²
          digits, with c = ĥ(P)/ln 10 = {c.toFixed(4)}, where ĥ(P) = {canonicalHeightText(c)} is the canonical height of P (the lesson on
          measuring points computes it). Doubling n roughly quadruples the digits.
        </DemoCallout>
        <Legend>
          <Key colour={INK.point}>P, 2P, 3P, … (fainter is older)</Key>
          <Key colour={INK.sum}>the newest, nP</Key>
          <Key colour={INK.chord}>the chord through P and (n − 1)P</Key>
          <Key colour={INK.measured} dashed>
            c·n²
          </Key>
        </Legend>
        <DemoNote>
          Digits are those of the larger of the numerator and denominator of x(nP), counted exactly. Points beyond the picture are marked
          by arrows at its edge.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const canonicalHeightText = (c: number) => (c * Math.LN10).toFixed(4);
