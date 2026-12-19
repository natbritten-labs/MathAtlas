'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Flow2D, randomVorticity, rescaled } from '@/lib/navier-stokes/flow2d';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * The scaling symmetry tested on the solver: one flow, and a copy at half the size whose speed and
 * clock the reader chooses. Only twice the speed and four times the pace keeps the two in step.
 */

const LAMBDA = 2;
const NU = 0.03;
type Speed = '1' | '2' | '4';
type Clock = '2' | '4' | '8';

interface Pair {
  a: Flow2D;
  b: Flow2D;
  record: [number, number][];
}

/** b = s·a(2x): half the size, s times the speed. */
function build(n: number, speed: number): Pair {
  const a = new Flow2D({ n, nu: NU, dtMax: 0.04 });
  a.setVorticity(randomVorticity(n, 21, 2, 0.8));
  const b = rescaled(a, LAMBDA);
  if (speed !== LAMBDA) {
    const { u, v } = b.velocity();
    b.setVelocity(
      u.map((x) => (x * speed) / LAMBDA),
      v.map((x) => (x * speed) / LAMBDA),
    );
  }
  return { a, b, record: [[0, 0]] };
}

/** Relative size of b/s − a(2x), compared at the shared grid points. */
function mismatch(p: Pair, speed: number): number {
  const n = p.a.n;
  const A = p.a.velocity();
  const B = p.b.velocity();
  let d = 0;
  let s = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const j = ((y * LAMBDA) % n) * n + ((x * LAMBDA) % n);
      const i = y * n + x;
      d += (B.u[i] / speed - A.u[j]) ** 2 + (B.v[i] / speed - A.v[j]) ** 2;
      s += A.u[j] ** 2 + A.v[j] ** 2;
    }
  return Math.sqrt(d / Math.max(1e-300, s));
}

export function ScalingSymmetry({ grid = 64, until = 4 }: { grid?: number; until?: number }) {
  const [speed, setSpeed] = useState<Speed>('2');
  const [clock, setClock] = useState<Clock>('4');
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const pair = useMemo(() => {
    void version;
    return build(grid, Number(speed));
  }, [grid, speed, version]);
  const clockRef = useRef(4);
  clockRef.current = Number(clock);
  const advance = useCallback(() => {
    if (pair.a.t >= until || pair.a.broken || pair.b.broken) return false;
    const dt = pair.a.step();
    pair.b.advance(dt / clockRef.current, 50);
    const last = pair.record[pair.record.length - 1];
    if (pair.a.t - last[0] >= until / 80) pair.record.push([pair.a.t, mismatch(pair, Number(speed))]);
    return dt > 0;
  }, [pair, speed, until]);
  const tick = useStepper(box, running, advance, 9);
  const restart = () => setVersion((k) => k + 1);
  const err = pair.record[pair.record.length - 1][1];
  const right = speed === '2' && clock === '4';
  const wA = pair.a.vorticity();
  const wB = pair.b.vorticity();

  let callout: string;
  if (right)
    callout = `Half the size, twice the speed, four times the pace: the small copy does exactly what the large flow does, four times as fast. ${err < 1e-9 ? 'They agree to rounding error.' : `They differ by ${fmt(100 * err, 2)}%, the limit of this grid’s resolution.`} If the first is a solution, so is the second, and you could shrink it again.`;
  else if (speed !== '2' && clock === '4')
    callout = `The copy runs at ${speed === '1' ? 'the same speed' : 'four times the speed'}, so advection moves it ${speed === '1' ? 'too slowly' : 'too quickly'} compared with the rate at which viscosity smooths it. Its Reynolds number is ${speed === '1' ? 'half' : 'twice'} the original’s, and the two flows drift apart: they now differ by ${fmt(100 * err, 2)}%.`;
  else
    callout = `The clock is wrong. Features half the size are smoothed by viscosity four times as fast, so only a clock running four times as fast can keep step. The two pictures now differ by ${fmt(100 * err, 2)}%.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <div>
          <p className="mb-1 text-xs">The flow u(x, t), at t = {pair.a.t.toFixed(2)}</p>
          <FieldCanvas field={wA} nx={grid} scale={Math.max(0.3, pair.a.maxVorticity() * 0.8)} revision={tick} maxHeight={320} label="Vorticity of the original flow." />
        </div>
        <div>
          <p className="mb-1 text-xs">The half-size copy, at t = {pair.b.t.toFixed(2)}</p>
          <FieldCanvas field={wB} nx={grid} scale={Math.max(0.3, pair.b.maxVorticity() * 0.8)} revision={tick} maxHeight={320} label="Vorticity of the half-size copy, which fits twice across the box." />
        </div>
      </div>
      <div className="px-3 pb-3" style={{ background: INK.background }}>
        <LineChart
          label="Mismatch between the two flows, after enlarging the copy, against time."
          series={[{ points: pair.record.map(([t, e]) => [t, 100 * e]), color: right ? INK.energy : INK.dissipation, label: 'mismatch, % of the speed' }]}
          xDomain={[0, until]}
          yDomain={[0, Math.max(10, ...pair.record.map((p) => 110 * p[1]))]}
          height={170}
          xLabel="time t of the original"
        />
      </div>
      <DemoControls>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Speed of the copy</p>
          <OptionGroup
            aria-label="Speed of the copy"
            options={[
              { value: '1', label: 'Same' },
              { value: '2', label: '2 × as fast' },
              { value: '4', label: '4 × as fast' },
            ]}
            value={speed}
            onValueChange={(v) => setSpeed(v)}
          />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Clock of the copy</p>
          <OptionGroup
            aria-label="Clock of the copy"
            options={[
              { value: '2', label: '2 × pace' },
              { value: '4', label: '4 × pace' },
              { value: '8', label: '8 × pace' },
            ]}
            value={clock}
            onValueChange={(v) => {
              setClock(v);
              restart();
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={restart}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={err < 1e-9 ? 'rounding error' : `${fmt(100 * err, 3)}%`} label="Mismatch after enlarging the copy" tone={right ? 'emerald' : 'rose'} />
          <DemoStat value={`${Number(speed) / 2}`} label="Reynolds number of the copy ÷ the original" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Both are separate runs of the solver on {grid} × {grid} grids with the same viscosity ν = {NU}. At half the size the pattern repeats twice across the box in
          each direction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
