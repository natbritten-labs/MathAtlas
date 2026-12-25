'use client';

import React, { useMemo, useState } from 'react';
import { type Conic, conicsNear, linesNear } from '@/lib/schanuel/logs';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, type PlotScale, Plot, small, Stat, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const U = Math.log(3) / Math.log(2);
const V = Math.log(5) / Math.log(2);
const HALVES = [1.2, 0.6, 0.3, 0.15, 0.07, 0.03, 0.015, 0.007, 0.003];

const linear = (a: number, b: number, c: number): string => join([[a, 'log 2'], [b, 'log 3'], [c, 'log 5']]);
const quadratic = (q: Conic): string => join([[q[0], '(log 2)^2'], [q[1], 'log 2·log 3'], [q[2], 'log 2·log 5'], [q[3], '(log 3)^2'], [q[4], 'log 3·log 5'], [q[5], '(log 5)^2']]);
function join(terms: readonly (readonly [number, string])[]): string {
  const parts: string[] = [];
  for (const [c, name] of terms) if (c) parts.push(`${c < 0 ? (parts.length ? ' − ' : '−') : parts.length ? ' + ' : ''}${Math.abs(c) === 1 ? '' : `${Math.abs(c)}·`}${name}`);
  return parts.join('');
}

/** Every possible relation of a kind is a line or a curve. The logarithms are one point in the gaps between them. */
export function WebOfRelations() {
  const [kind, setKind] = useState<'line' | 'conic'>('line');
  const [size, setSize] = useState(6);
  const [zoom, setZoom] = useState(1);
  const half = HALVES[zoom];
  const most = kind === 'line' ? size : Math.min(size, 3);
  const lines = useMemo(() => (kind === 'line' ? linesNear(U, V, half, most) : []), [kind, half, most]);
  const conics = useMemo(() => (kind === 'conic' ? conicsNear(U, V, half, most) : []), [kind, half, most]);
  const count = lines.length + conics.length;
  // The closest of this size anywhere, not only in this window.
  const best = useMemo(() => (kind === 'line'
    ? linesNear(U, V, 0.6, most).reduce((b, l) => (l.offset < b.offset ? { offset: l.offset, text: linear(l.a, l.b, l.c) } : b), { offset: Infinity, text: '' })
    : conicsNear(U, V, 0.6, most).reduce((b, l) => (l.offset < b.offset ? { offset: l.offset, text: quadratic(l.q) } : b), { offset: Infinity, text: '' })), [kind, most]);
  const paint = (ctx: CanvasRenderingContext2D, s: PlotScale) => {
    // The simpler the link, the brighter its line.
    const strength = (biggest: number) => {
      ctx.lineWidth = biggest <= 1 ? 2 : biggest <= 3 ? 1.2 : 0.7;
      ctx.strokeStyle = `rgba(${kind === 'line' ? '56,189,248' : '244,114,182'},${Math.max(count > 1500 ? 0.16 : 0.22, 1.1 / biggest).toFixed(2)})`;
    };
    for (const { a, b, c } of lines) {
      strength(Math.max(Math.abs(a), Math.abs(b), Math.abs(c)));
      ctx.beginPath();
      if (Math.abs(c) >= Math.abs(b)) {
        ctx.moveTo(s.x(U - half), s.y(-(a + b * (U - half)) / c));
        ctx.lineTo(s.x(U + half), s.y(-(a + b * (U + half)) / c));
      } else {
        ctx.moveTo(s.x(-(a + c * (V - half)) / b), s.y(V - half));
        ctx.lineTo(s.x(-(a + c * (V + half)) / b), s.y(V + half));
      }
      ctx.stroke();
    }
    const N = 14;
    for (const { q: [x2, xy, xz, y2, yz, z2] } of conics) {
      strength(Math.max(...[x2, xy, xz, y2, yz, z2].map(Math.abs)));
      ctx.beginPath();
      const [du, dv] = [xy + 2 * y2 * U + yz * V, xz + yz * U + 2 * z2 * V];
      const across = Math.abs(dv) >= Math.abs(du);
      let pen = false;
      for (let k = 0; k <= N; k++) {
        const t = (across ? U : V) - half + (2 * half * k) / N;
        // Solve for the other coordinate, and take the root nearer the middle.
        const [A, B, C] = across ? [z2, xz + yz * t, x2 + xy * t + y2 * t * t] : [y2, xy + yz * t, x2 + xz * t + z2 * t * t];
        const mid = across ? V : U;
        let r = NaN;
        if (A === 0) r = B ? -C / B : NaN;
        else {
          const D = B * B - 4 * A * C;
          if (D >= 0) {
            const [r1, r2] = [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)];
            r = Math.abs(r1 - mid) < Math.abs(r2 - mid) ? r1 : r2;
          }
        }
        if (!(Math.abs(r - mid) < 3 * half)) {
          pen = false;
          continue;
        }
        const [px, py] = across ? [s.x(t), s.y(r)] : [s.x(r), s.y(t)];
        if (pen) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
        pen = true;
      }
      ctx.stroke();
    }
  };
  return (
    <DemoFrame>
      <Board>
        <Plot
          height={400}
          left={52}
          label={`${count} possible relations drawn near the point of the logarithms, none of them through it`}
          x={[U - half, U + half]}
          y={[V - half, V + half]}
          xLabel="log 3 / log 2"
          yLabel="log 5 / log 2"
          xTicks={[U - half * 0.8, U, U + half * 0.8]}
          yTicks={[V - half * 0.8, V, V + half * 0.8]}
          formatX={(v) => v.toFixed(half < 0.02 ? 4 : half < 0.2 ? 3 : 2)}
          formatY={(v) => v.toFixed(half < 0.02 ? 4 : half < 0.2 ? 3 : 2)}
          paint={paint}
        >
          {(s) => (
            <g>
              <circle cx={s.x(U)} cy={s.y(V)} r={6} fill={INK.free} stroke={INK.background} strokeWidth={2} />
              <circle cx={s.x(U)} cy={s.y(V)} r={13} fill="none" stroke={INK.free} strokeWidth={1.5} />
            </g>
          )}
        </Plot>
        <Key items={[[INK.free, 'where the logarithms are'], [kind === 'line' ? INK.algebraic : INK.other, kind === 'line' ? 'each line: one possible linear link' : 'each curve: one possible quadratic link']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Kind of link" value={kind} onValueChange={setKind} options={[{ value: 'line', label: 'Linear links' }, { value: 'conic', label: 'Quadratic links' }]} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Largest coefficient" value={most} min={1} max={kind === 'line' ? 40 : 3} onValueChange={setSize} />
          <LabeledSlider label="Zoom" value={zoom} displayValue={`${whole(Math.round(HALVES[0] / half))}×`} min={0} max={HALVES.length - 1} onValueChange={setZoom} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={whole(count)} label="possible links in this window" />
          <Stat value={withMath(small(best.offset, 1))} label="the closest one misses the point by" />
        </div>
        <DemoCallout>
          The closest so far is {withMath(best.text)} = 0. {kind === 'line' ? (
            <>It is not true, only nearly. Unique factorization already rules out every line here. Baker’s theorem of 1966 also rules out every line with algebraic coefficients, for any number of logarithms.</>
          ) : (
            <>It is not true, only nearly. Checking the digits can kill any single curve, but nobody could rule out all of them at once. Not even log 2 · log 3 was known to be irrational before 2026. Schanuel’s conjecture says that no curve given by a polynomial with whole coefficients goes through the point.</>
          )}
        </DemoCallout>
        <DemoNote>The point has coordinates log 3/log 2 and log 5/log 2. A linear link between log 2, log 3 and log 5 would put it on a line, and a quadratic link would put it on a conic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
