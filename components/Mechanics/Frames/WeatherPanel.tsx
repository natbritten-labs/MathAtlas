'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { OMEGA_EARTH, balancedWind, coriolisParameter, sidewaysPush, stepAir, swirlAndInflow } from '@/lib/mechanics/frames';
import { makeRng } from '@/lib/mechanics/numerics';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, arcArrow, dashed, ring, useSimulation } from '../Rotation/shared';
import { ObserverTable, polyline } from './shared';

/**
 * Parcels of air pulled towards a low-pressure centre on a turning plane with
 * friction, each stepped separately with RK4 (two minutes of weather a step).
 * Air that reaches the centre, where in reality it would rise, is put back
 * at the edge.
 */

const LATITUDE = 45 * DEG;
const LOW = { depth: 2500, size: 3e5 }; // a 30 hPa deficit, divided by 1.2 kg/m³
const EXTENT = 8.4e5; // m
const EYE = 4e4; // m
const COUNT = 230;
const H = 120; // s of weather per step
const RATE = 5400; // s of weather per second
const PROBE = 3e5; // m

type Hemisphere = 'north' | 'south';
const HEMISPHERES: { value: Hemisphere; label: string }[] = [
  { value: 'north', label: 'Northern hemisphere' },
  { value: 'south', label: 'Southern hemisphere' },
];

interface Parcel {
  y: number[];
  trail: [number, number][];
  mine: boolean;
  /** When it is taken away and replaced, s. */
  until: number;
}

interface Sky {
  parcels: Parcel[];
  t: number;
  steps: number;
  rng: ReturnType<typeof makeRng>;
}

function parcel(rng: Sky['rng'], inner: number, outer: number, now: number): Parcel {
  const r = Math.sqrt(inner * inner + (outer * outer - inner * inner) * rng.uniform());
  const a = 2 * Math.PI * rng.uniform();
  return { y: [r * Math.cos(a), r * Math.sin(a), 0, 0], trail: [], mine: false, until: now + 3600 * (5 + 20 * rng.uniform()) };
}

function fresh(): Sky {
  const rng = makeRng(7);
  return { parcels: Array.from({ length: COUNT }, () => parcel(rng, 2.5e5, 8e5, 0)), t: 0, steps: 0, rng };
}

const WIND = 10; // m/s
const SINK = { width: 0.3, speed: 0.1 };
const STORM = { width: 5e5, speed: WIND };

export function WeatherPanel() {
  const [hemisphere, setHemisphere] = useState<Hemisphere>('north');
  const [rotation, setRotation] = useState(1);
  const [drag, setDrag] = useState(5e-5);
  const [trails, setTrails] = useState(true);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const sky = useRef<Sky | null>(null);
  if (sky.current === null) sky.current = fresh();

  const f = coriolisParameter(hemisphere === 'north' ? LATITUDE : -LATITUDE, rotation * OMEGA_EARTH);

  const { tick, advance, redraw } = useSimulation(
    () => {
      const s = sky.current!;
      s.t += H;
      const sample = ++s.steps % 4 === 0;
      for (let i = 0; i < s.parcels.length; i++) {
        const p = s.parcels[i];
        p.y = stepAir(p.y, LOW, f, drag, H);
        const r = Math.hypot(p.y[0], p.y[1]);
        if (r < EYE || r > 9.5e5 || s.t > p.until) {
          if (p.mine) {
            s.parcels.splice(i--, 1);
          } else s.parcels[i] = parcel(s.rng, 4.5e5, 8e5, s.t);
          continue;
        }
        if (sample) {
          p.trail.push([p.y[0], p.y[1]]);
          if (p.trail.length > (p.mine ? 60 : 14)) p.trail.shift();
        }
      }
    },
    running,
    slow ? 0.25 : 1,
    H / RATE,
  );

  const s = sky.current;
  let swirl = 0;
  let inflow = 0;
  let seen = 0;
  for (const p of s.parcels) {
    const r = Math.hypot(p.y[0], p.y[1]);
    if (r < PROBE - 6e4 || r > PROBE + 6e4) continue;
    const part = swirlAndInflow(p.y);
    swirl += part.swirl;
    inflow += part.inflow;
    seen++;
  }
  swirl = seen ? swirl / seen : NaN;
  inflow = seen ? inflow / seen : NaN;
  const balanced = balancedWind(LOW, PROBE, f);
  const way = rotation === 0 || Math.abs(swirl) < 0.5 || !seen ? 'none' : swirl > 0 ? 'anticlockwise' : 'clockwise';

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const k = Math.min(width, height) / (2 * EXTENT);
      const cx = width / 2;
      const cy = height / 2;
      for (let r = 1; r <= 8; r++) ring(ctx, cx, cy, r * 1e5 * k, 'rgba(34, 211, 238, 0.16)', r % 2 ? 0.8 : 1.4);
      ring(ctx, cx, cy, PROBE * k, INK.exact, 1, [4, 6]);
      for (const p of s.parcels) {
        const x = cx + p.y[0] * k;
        const y = cy - p.y[1] * k;
        const colour = p.mine ? INK.other : INK.velocity;
        if (trails && p.trail.length > 1) {
          ctx.globalAlpha = p.mine ? 0.75 : 0.4;
          polyline(ctx, [...p.trail.map(([a, b]): [number, number] => [cx + a * k, cy - b * k]), [x, y]], colour, p.mine ? 1.8 : 1.1);
          ctx.globalAlpha = 1;
        }
        disc(ctx, x, y, p.mine ? 3 : 2, p.mine ? INK.other : INK.body);
      }
      label(ctx, 'L', cx, cy, INK.potential, 'center', 'bold 20px ui-sans-serif, system-ui, sans-serif');
      if (rotation > 0) arcArrow(ctx, 34, height - 38, 18, 0.3, hemisphere === 'north' ? 4.6 : -4.6, INK.momentum, 2);
      label(ctx, rotation > 0 ? 'the ground turns' : 'no rotation', 10, height - 10, INK.dim);
      label(ctx, 'from above; drag or tap to let go of some air', 10, 14, INK.dim);
      label(ctx, `${fixed(s.t / 3600, 0)} h`, width - 10, 14, INK.dim, 'right');
      const bar = 2e5 * k;
      dashed(ctx, width - 12 - bar, height - 22, width - 12, height - 22, INK.text, 2, []);
      label(ctx, '200 km', width - 12, height - 10, INK.dim, 'right');
    },
    [tick, trails, rotation, hemisphere],
  );

  const painting = useRef(false);
  const puff = (e: React.PointerEvent<HTMLCanvasElement>, n: number) => {
    const [x, y] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const k = Math.min(w, h) / (2 * EXTENT);
    const at = sky.current!;
    for (let i = 0; i < n; i++) {
      const px = (x - w / 2) / k + 2.2e4 * at.rng.gaussian();
      const py = (h / 2 - y) / k + 2.2e4 * at.rng.gaussian();
      if (Math.hypot(px, py) > 9e5) continue;
      at.parcels.push({ y: [px, py, 0, 0], trail: [], mine: true, until: at.t + 48 * 3600 });
    }
    if (at.parcels.length > COUNT + 80) at.parcels.splice(COUNT, at.parcels.length - COUNT - 80);
    redraw();
  };

  const real = coriolisParameter(LATITUDE);
  const sinkTime = SINK.width / SINK.speed;
  const stormTime = STORM.width / STORM.speed;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[400px] w-full cursor-crosshair touch-none"
          role="img"
          aria-label={`Air flowing towards a low-pressure centre on a plane ${rotation === 0 ? 'that is not turning: it goes straight in' : `turning as in the ${hemisphere}ern hemisphere: it circles ${way}`}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            painting.current = true;
            puff(e, 10);
          }}
          onPointerMove={(e) => painting.current && puff(e, 1)}
          onPointerUp={() => (painting.current = false)}
          onPointerCancel={() => (painting.current = false)}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(slow ? 0.4 : 0.1)}
          onReset={() => {
            sky.current = fresh();
            setRunning(true);
            redraw();
          }}
          resetLabel="Start from calm"
          slow={slow}
          onSlow={setSlow}
        >
          <ToggleButton pressed={trails} onPressedChange={setTrails} tone="blue">
            Trails
          </ToggleButton>
        </SimButtons>
        <OptionGroup
          options={HEMISPHERES}
          value={hemisphere}
          onValueChange={(v) => {
            setHemisphere(v);
            sky.current = fresh();
            redraw();
          }}
          aria-label="Hemisphere"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Rotation of the Earth"
            value={rotation}
            displayValue={rotation === 0 ? 'off' : `${fixed(rotation, 1)} × the real rate`}
            min={0}
            max={2}
            step={0.1}
            onValueChange={setRotation}
          />
          <LabeledSlider
            label="Friction with the ground"
            value={drag * 1e5}
            displayValue={`slows free air by 1/e in ${fixed(1 / drag / 3600, 1)} h`}
            min={2}
            max={10}
            step={0.5}
            onValueChange={(v) => setDrag(v * 1e-5)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(Math.abs(swirl), 1)} m/s`} label={`wind round the centre, 300 km out${way === 'none' ? '' : `: ${way}`}`} tone="blue" />
          <DemoStat value={`${fixed(inflow, 1)} m/s`} label="wind towards the centre, 300 km out" tone="blue" />
          <DemoStat value={rotation === 0 ? '0.0 m/s' : `${fixed(balanced, 1)} m/s`} label={rotation === 0 ? 'predicted swirl of air that started from rest' : 'frictionless balanced wind there, for comparison'} tone="teal" />
          <DemoStat value={`${sig(real * WIND, 3)} m/s²`} label={`Coriolis acceleration of a ${WIND} m/s wind at 45° on the real Earth`} tone="rose" />
        </div>
        <DemoCallout>
          {rotation === 0 ? (
            <>With the rotation off, the air falls straight into the low, overshoots and sloshes about. There is no swirl at all.</>
          ) : (
            <>
              The pressure pulls the air straight in; the Coriolis effect turns it to its {hemisphere === 'north' ? 'right' : 'left'} on the way, and it ends up
              circling {hemisphere === 'north' ? 'anticlockwise' : 'clockwise'}, working its way inward only as fast as friction lets it. That is one reason a storm lasts for days instead
              of filling up in hours.
            </>
          )}
        </DemoCallout>
        <ObserverTable
          head={['storm', 'sink']}
          rows={[
            { name: 'size', cells: ['500 km', '30 cm'] },
            { name: 'speed of the flow', cells: [`${STORM.speed} m/s`, '10 cm/s'] },
            { name: 'time to cross', cells: [`${fixed(stormTime / 3600, 1)} h`, `${fixed(sinkTime, 0)} s`] },
            { name: 'angle the Coriolis effect turns it through meanwhile', cells: [`${fixed((real * stormTime) / DEG, 0)}°`, `${fixed((real * sinkTime) / DEG, 3)}°`] },
            { name: 'sideways push while crossing', cells: ['larger than the storm', `${fixed(sidewaysPush(SINK.speed, sinkTime, LATITUDE) * 1e6, 0)} millionths of a metre`] },
          ]}
        />
        <p className="text-sm text-muted-foreground">
          So the Earth’s rotation does not decide which way a sink or a bathtub drains, in either hemisphere. Over those few seconds its push moves the water by less than the
          width of a hair. The swirl you see is set by the shape of the basin and by motion left over from filling it.
        </p>
        <Legend>
          <Key colour={INK.body}>parcels of air</Key>
          <Key colour={INK.velocity}>where they have been</Key>
          <Key colour={INK.other}>air you let go</Key>
          <Key colour={INK.potential}>rings 100 km apart round the low</Key>
        </Legend>
        <DemoNote>
          One second is an hour and a half of weather at latitude 45°, on a flat plane turning with the vertical part of the Earth’s rotation; the low is 30 hectopascals deep and does not fill.
          Idealised: each parcel of air moves on its own, friction is proportional to speed, and air that reaches the middle (where it would rise) is replaced by fresh air farther out, as a little of the rest is from time to time. Real storms are three-dimensional and driven by heat.
        </DemoNote>
      </DemoControls>
    </>
  );
}
