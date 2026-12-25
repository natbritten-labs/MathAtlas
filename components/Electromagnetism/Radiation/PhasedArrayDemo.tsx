'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { analyse, focus, pattern, steer, type Aerial } from '@/lib/electromagnetism/arrays';
import { DT, PML, makeMatter, put } from '@/lib/electromagnetism/fdtd';
import { DEG, DemoCallout, Grips, INK, Key, Legend, PlayButtons, backing, clamp, fmt, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';
import { cpuTank, gpuTank, type Running } from '../Waves/tank';

/** A row of small aerials before a metal sheet, whose beam is aimed by timing alone. */

/** Cells to a wavelength. */
const LAMBDA = 12;
const ROW = 0.16;
type Aim = 'far' | 'point' | 'scan';

export function PhasedArrayDemo() {
  const [n, setN] = useState(10);
  const [want, setWant] = useState(0.5);
  const [aim, setAim] = useState<Aim>('far');
  /** Target, as fractions of the picture. */
  const [target, setTarget] = useState<[number, number]>([0.72, 0.22]);
  const [view, setView] = useState<'wave' | 'glow'>('wave');
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const canvas = useRef<HTMLCanvasElement>(null);
  const tank = useRef<Running | null>(null);
  const [kind, setKind] = useState<'gpu' | 'cpu' | null>(null);
  const [, redraw] = useRedraw();
  const phase = useRef(0);
  const swing = useRef(0);
  const cell = w ? (kind === 'cpu' ? 4 : w < 500 ? 2 : 2.6) : 1;
  const nx = Math.max(60, Math.round(w / cell)) + 2 * PML;
  const ny = Math.max(60, Math.round(h / cell)) + 2 * PML;
  const room = (0.9 * (ny - 2 * PML)) / LAMBDA;
  const widest = Math.max(0.3, Math.min(1.5, Math.floor((20 * room) / Math.max(1, n - 1)) / 20));
  const gap = Math.min(want, widest);
  const rx = Math.round(PML + ROW * (nx - 2 * PML));
  const ry = ny / 2;
  /** Places in wavelengths from the middle of the row, y upwards. */
  const row = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: 0, y: (i - (n - 1) / 2) * gap })), [n, gap]);
  const scan = 50 * Math.sin(swing.current) * DEG;
  const tx = ((target[0] - ROW) * (nx - 2 * PML)) / LAMBDA;
  const ty = ((0.5 - target[1]) * (ny - 2 * PML)) / LAMBDA;
  const angle = aim === 'scan' ? scan : Math.atan2(ty, tx);
  const phases = aim === 'point' ? focus(row, tx, ty) : steer(row, angle);
  // The sheet a quarter-wave behind acts as a second row, reversed, half a wave back.
  const aerials: Aerial[] = row.map((a, i) => ({ ...a, phase: phases[i] }));
  const full: Aerial[] = [...aerials, ...aerials.map((a) => ({ x: a.x - 0.5, y: a.y, phase: a.phase + Math.PI }))];
  const beam = analyse(full, 720, 0.7, true);
  const live = useLatest({ aerials, view });

  const paint = () => {
    tank.current?.draw(view, view === 'wave' ? 1.1 : 1.5);
    redraw();
  };
  const run = (steps: number) => {
    const t = tank.current;
    if (!t) return;
    const o = live.current;
    for (let i = 0; i < steps; i++) {
      phase.current += ((2 * Math.PI) / LAMBDA) * DT;
      const rise = Math.min(1, t.t / 60);
      t.step(o.aerials.map((a) => ({ x: rx, y: ry - a.y * LAMBDA, value: ((1.15 * rise) / Math.sqrt(o.aerials.length + 2)) * Math.sin(phase.current + a.phase) })), null);
    }
  };
  useEffect(() => {
    const c = canvas.current;
    if (!c || !w) return;
    const m = makeMatter(nx, ny);
    for (let y = PML; y < ny - PML; y++) for (let x = 0; x < 2; x++) put(m, y * nx + rx - LAMBDA / 4 - x, 'metal');
    let t = kind === 'cpu' ? null : gpuTank(c, nx, ny, m);
    if (!t) {
      if (kind !== 'cpu') return setKind('cpu');
      t = cpuTank(c, nx, ny, m);
    } else if (kind === null) setKind('gpu');
    tank.current = t;
    const held = t;
    const lost = (e: Event) => {
      e.preventDefault();
      setKind('cpu');
    };
    c.addEventListener('webglcontextlost', lost);
    run(kind === 'cpu' ? 200 : 420);
    paint();
    return () => {
      c.removeEventListener('webglcontextlost', lost);
      held.dispose();
      tank.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nx, ny, kind === 'cpu', w > 0]);
  useSimLoop(
    (dt) => {
      if (dt <= 0) return;
      if (aim === 'scan') swing.current += 0.45 * dt;
      run(kind === 'cpu' ? 2 : 4);
      paint();
    },
    running,
    box,
  );
  // While paused, a change still has to reach the far side before it is shown.
  useEffect(() => {
    if (running || !tank.current) return;
    const id = setTimeout(() => {
      run(kind === 'cpu' ? 200 : 420);
      paint();
    }, 120);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, gap, aim, target, running, view]);

  const [backW, backH] = backing(w, h, 1400);
  const o: [number, number] = [ROW * w, h / 2];
  const R = 0.46 * Math.min(h, w);
  const lobes = useMemo(() => {
    const p = Array.from({ length: 361 }, (_, i) => { const a = ((i - 180) / 2) * DEG; return [a, pattern(full, a)] as const; });
    const top = Math.max(...p.map((q) => q[1]), 1e-9);
    return p.map(([a, v]) => `${(o[0] + (R * v * Math.cos(a)) / top).toFixed(1)},${(o[1] - (R * v * Math.sin(a)) / top).toFixed(1)}`).join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, n, gap, aim, angle, target]);
  const deg = Math.round(angle / DEG);
  const near = (Math.hypot(tx, ty) < ((n * gap) ** 2) / 2);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[320px] w-full overflow-hidden sm:h-[460px]" style={{ background: INK.background }}>
        <canvas key={kind === 'cpu' ? 'cpu' : 'gpu'} ref={canvas} width={backW} height={backH} className="absolute inset-0 h-full w-full" role="img" aria-label={`Waves from a row of ${n} aerials${aim === 'point' ? ' meeting at a point' : `, in a beam at ${deg} degrees`}.`} />
        {w > 0 && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            {aim !== 'point' && <polygon points={`${o[0]},${o[1]} ${lobes}`} fill="rgba(251, 146, 60, 0.1)" stroke={INK.measured} strokeWidth={2} strokeDasharray="6 4" />}
            {row.map((a, i) => {
              const y = h / 2 - ((a.y * LAMBDA) / (ny - 2 * PML)) * h;
              const lag = ((phases[i] % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
              return (
                <g key={i}>
                  <circle cx={o[0]} cy={y} r={4} fill={INK.current} stroke={INK.background} />
                  <line x1={8} x2={8 + (lag / (2 * Math.PI)) * Math.max(8, o[0] - 34)} y1={y} y2={y} stroke={INK.current} strokeWidth={3} strokeLinecap="round" />
                </g>
              );
            })}
          </svg>
        )}
        {w > 0 && aim !== 'scan' && (
          <Grips
            grips={[{ x: target[0] * w, y: target[1] * h, name: aim === 'point' ? 'Point to focus on' : 'Direction of the beam', value: `${deg} degrees`, colour: INK.force }]}
            step={8}
            onMove={(_, x, y) => setTarget([clamp(x / w, ROW + 0.14, 0.97), clamp(y / h, 0.04, 0.96)])}
          />
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup aria-label="Aim" options={[{ value: 'far', label: 'Send a beam' }, { value: 'point', label: 'Meet at a point' }, { value: 'scan', label: 'Sweep like radar' }]} value={aim} onValueChange={setAim} />
          <OptionGroup aria-label="Show" options={[{ value: 'wave', label: 'The wave' }, { value: 'glow', label: 'Its brightness' }]} value={view} onValueChange={setView} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Aerials in the row" value={n} displayValue={String(n)} min={1} max={16} step={1} onValueChange={setN} />
          <LabeledSlider label="Distance between them" value={gap} displayValue={`${fmt(gap, 2)} wavelengths`} min={0.2} max={widest} step={0.05} disabled={n === 1} onValueChange={setWant} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={aim === 'point' ? 'a point' : `${deg}°`} label="aimed at, from straight ahead" />
          <DemoStat value={aim === 'point' ? '–' : `${fmt(beam.width / DEG, 0)}°`} label="width of the beam at half power" />
          <DemoStat value={aim === 'point' ? '–' : `× ${fmt(beam.gain, 1)}`} label="power down the beam, against an even spread" />
        </div>
        <DemoCallout>
          {n === 1 ? (
            <>One small aerial and its sheet send waves over half the world at once. Add a few more.</>
          ) : aim === 'point' ? (
            <>The aerials further from the point go first, so that all the waves arrive in step there. {near ? 'The spot is about half a wave across at best.' : 'The point is so far off for a row this short that the waves hardly close in. Bring it nearer, or lengthen the row.'}</>
          ) : beam.rivals > 0 ? (
            <>With {fmt(gap, 2)} wavelengths between aerials there is more than one direction in which every wave arrives in step, and a second beam has split off. Designers keep the spacing near half a wave to avoid this.</>
          ) : gap * (n - 1) < 1 ? (
            <>The row is shorter than a wavelength, so the waves never get far out of step and the beam stays broad. Width is what makes a beam narrow.</>
          ) : (
            <>Nothing moves but the timing. The green bars show how far ahead each aerial runs in its cycle, and along the beam all {n} waves arrive in step. {n < 9 ? 'Twice the row gives half the width.' : 'A flat satellite dish follows its satellite across the sky in this way.'}</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric field towards you</Key>
          <Key colour="#7d5cfa">electric field away from you</Key>
          <Key colour={INK.current}>aerials, and how far ahead in its cycle each one is</Key>
          {aim !== 'point' && <Key colour={INK.measured} dashed>power in each direction far away, by adding waves</Key>}
          <Key colour={INK.metal}>metal sheet a quarter of a wave behind</Key>
        </Legend>
        <DemoNote>The waves are Maxwell’s equations on a grid {kind === 'cpu' ? '(run on the processor here, for want of a suitable graphics card)' : ''} with nothing added but the aerials and the sheet. The dashed curve is worked out separately, for places far beyond the picture. The world is flat, so each aerial stands for a long wire pointing out of the page.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
