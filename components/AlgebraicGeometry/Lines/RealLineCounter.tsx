'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cx } from '@/lib/complex/arithmetic';
import { affineCoefficients, surfaceFromPoints, type CPoint, type LineId } from '@/lib/algebraic-geometry/cubicSurface';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import { DemoCallout, INK, listing } from '../shared/kit';
import { drawGrid, mark, Plane, throughLine } from '../shared/Plane';
import { SurfaceView } from '../shared/SurfaceView';
import { CUBIC_SHAPE, SIZE } from './TwentySevenLinesExplorer';
import { FAMILY, sceneLines, troubleText } from '../shared/cubicLines';

const PAIRS: { mid: [number, number]; along: [number, number]; name: string }[] = [
  { mid: [0.15, 1.35], along: [1, 0.25], name: '1 and 2' },
  { mid: [-1.25, -0.75], along: [0.35, -0.9], name: '3 and 4' },
  { mid: [1.3, -0.65], along: [0.55, 0.85], name: '5 and 6' },
];
/** The pair at middle ± √s·direction: real for s > 0, conjugate for s < 0. */
function six(s: readonly number[]): { points: CPoint[]; pairs: number; order: number[] } {
  const real = [0, 1, 2].filter((k) => s[k] >= 0);
  const order = [...real, ...[0, 1, 2].filter((k) => s[k] < 0)];
  const points = order.flatMap((k): CPoint[] => {
    const r = Math.sqrt(Math.abs(s[k]));
    const { mid, along } = PAIRS[k];
    const at = (sign: number): CPoint => (s[k] >= 0 ? [cx(mid[0] + sign * r * along[0]), cx(mid[1] + sign * r * along[1])] : [cx(mid[0], sign * r * along[0]), cx(mid[1], sign * r * along[1])]);
    return [at(1), at(-1)];
  });
  return { points, pairs: 3 - real.length, order };
}
const all = () => true;

export function RealLineCounter() {
  const [s, setS] = useState([0.8, 0.7, -0.5]);
  const config = useMemo(() => six(s), [s]);
  const surface = useMemo(() => surfaceFromPoints(config), [config]);
  const touching = s.some((v) => v === 0);
  const scene = useMemo(() => ({ shape: CUBIC_SHAPE, coefficients: affineCoefficients(surface.coefficients, SIZE), radius: 2.3, look: VIOLET_LOOK, lines: sceneLines(surface, SIZE, all, null) }), [surface]);
  const by = (f: 'a' | 'b' | 'c') => surface.real.filter((id: LineId) => id[0] === f).length;
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[2fr_3fr]">
        <Plane
          window={{ cx: 0, cy: 0, span: 2.6 }}
          label="Three pairs of points in the plane. Real points are discs; the middle of a complex pair is a diamond."
          className="aspect-square md:aspect-auto md:h-full md:min-h-[420px]"
          grid={false}
          deps={[s]}
          draw={(ctx, f) => {
            drawGrid(ctx, f);
            PAIRS.forEach(({ mid, along }, k) => {
              throughLine(ctx, f, mid, [mid[0] + along[0], mid[1] + along[1]], INK.complex, 1.4, s[k] < 0 ? [6, 5] : []);
              const r = Math.sqrt(Math.abs(s[k]));
              const at = [1, -1].map((g) => [f.x(mid[0] + g * r * along[0]), f.y(mid[1] + g * r * along[1])]);
              for (const [px, py] of at) mark(ctx, px, py, s[k] < 0 ? 'diamond' : 'disc', s[k] < 0 ? INK.complex : FAMILY.a.hex, 7);
            });
          }}
        />
        <SurfaceView scene={scene} label={`A cubic surface with ${surface.real.length} real lines.`} className="aspect-square md:aspect-auto md:h-[440px]" />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          {PAIRS.map((p, k) => (
            <LabeledSlider
              key={p.name}
              label={`Points ${p.name}`}
              value={s[k]}
              min={-1}
              max={1}
              step={0.02}
              displayValue={s[k] > 0 ? 'both real' : s[k] < 0 ? 'complex pair' : 'together'}
              onValueChange={(v) => setS((o) => o.map((x, i) => (i === k ? v : x)))}
            />
          ))}
        </div>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={touching ? '—' : surface.real.length} label="real lines" />
          <DemoStat value={touching ? '—' : by('a')} label="from points" tone="emerald" />
          <DemoStat value={touching ? '—' : by('b')} label="from conics" tone="amber" />
          <DemoStat value={touching ? '—' : by('c')} label="from pairs" tone="blue" />
        </div>
        <DemoCallout>
          {touching ? (
            <p><strong>The moment of change.</strong> Two of the points have met. The surface has a cone point, and lines are running together in twos. A nudge either way makes it smooth again.</p>
          ) : surface.trouble.length ? (
            <p>{surface.trouble.slice(0, 2).map(troubleText).join(' ')}</p>
          ) : (
            <p>
              {config.pairs === 0 ? 'All six points are real, and so are all 27 lines.' : `With ${config.pairs === 1 ? 'one complex pair' : config.pairs === 2 ? 'two complex pairs' : 'three complex pairs'}, ${surface.real.length} lines are real. The other ${27 - surface.real.length} are still there, as ${(27 - surface.real.length) / 2} pairs of complex conjugate lines.`}{' '}
              A line survives if swapping each complex pair leaves it alone: {listing([`${by('a')} from points`, `${by('b')} from conics`, `${by('c')} from pairs`])}.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
