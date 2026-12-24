'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, formatComplex, type Complex } from '@/lib/complex/arithmetic';
import { DemoCallout, INK, Key, Legend } from '../shared/kit';
import { useEscapePicture } from '../shared/useRaster';

const VIEW = { re: 0, im: 0, half: 1.75 };
const PRESETS: readonly { name: string; c: Complex; z: Complex }[] = [
  { name: 'Spiral in', c: cx(-0.5, 0.5), z: cx(1, -0.2) },
  { name: 'Three in turn', c: cx(-0.1226, 0.7449), z: cx(0.5, 0.1) },
  { name: 'Only squaring', c: cx(0, 0), z: cx(0.98, 0.15) },
  { name: 'Slow escape', c: cx(0.27, 0), z: cx(0, 0) },
];

/** One starting point under z → z² + c, followed step by step. */
export function FollowAPoint() {
  const [c, setC] = useState(PRESETS[0].c);
  const [z, setZ] = useState(PRESETS[0].z);
  const [n, setN] = useState(24);
  const [fates, setFates] = useState(false);
  const picture = useEscapePicture(c, VIEW, { aspect: 1.25, width: 640, steps: 300 });

  const orbit = useMemo(() => {
    const out = [z];
    for (let k = 0; k < 1000; k++) {
      const w = out[k];
      out.push(cx(w.re * w.re - w.im * w.im + c.re, 2 * w.re * w.im + c.im));
      if (Math.hypot(out[k + 1].re, out[k + 1].im) > 1e6) break;
    }
    return out;
  }, [z, c]);
  const away = orbit.findIndex((w) => Math.hypot(w.re, w.im) > Math.max(2, Math.hypot(c.re, c.im)));
  const last = orbit[orbit.length - 1];
  const period = useMemo(() => {
    if (away >= 0) return 0;
    for (let p = 1; p <= 40; p++) {
      const w = orbit[orbit.length - 1 - p];
      if (Math.hypot(w.re - last.re, w.im - last.im) < 1e-4) return p;
    }
    return -1;
  }, [orbit, last, away]);

  const overlay = useCallback((pen: Pen) => {
    const shown = orbit.slice(0, n + 1);
    pen.line(shown, 'rgba(56, 189, 248, 0.75)', { width: 1.5, halo: fates });
    shown.forEach((w, k) => k && pen.dot(w, INK.other, k === shown.length - 1 ? 5 : 3));
  }, [orbit, n, fates]);

  const now = orbit[Math.min(n, orbit.length - 1)];
  return (
    <DemoFrame>
      <Plane
        view={VIEW}
        backdrop={fates ? picture : null}
        overlay={overlay}
        aspect={1.25}
        label="Orbit of a starting point under squaring and adding c"
        handles={[
          { id: 'z', label: 'the starting point', z, onMove: setZ, colour: INK.other, tag: 'z' },
          { id: 'c', label: 'the number c', z: c, onMove: setC, colour: INK.point, tag: 'c' },
        ]}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.other} dot>start z and the points after it</Key>
          <Key colour={INK.point} dot>c, added at every step</Key>
        </Legend>
        <LabeledSlider label="Steps taken" value={n} min={0} max={60} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => (setC(p.c), setZ(p.z))}>
              {p.name}
            </ActionButton>
          ))}
          <ToggleButton pressed={fates} onPressedChange={setFates}>Colour every start by its fate</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Math.hypot(now.re, now.im) < 1e4 ? formatComplex(now, 3) : 'far away'} label={`where it is after ${Math.min(n, orbit.length - 1)} steps`} tone="blue" />
          <DemoStat value={away >= 0 ? `step ${away}` : period > 0 ? (period === 1 ? 'one point' : `cycle of ${period}`) : 'not settled'} label={away >= 0 ? 'when it escapes' : 'where it ends up, watched for 1,000 steps'} />
        </div>
        <DemoCallout>
          {away >= 0
            ? 'This start gets away: it has passed the distance from which nothing returns. Drag it inwards until it is held.'
            : period === 1
              ? 'This start is drawn in to one point, and so are its neighbours. Move it outwards a little at a time: there is a line where its fate changes at once.'
              : period > 1
                ? `This start ends up hopping between ${period} points for ever. Different starts arrive at different times, but at the same ${period} points.`
                : 'This start has not escaped, and it has not settled either. Watch how irregularly it moves.'}{' '}
          {fates ? 'The colours give the number of steps each start takes to get away. The dark region never did in 300, and its edge is the Julia set.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
