'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Gas, createGas, kineticEnergy, stepGas, temperatureOf } from '@/lib/thermo/gas';
import { addHeat, scaleVelocities, sharedTemperature } from '@/lib/thermo/kinetic';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { type Frame, drawBox, drawDiscs, useGasLoop, useVisible } from './shared';

/** The same temperature in a thimbleful and a bucketful, and what the same heat does to each. */

const RADIUS = 0.009;
const THIMBLE = 0.34;
const BUCKET = 1.6;
const T_TOP = 6;

function makeSim(nSmall: number, nLarge: number, temperature: number, seed: number) {
  return {
    small: createGas({ n: nSmall, width: THIMBLE, height: THIMBLE, radius: RADIUS, temperature, seed }),
    large: createGas({ n: nLarge, width: BUCKET, height: 1, radius: RADIUS, temperature, seed: seed + 1 }),
    poured: null as null | { count: number; expected: number; mixed: number; samples: number[] },
  };
}

/** A bucket holding both gases, the poured discs (kind 1) each with their old share of energy. */
function pour(small: Gas, large: Gas, seed: number): Gas {
  const n = small.n + large.n;
  const gas = createGas({ n, width: BUCKET, height: 1, radius: RADIUS, temperature: 1, seed });
  const tSmall = temperatureOf(small);
  const tLarge = temperatureOf(large);
  for (let i = 0; i < n; i++) gas.kind[i] = i >= large.n ? 1 : 0;
  for (const kind of [0, 1]) {
    const now = temperatureOf(gas, (i) => gas.kind[i] === kind);
    const factor = now > 0 ? Math.sqrt((kind === 1 ? tSmall : tLarge) / now) : 0;
    for (let i = 0; i < n; i++) {
      if (gas.kind[i] !== kind) continue;
      gas.vx[i] *= factor;
      gas.vy[i] *= factor;
    }
  }
  return gas;
}

function thermometer(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number): void {
  ctx.fillStyle = INK.panel;
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - 4, y, 8, h, 4);
  ctx.fill();
  ctx.stroke();
  const fill = clamp(t / T_TOP, 0, 1) * (h - 6);
  ctx.fillStyle = INK.hot;
  ctx.fillRect(x - 2, y + h - 3 - fill, 4, fill);
  ctx.beginPath();
  ctx.arc(x, y + h + 3, 7, 0, 2 * Math.PI);
  ctx.fill();
}

export function HeatPanel() {
  const [nSmall, setNSmall] = useState(12);
  const [nLarge, setNLarge] = useState(240);
  const [temperature, setTemperature] = useState(1.5);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const seed = useRef(31);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(nSmall, nLarge, temperature, seed.current);
  const s = ref.current;

  const step = (h: number) => {
    stepGas(s.large, h);
    if (s.poured) {
      const samples = s.poured.samples;
      samples.push(temperatureOf(s.large, (i) => s.large.kind[i] === 1));
      if (samples.length > 240) samples.shift();
    } else {
      stepGas(s.small, h);
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1);

  const rebuild = (a: number, b: number, t: number) => {
    seed.current += 2;
    ref.current = makeSim(a, b, t, seed.current);
    redraw();
  };
  const heat = (q: number) => {
    addHeat(s.small, q);
    addHeat(s.large, q);
    redraw();
  };
  const pourIn = () => {
    const expected = sharedTemperature(s.small.n, temperatureOf(s.small), s.large.n, temperatureOf(s.large));
    s.large = pour(s.small, s.large, seed.current + 50);
    s.poured = { count: s.small.n, expected, mixed: temperatureOf(s.small), samples: [] };
    setRunning(true);
    redraw();
  };

  const { small, large, poured } = s;
  const tSmall = temperatureOf(small);
  const tLarge = temperatureOf(large);
  const eSmall = kineticEnergy(small);
  const eLarge = kineticEnergy(large);
  const newcomers = poured && poured.samples.length > 0 ? poured.samples.reduce((a, b) => a + b, 0) / poured.samples.length : NaN;

  const sceneRef = useCanvas(
    (ctx, w, h) => {
      const apart = 0.18;
      const scale = Math.min((w - 70) / (THIMBLE + apart + BUCKET), h - 76);
      const left = (w - (THIMBLE + apart + BUCKET) * scale) / 2;
      const floor = h - 54;
      const a: Frame = { x: left, y: floor, scale };
      const b: Frame = { x: left + (THIMBLE + apart) * scale, y: floor, scale };
      drawBox(ctx, a, 0, THIMBLE, THIMBLE);
      drawBox(ctx, b, 0, BUCKET, 1);
      const reference = Math.sqrt(2 * 2);
      if (!poured) drawDiscs(ctx, small, a, reference);
      drawDiscs(ctx, large, b, reference, (i) => large.kind[i] === 1);
      thermometer(ctx, left - 18, floor - 90, 84, poured ? 0 : tSmall);
      thermometer(ctx, b.x + BUCKET * scale + 18, floor - 90, 84, tLarge);
      label(ctx, poured ? 'empty' : `T = ${fixed(tSmall, 2)}`, a.x, a.y - THIMBLE * scale - 12, INK.hot, 'left');
      label(ctx, `T = ${fixed(tLarge, 2)}`, b.x + BUCKET * scale, 12, INK.hot, 'right');
      // Energy bars on one scale.
      const full = Math.max(eLarge, 1);
      const span = w - 130;
      const bars: [string, number][] = [
        ['thimble', poured ? 0 : eSmall],
        ['bucket', eLarge],
      ];
      bars.forEach(([name, value], k) => {
        const y = h - 34 + k * 17;
        label(ctx, name, 8, y, INK.dim, 'left');
        ctx.fillStyle = INK.energy;
        ctx.fillRect(60, y - 5, Math.max(value > 0 ? 1 : 0, (span * value) / full), 10);
        label(ctx, `${sig(value, 3)}`, Math.min(w - 8, 66 + (span * value) / full), y, INK.energy, 'left');
      });
    },
    [tick, nSmall, nLarge, temperature],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[290px] w-full sm:h-[360px]"
          role="img"
          aria-label={`A thimble with ${nSmall} discs beside a bucket with ${nLarge}, each with a thermometer, and bars for their total energies.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => heat(30)} disabled={!!poured || tSmall > 24}>
            Give each the same heat (30)
          </ActionButton>
          <ActionButton onClick={() => scaleBoth(s, temperature, redraw)} disabled={!!poured}>
            Back to one temperature
          </ActionButton>
          <ActionButton onClick={pourIn} disabled={!!poured}>
            Pour the thimble into the bucket
          </ActionButton>
        </div>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05)} onReset={() => rebuild(nSmall, nLarge, temperature)} resetLabel="Start again" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Temperature of both, kT"
            value={temperature}
            displayValue={fixed(temperature, 2)}
            min={0.25}
            max={4}
            step={0.05}
            onValueChange={(v) => {
              setTemperature(v);
              rebuild(nSmall, nLarge, v);
            }}
            tone="rose"
          />
          <LabeledSlider
            label="Discs in the thimble"
            value={nSmall}
            min={4}
            max={40}
            onValueChange={(v) => {
              setNSmall(v);
              rebuild(v, nLarge, temperature);
            }}
          />
          <LabeledSlider
            label="Discs in the bucket"
            value={nLarge}
            min={80}
            max={360}
            step={10}
            onValueChange={(v) => {
              setNLarge(v);
              rebuild(nSmall, v, temperature);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={poured ? '—' : fixed(tSmall, 3)} label="temperature of the thimbleful" tone="rose" />
          <DemoStat value={fixed(tLarge, 3)} label={poured ? 'temperature of the bucket, newcomers included' : 'temperature of the bucketful'} tone="rose" />
          <DemoStat value={poured ? '0' : sig(eSmall, 4)} label="energy in the thimble" tone="orange" />
          <DemoStat value={sig(eLarge, 4)} label="energy in the bucket" tone="orange" />
          {poured && (
            <>
              <DemoStat value={fixed(poured.mixed, 2)} label="temperature of what was poured in" />
              <DemoStat value={Number.isFinite(newcomers) ? fixed(newcomers, 2) : '—'} label={`those ${poured.count} discs now, averaged over the last 2 time units`} />
              <DemoStat value={fixed(poured.expected, 3)} label="predicted from the energies" tone="teal" />
            </>
          )}
        </div>
        <DemoCallout>
          {poured ? (
            <>
              The newcomers (ringed) soon share out whatever extra energy they had, and the bucket’s temperature hardly
              changes. A spark from a sparkler is far hotter than a splash of hot tea and does much less harm, because there is
              hardly any of it.
            </>
          ) : (
            <>
              At the same temperature the two thermometers agree and the energies do not: the bucket holds{' '}
              {fixed(nLarge / nSmall, 0)} times as many discs. Give each the same heat and the thimbleful warms by 30/{nSmall} ={' '}
              {fixed(30 / nSmall, 2)}, the bucketful by only {fixed(30 / nLarge, 2)}. Temperature is energy per
              particle, and it is neither the total energy nor the heat put in.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.hot}>temperature</Key>
          <Key colour={INK.energy}>total energy</Key>
        </Legend>
        <DemoNote>
          Two separate gases with perfectly insulating walls. “Giving heat” speeds every disc up in the same proportion; heating through a wall would
          end in the same state. In a flat gas the heat capacity is k per disc, so the temperature rises by the heat divided by the number of discs
          (in a three-dimensional gas of single atoms it would be two-thirds of that). The thermometers read up to kT = {T_TOP}.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

function scaleBoth(s: { small: Gas; large: Gas }, temperature: number, redraw: () => void): void {
  for (const gas of [s.small, s.large]) scaleVelocities(gas, Math.sqrt(temperature / temperatureOf(gas)));
  redraw();
}
