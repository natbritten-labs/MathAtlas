'use client';

import React, { useDeferredValue, useMemo } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { coefficient, degree, homogenize } from '@/lib/algebraic-geometry/poly';
import { affineCoefficients, affineLine, concurrency, huntLines, MONO4, skewness } from '@/lib/algebraic-geometry/cubicSurface';
import { qnum } from '@/lib/algebraic-geometry/rational';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import { DemoCallout, Examples, PolyInput, usePoly } from '../shared/kit';
import type { SceneLine } from '../shared/surfaceRenderer';
import { SurfaceView } from '../shared/SurfaceView';
import { CUBIC_SHAPE } from './TwentySevenLinesExplorer';

const TRY = [
  { name: 'Fermat', value: 'x^3 + y^3 + z^3 - 1' },
  { name: 'Clebsch', value: 'x^3 + y^3 + z^3 + 1 - (x+y+z+1)^3' },
  { name: '15 real', value: 'x^3 - 3xy^2 + z^3 - 2z + 1/3 + x' },
  { name: 'Cayley, with cones', value: '4(x^2+y^2+z^2) + 16xyz - 1' },
  { name: 'A cone', value: 'x^3 + y^3 - z^3' },
  { name: 'Yours to bend', value: 'x^3 + 2y^3 - z^3 + xyz - 3x + y - 1/2' },
];

export function LineHunter() {
  const eq = usePoly(TRY[2].value, 'xyz', { maxDegree: 3, check: (p) => (degree(p) !== 3 ? 'The equation needs degree 3 for this one.' : null) });
  const poly = useDeferredValue(eq.poly);
  const form = useMemo(() => {
    const h = homogenize(poly, 3);
    return MONO4.map((e) => qnum(coefficient(h, e)));
  }, [poly]);
  const hunt = useMemo(() => huntLines(form), [form]);
  const real = hunt.lines.filter((l) => l.real);
  const eckardt = useMemo(() => {
    if (!hunt.smooth) return 0;
    let n = 0;
    const L = hunt.lines.map((l) => l.line);
    const meet = L.map((a, i) => L.map((b, j) => i !== j && skewness(a, b) < 1e-6));
    for (let i = 0; i < 27; i++) for (let j = i + 1; j < 27; j++) if (meet[i][j]) for (let k = j + 1; k < 27; k++) if (meet[i][k] && meet[j][k] && concurrency(L[i], L[j], L[k]).gap < 1e-6) n++;
    return n;
  }, [hunt]);
  const scene = useMemo(() => {
    const lines = real.flatMap(({ line, copies }, i) => {
      const l = affineLine(line);
      return l ? [{ ...l, ink: copies > 1 ? [1, 0.12, 0.2] : i % 3 === 0 ? [0.06, 0.62, 0.3] : i % 3 === 1 ? [0.95, 0.5, 0.03] : [0.05, 0.48, 0.92], thick: copies > 1 ? 1.5 : 1.1 } as SceneLine] : [];
    });
    return { shape: CUBIC_SHAPE, coefficients: affineCoefficients(form), radius: 3, look: VIOLET_LOOK, lines };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, hunt]);
  const atInfinity = real.length - scene.lines.length;
  return (
    <DemoFrame>
      <SurfaceView scene={scene} label={`The cubic surface typed below, with ${real.length} real lines.`} />
      <DemoControls>
        <PolyInput state={eq} label="Equation of a cubic surface in x, y and z" />
        <Examples items={TRY} onPick={eq.setText} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={hunt.smooth || hunt.counted ? hunt.lines.length : '—'} label="different lines found, complex ones included" />
          <DemoStat value={real.length} label={atInfinity > 0 ? `real, ${atInfinity} of them at infinity` : 'real'} />
          <DemoStat value={hunt.smooth ? eckardt : '—'} label="places where three lines meet, complex ones included" />
        </div>
        <DemoCallout>
          {hunt.smooth ? (
            <p>
              <strong>27 again.</strong> The search starts from a surface whose lines are known and changes its equation into yours, keeping hold of every line on the way. {real.length === 27 ? 'All of them ended up real.' : `${real.length} ended up real and ${27 - real.length} complex.`} On a smooth real cubic, 3, 7, 15 and 27 are the only possible numbers of real lines.
            </p>
          ) : hunt.lines.length === 27 ? (
            <p><strong>Not a smooth cubic.</strong> The search ended on 27 lines, but they do not cross as they should: on a smooth cubic each line meets exactly ten others. A surface like this one, perhaps a plane and something else together, holds infinitely many lines.</p>
          ) : !hunt.counted ? (
            <p><strong>Not a smooth cubic.</strong> Many of the 27 lines are running together, too slowly to be counted. That happens when a surface has a bad singular point, perhaps at infinity, or holds infinitely many lines.</p>
          ) : hunt.lost > 6 ? (
            <p><strong>Not a smooth cubic.</strong> {hunt.lost} of the 27 lines never settled, which happens when a surface holds infinitely many lines, as a cone does, or has a bad singular point.</p>
          ) : (
            <p><strong>Not a smooth cubic.</strong> The 27 lines have run together into {hunt.lines.length}, so this surface has a singular point, perhaps a complex one or one at infinity. A few such surfaces hold infinitely many lines, more than any list can show. Lines that swallowed others are drawn in red.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
