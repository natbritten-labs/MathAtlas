'use client';

import React, { useMemo, useRef, useState } from 'react';
import { alternatingSum, criticalPoints, handleName, implicitSurface, levelSet, triangulate, type MorseIndex, type SurfaceName } from '@/lib/poincare/morse';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { HandlesScene } from './HandlesScene';

/**
 * Cutting a surface into handles: slide the height c up a surface standing on end. Each time c passes a
 * critical point of the height a handle is attached (a disc at a minimum, a band at a saddle, a cap at a
 * maximum); the level set at c, its number of circles and the running count Σ(−1)^index are computed live.
 */

const HEIGHT = 400;
const SWEEP_SPEED = 0.45;
/** How far past a critical point Step stops, and how far either side the circles are counted. */
const PAST = 0.06;

const SURFACES: { value: SurfaceName; label: string }[] = [
  { value: 'sphere', label: 'Sphere' },
  { value: 'torus', label: 'Torus' },
  { value: 'genus2', label: 'Two holes' },
];

const SHORT: Record<MorseIndex, string> = { 0: 'disc', 1: 'band', 2: 'cap' };
const circles = (k: number) => `${k} ${k === 1 ? 'circle' : 'circles'}`;

export function CuttingIntoHandles() {
  const [name, setName] = useState<SurfaceName>('torus');
  const [c, setC] = useState(0);
  const [running, setRunning] = useState(false);
  const cRef = useRef(c);
  cRef.current = c;

  const surface = useMemo(() => implicitSurface(name), [name]);
  const critical = useMemo(() => criticalPoints(surface), [surface]);
  const mesh = useMemo(() => triangulate(surface, 44), [surface]);
  const around = useMemo(
    () => critical.map((p) => [levelSet(surface, p.z - PAST).components, levelSet(surface, p.z + PAST).components] as const),
    [surface, critical],
  );
  const level = useMemo(() => levelSet(surface, c), [surface, c]);

  const [zMin, zMax] = surface.bounds[2];
  const passed = critical.filter((p) => p.z <= c);
  const last = passed.length - 1;
  const lastPoint = last >= 0 ? critical[last] : null;
  const sum = alternatingSum(passed);
  const chi = alternatingSum(critical);

  useAnimationLoop((dt) => {
    const next = Math.min(zMax, cRef.current + SWEEP_SPEED * dt);
    cRef.current = next;
    setC(next);
    if (next >= zMax) setRunning(false);
  }, running);

  const changeSurface = (s: SurfaceName) => {
    setName(s);
    setRunning(false);
    const b = implicitSurface(s).bounds[2];
    setC((v) => Math.max(b[0], Math.min(b[1], v)));
  };
  const reset = () => {
    setRunning(false);
    setC(zMin);
  };
  const step = () => {
    setRunning(false);
    const next = critical.find((p) => p.z > c + 1e-9);
    setC(next ? Math.min(zMax, next.z + PAST) : zMax);
  };
  const toggle = () => {
    if (c >= zMax - 1e-9) setC(zMin);
    setRunning((r) => !r);
  };

  let message: string;
  if (!lastPoint) {
    message = 'The cut is below the surface: nothing yet. Raise the height, or press Play.';
  } else {
    const [from, to] = around[last];
    const what = handleName(lastPoint.index);
    const change = `the slice went from ${circles(from)} to ${circles(to)}`;
    if (lastPoint.index === 0) message = `Past the lowest point the surface begins as ${what}: a little bowl, and ${change}.`;
    else if (lastPoint.index === 1)
      message = `At a saddle, ${what} is glued on along two short arcs of the rim: ${change}. Bands are what make holes.`;
    else if (last === critical.length - 1)
      message = `${what.charAt(0).toUpperCase()}${what.slice(1)} closes the surface off. Every critical point has been passed, and Σ(−1)^index = ${String(sum).replace('-', '−')}, the Euler characteristic χ of the ${name === 'genus2' ? 'two-holed surface' : name}.`;
    else message = `Past a maximum, ${what} is attached and ${change}.`;
  }

  return (
    <DemoFrame>
      <div className="relative">
        <HandlesScene
          mesh={mesh}
          critical={critical}
          level={level}
          c={c}
          last={last}
          lastName={lastPoint ? SHORT[lastPoint.index] : ''}
          canvasHeight={HEIGHT}
        />
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">Drag to turn; solid below the cut</div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Surface" options={SURFACES} value={name} onValueChange={changeSurface} />
        </div>
        <LabeledSlider
          label="Cutting height c"
          value={c}
          min={zMin}
          max={zMax}
          step={0.01}
          displayValue={c.toFixed(2).replace('-', '−')}
          onValueChange={(v) => {
            setRunning(false);
            setC(v);
          }}
        />
        <SimButtons running={running} onToggle={toggle} onStep={step} onReset={reset} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={level.components} label="circles in the slice at height c" />
          <DemoStat value={lastPoint ? `${lastPoint.index} (${SHORT[lastPoint.index]})` : '—'} label="index of the last critical point passed" />
          <DemoStat value={`${passed.length} of ${critical.length}`} label="critical points passed" />
          <DemoStat
            value={String(sum).replace('-', '−')}
            label={last === critical.length - 1 ? 'Σ(−1)^index = χ' : 'running Σ(−1)^index'}
            tone={last === critical.length - 1 ? 'emerald' : undefined}
          />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.surface}>surface below the cut</Key>
          <Key colour={INK.cut}>the slice at height c</Key>
          <Key colour={INK.handle}>critical points; the newest handle</Key>
        </Legend>
        <DemoNote>
          Height is the vertical coordinate. Critical points, where the surface is level, are found by Newton’s method and classified by the curvature of the surface
          there: index 0 at a minimum, 1 at a saddle, 2 at a maximum. Counting minima and maxima as +1 and saddles as −1 always gives χ = 2 − 2 × (number of holes): here{' '}
          {String(chi).replace('-', '−')}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
