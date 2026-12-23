'use client';

import React, { useMemo, useState } from 'react';
import { formatComplex } from '@/lib/complex/arithmetic';
import { singularities } from '@/lib/complex/series';
import { findSpecialPoints } from '@/lib/complex/find';
import type { View } from '@/lib/complex/portrait';
import { boxOf, DemoCallout, DemoControls, DemoFrame, DemoNote, FormulaInput, PortraitKey, tidyZero, useFormula, useSettled } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Type anything, pan and zoom, and have its zeros and poles found by counting turns. */

const HOME: View = { re: 0, im: 0, half: 3 };
const PRESETS = [
  { label: '(z² − 1)/(z² + 1)', value: '(z^2 - 1)/(z^2 + 1)' },
  { label: 'z³ − 1', value: 'z^3 - 1' },
  { label: 'sin z', value: 'sin(z)' },
  { label: 'tan z', value: 'tan(z)' },
  { label: '(z − 1)²(z + 1)/z³', value: '(z-1)^2*(z+1)/z^3' },
  { label: 'Γ(z)', value: 'gamma(z)' },
  { label: 'z·conj(z) − 1', value: 'z*conj(z) - 1' },
];

export function PortraitStudio() {
  const [f, setF] = useFormula('(z^2 - 1)/(z^2 + 1)');
  const [view, setView] = useState(HOME);
  const [contours, setContours] = useState(true);
  const settled = useSettled(view, 220);
  const settledF = useSettled(f, 120);
  const points = useMemo(
    () => (settledF.analytic ? findSpecialPoints(settledF, boxOf(settled)) : []),
    [settledF, settled],
  );
  const wild = useMemo(() => singularities(settledF, boxOf(settled)).find((s) => s.kind === 'essential' || s.kind === 'crowded'), [settledF, settled]);
  const zeros = points.filter((p) => p.order > 0);
  const poles = points.filter((p) => p.order < 0);
  const list = (ps: typeof points) => ps.slice(0, 8).map((p) => `${formatComplex(tidyZero(p.z, 1e-6), 3)}${Math.abs(p.order) > 1 ? ` (order ${Math.abs(p.order)})` : ''}`).join(',  ') + (ps.length > 8 ? `, and ${ps.length - 8} more` : '');
  const high = points.find((p) => Math.abs(p.order) > 1);
  return (
    <DemoFrame>
      <div className="mx-auto max-w-2xl p-3 sm:p-4">
        <Plane
          view={view}
          onView={setView}
          home={HOME}
          paint={f}
          contours={contours}
          label={`Phase portrait of ${f.text}`}
          caption="Drag with a mouse, pinch with two fingers, or use the arrow, + and − keys."
          overlay={(pen) => {
            if (settledF !== f) return;
            for (const p of points) {
              const n = Math.abs(p.order);
              if (p.order > 0) pen.dot(p.z, INK.white, 4.5);
              else {
                pen.dot(p.z, INK.background, 5.5);
                pen.dot(p.z, INK.background, 2);
              }
              if (n > 1) pen.text(p.z, `×${n}`, INK.white, { dx: 9, dy: -6 });
            }
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <PortraitKey contours={contours} onContours={setContours} />
        <div className="space-y-1 text-sm">
          <p><strong>Zeros in view</strong> (white dots): <span className="font-mono text-xs">{f.analytic ? list(zeros) || 'none' : 'not searched for'}</span></p>
          <p><strong>Poles in view</strong> (dark dots): <span className="font-mono text-xs">{f.analytic ? list(poles) || 'none' : 'not searched for'}</span></p>
        </div>
        <DemoCallout>
          {!f.analytic
            ? 'This formula uses conj, Re, Im, arg or |z|, so it is not analytic. Its picture can do things no analytic function’s can: whole curves of zeros, or colours that stop dead without a point where they meet.'
            : wild
              ? `At ${formatComplex(tidyZero(wild.z, 1e-6), 2)} there is a singularity that is neither a zero nor a pole. ${wild.kind === 'essential' ? 'Every colour crowds into it again and again, however far you zoom in.' : 'Others crowd towards it without end.'}`
            : high
              ? `The ${high.order > 0 ? 'zero' : 'pole'} at ${formatComplex(tidyZero(high.z, 1e-6), 2)} has order ${Math.abs(high.order)}: go round it once and every colour passes ${Math.abs(high.order)} times.`
              : points.length
                ? 'Every zero and pole here has order one, so each colour meets it once. Round a zero the colours run one way, round a pole the other.'
                : 'No zeros or poles in this window. Zoom out, or try another formula.'}
        </DemoCallout>
        <DemoNote>
          Write * or nothing for multiplication, ^ for powers, and any of i, π, e, exp, log, sqrt, sin, cos, tan, sinh, cosh, gamma, conj, Re, Im and |z|. The dots are not looked up. The window is cut into cells, the turns of f(z) round each are counted, and the cells that turn are refined.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
