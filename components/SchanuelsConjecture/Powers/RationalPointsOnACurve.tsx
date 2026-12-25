'use client';

import React, { useMemo, useState } from 'react';
import { CURVES, curvePoints, gridPoints } from '@/lib/schanuel/powers';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, Panels, plural, Plot, Stat, whole } from '../shared/Kit';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '../shared/palette';

const HEIGHTS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 100, 200, 400];
const frac = (a: number, b: number) => `${a < 0 ? '−' : ''}${Math.abs(a)}${b === 1 ? '' : `/${b}`}`;

/** For every curve, the number of hits at each size. */
const COUNTS = CURVES.map((c) => {
  const sizes = curvePoints(c, 400).map((p) => Math.max(Math.abs(p.p), p.q, Math.abs(p.r), p.s));
  return { id: c.id, label: c.label, counts: HEIGHTS.map((h) => sizes.filter((s) => s <= h).length) };
});

/** Fractions rain on the plane. Which curves do they hit? */
export function RationalPointsOnACurve() {
  const [id, setId] = useState('exp');
  const [h, setH] = useState(7);
  const curve = CURVES.find((c) => c.id === id)!;
  const height = HEIGHTS[h];
  const grid = useMemo(() => gridPoints(Math.min(height, 12)), [height]);
  const hits = useMemo(() => curvePoints(curve, height), [curve, height]);
  const line = useMemo(() => Array.from({ length: 201 }, (_, k) => curve.x[0] + (k * (curve.x[1] - curve.x[0])) / 200).map((x) => [x, curve.y(x)] as const).filter(([, y]) => y <= 4.05), [curve]);
  const most = Math.max(...COUNTS.flatMap((c) => c.counts));
  const lx = Math.log10;
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <Plot
            height={320}
            label={`The curve ${curve.label} among fraction points of size up to ${height}, with ${plural(hits.length, 'hit')}`}
            x={[-2, 2]}
            y={[0, 4]}
            left={30}
            xLabel="x"
            yLabel="y"
            paint={(ctx, s) => {
              ctx.fillStyle = 'rgba(56,189,248,0.5)';
              const r = grid.length > 4000 ? 0.6 : grid.length > 700 ? 1 : 1.8;
              for (const p of grid) ctx.fillRect(s.x(p.x) - r, s.y(p.y) - r, 2 * r, 2 * r);
            }}
          >
            {(s) => (
              <g>
                <polyline points={line.map(([x, y]) => `${s.x(x).toFixed(1)},${s.y(y).toFixed(1)}`).join(' ')} fill="none" stroke={INK.path} strokeWidth={2.4} />
                {hits.slice(0, 600).map((p, i) => <circle key={i} cx={s.x(p.p / p.q)} cy={s.y(p.r / p.s)} r={hits.length > 60 ? 3 : 5.5} fill={INK.good} stroke={INK.background} strokeWidth={1} />)}
              </g>
            )}
          </Plot>
          <Plot
            height={320}
            label={`How the number of hits grows with the size allowed: ${COUNTS.map((c) => `${c.counts[h]} for ${c.label}`).join(', ')}`}
            x={[0, lx(400)]}
            y={[-0.08, lx(most) * 1.08]}
            xLabel="size allowed"
            yLabel="points hit"
            xTicks={[1, 10, 100, 400].map(lx)}
            yTicks={[1, 3, 10, 30, 100, 300, 1000].filter((v) => v <= most * 1.1).map(lx)}
            formatX={(v) => String(Math.round(10 ** v))}
            formatY={(v) => String(Math.round(10 ** v))}
          >
            {(s) => (
              <g>
                {[...COUNTS].sort((p, q) => Number(p.id === id) - Number(q.id === id)).map((c) => {
                  const on = c.id === id;
                  return (
                    <g key={c.id}>
                      <polyline points={c.counts.map((n, k) => (n ? `${s.x(lx(HEIGHTS[k]))},${s.y(lx(n))}` : '')).join(' ')} fill="none" stroke={on ? INK.good : INK.slate} strokeWidth={on ? 3 : 1.6} />
                      <text x={s.x(lx(400)) - 4} y={s.y(lx(c.counts[c.counts.length - 1])) + (c.id === 'circle' ? 62 : -7)} fontSize={12} textAnchor="end" fill={on ? INK.good : INK.dim}><SvgMathText>{c.label}</SvgMathText></text>
                    </g>
                  );
                })}
                <circle cx={s.x(lx(height))} cy={s.y(lx(Math.max(1, hits.length)))} r={6} fill={INK.good} stroke={INK.white} strokeWidth={1.5} />
              </g>
            )}
          </Plot>
        </Panels>
        <Key items={[[INK.algebraic, 'points with fraction coordinates'], [INK.good, 'on the chosen curve'], [INK.slate, 'the other curves']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Curve" value={id} onValueChange={setId} options={CURVES.map((c) => ({ value: c.id, label: c.label }))} />
        <LabeledSlider label="Largest top or bottom of a fraction" value={h} displayValue={height} min={0} max={HEIGHTS.length - 1} onValueChange={setH} />
        <Stat value={whole(hits.length)} label={`fraction points on this piece of the curve, with tops and bottoms up to ${height}`} />
        <DemoCallout>
          {id === 'exp' ? (
            <>One hit, at (0, 1), and there will never be another. That is Lindemann’s theorem again: <i>e<sup>x</sup></i> is transcendental at every other fraction.</>
          ) : id === 'two' ? (
            <>The hits are the whole-number exponents, {hits.map((p) => `(${frac(p.p, p.q)}, ${frac(p.r, p.s)})`).join(', ')}. In this window there are no more at any size, because 2 to the power of any other fraction is a root like √2.</>
          ) : id === 'square' ? (
            <>The square of a fraction is a fraction, so the hits keep coming: {plural(hits.length, 'point')} so far. This curve is given by a polynomial.</>
          ) : (
            <>Each hit is a right triangle with whole-number sides, so there are infinitely many. The half circle is given by a polynomial too, x<sup>2</sup> + y<sup>2</sup> = 4.</>
          )}
        </DemoCallout>
        <DemoNote>The background shows fractions with tops and bottoms up to {Math.min(height, 12)}{height > 12 ? ' only, to keep the picture clear' : ''}. The hits are found exactly, up to {height}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
