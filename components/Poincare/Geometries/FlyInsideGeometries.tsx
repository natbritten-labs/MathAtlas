'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INRADIUS, cellTriangle, type Model } from '@/lib/poincare/geometries';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { RaymarchView, type FlightStats, type Quality } from './RaymarchView';

/**
 * Demo 1: fly inside the flat 3-torus, the Poincaré dodecahedral space (S³ tiled by the 120-cell) and
 * the {5,3,4} honeycomb of hyperbolic space. The view is raymarched live (RaymarchView); the readouts
 * come from lib/poincare/geometries.ts.
 */

const SPACES: { value: Model; label: string; tone: 'rose' | 'teal' | undefined }[] = [
  { value: 'flat', label: 'Flat: the 3-torus', tone: undefined },
  { value: 'spherical', label: 'Spherical: the dodecahedral space', tone: 'rose' },
  { value: 'hyperbolic', label: 'Hyperbolic: right-angled dodecahedra', tone: 'teal' },
];

const NAME: Record<Model, string> = { flat: 'flat (E³)', spherical: 'spherical (S³)', hyperbolic: 'hyperbolic (H³)' };

const WHAT: Record<Model, React.ReactNode> = {
  flat: (
    <>
      A cube room whose opposite walls are glued. Straight lines of sight leave through one wall and come back through the opposite one, so you see copies of the room in a
      straight grid, the same size all the way out, and copies of yourself two room widths away in six directions.
    </>
  ),
  spherical: (
    <>
      One dodecahedral room, its opposite faces glued with a tenth of a turn: Poincaré’s homology sphere. Its 120 copies fill the whole 3-sphere, three around every edge.
      Space curves back on itself: rooms shrink with distance more slowly than in flat space, and those more than a quarter of the way round the 3-sphere look bigger
      again.
    </>
  ),
  hyperbolic: (
    <>
      Dodecahedra with right-angled corners, which only fit in hyperbolic space: four meet around every edge and eight at every corner. The number of cells within a given
      distance grows exponentially, so the view fills with ever smaller rooms.
    </>
  ),
};

const NO_WEBGL: Record<Model, string> = {
  flat: 'In the flat 3-torus you would see a straight grid of identical cube rooms, edges glowing, a blue ball in each, repeating to the horizon.',
  spherical:
    'In the dodecahedral space you would see dodecahedral rooms packed three around each edge, a blue ball in each, filling the whole 3-sphere with 120 rooms; distant rooms shrink less than they would in flat space, because space curves back towards you.',
  hyperbolic:
    'In the hyperbolic honeycomb you would see right-angled dodecahedra, four around every edge, multiplying and shrinking rapidly into the distance.',
};

const UNIT: Record<Model, string> = { flat: 'room width = 2', spherical: 'curvature radius = 1', hyperbolic: 'curvature radius = 1' };

const fmt = (x: number, digits = 2) => (Number.isFinite(x) ? x.toFixed(digits) : '—');

export function FlyInsideGeometries() {
  const [model, setModel] = useState<Model>('hyperbolic');
  const [quality, setQuality] = useState<Quality>('medium');
  const [autoFly, setAutoFly] = useState(false);
  const [thrust, setThrust] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [stats, setStats] = useState<FlightStats>({ travelled: 0, crossed: 0 });
  const [lowered, setLowered] = useState(false);
  const [failed, setFailed] = useState(false);

  const triangle = useMemo(() => cellTriangle(model), [model]);
  const onSlow = useCallback(() => {
    setQuality((q) => (q === 'high' ? 'medium' : 'low'));
    setLowered(true);
  }, []);
  const onStats = useCallback((s: FlightStats) => setStats(s), []);
  const onFailed = useCallback((f: boolean) => setFailed(f), []);

  const hold = (direction: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      setThrust(direction);
    },
    onPointerUp: () => setThrust(0),
    onPointerCancel: () => setThrust(0),
    onPointerLeave: () => setThrust(0),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setThrust(direction);
      }
    },
    onKeyUp: () => setThrust(0),
    onBlur: () => setThrust(0),
  });

  const sum = triangle ? (triangle.angleSum * 180) / Math.PI : NaN;
  const holdClass =
    'inline-flex h-8 select-none items-center rounded-md bg-secondary px-3 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 active:bg-primary active:text-primary-foreground touch-none';

  return (
    <DemoFrame>
      <div className="relative border-b" style={{ background: INK.background }}>
        <RaymarchView
          model={model}
          quality={quality}
          autoFly={autoFly}
          thrust={thrust}
          resetKey={resetKey}
          onStats={onStats}
          onSlow={onSlow}
          onFailed={onFailed}
          failed={failed}
        />
        {failed && (
          <div className="flex h-[320px] flex-col justify-center gap-3 p-6 text-sm text-slate-200 sm:h-[440px]" role="note">
            <p className="font-semibold text-white">This view needs WebGL, which this browser could not start.</p>
            <p>{NO_WEBGL[model]}</p>
            <p className="text-slate-400">The numbers below still work: they come from the same geometry, computed without graphics.</p>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Space to fly through" value={model} onValueChange={setModel} options={SPACES} />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={holdClass} {...hold(1)} aria-label="Fly forward (hold)">
            Hold to fly forward
          </button>
          <button type="button" className={holdClass} {...hold(-1)} aria-label="Fly backward (hold)">
            Hold to back up
          </button>
          <ToggleButton pressed={autoFly} onPressedChange={setAutoFly}>
            Auto-fly
          </ToggleButton>
          <ActionButton onClick={() => setResetKey((k) => k + 1)}>Back to the start</ActionButton>
          <span className="ml-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            Quality
            <OptionGroup
              aria-label="Rendering quality"
              value={quality}
              onValueChange={(q) => {
                setQuality(q);
                setLowered(false);
              }}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'medium', label: 'Medium' },
                { value: 'high', label: 'High' },
              ]}
            />
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={NAME[model]} label="geometry" tone={model === 'spherical' ? 'rose' : model === 'hyperbolic' ? 'teal' : undefined} />
          <DemoStat value={fmt(stats.travelled)} label={`distance flown (${UNIT[model]})`} />
          <DemoStat value={String(stats.crossed)} label="walls flown through" />
          <DemoStat value={triangle ? `${fmt(sum, 1)}°` : '—'} label="angle sum of the triangle joining three neighbouring room centres" />
        </div>
        <DemoCallout tone={model === 'spherical' ? 'rose' : model === 'hyperbolic' ? 'teal' : undefined}>
          <span className="block">{WHAT[model]}</span>
          {triangle && (
            <span className="mt-1 block text-xs text-muted-foreground">
              Your room’s centre and the centres of two neighbouring rooms, across walls that meet, form a triangle with sides {fmt(triangle.sides[1], 3)},{' '}
              {fmt(triangle.sides[2], 3)} and {fmt(triangle.sides[0], 3)}. Its angles are {triangle.angles.map((a) => `${fmt((a * 180) / Math.PI, 1)}°`).join(', ')}:{' '}
              {model === 'flat' ? 'exactly 180° in all' : model === 'spherical' ? `${fmt(sum - 180, 1)}° more than 180°` : `${fmt(180 - sum, 1)}° less than 180°`}. The
              nearest copy of the room is {fmt(2 * INRADIUS[model], 3)} away.
            </span>
          )}
        </DemoCallout>
        {lowered && <DemoNote>The frame rate was low, so the quality was turned down. You can turn it back up.</DemoNote>}
        <Legend>
          <Key colour={model === 'flat' ? '#cbd5e1' : model === 'spherical' ? INK.spherical : INK.hyperbolic}>edges of the rooms</Key>
          <Key colour={INK.surface}>a ball at the centre of each room</Key>
          <Key colour={INK.loop}>a marker ball off-centre</Key>
        </Legend>
        <DemoNote>
          Drag the view to look around. With the view selected, W and S (or the up and down arrows) fly, A and D (or left and right) turn, and R and F look up and down.
          Every line of sight is a true geodesic of the space, traced live; when it reaches a wall it continues through the glued wall, which is all it takes to draw the
          copies. Low quality draws fewer pixels and shorter sight lines.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
