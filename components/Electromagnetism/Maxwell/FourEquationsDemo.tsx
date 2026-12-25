'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { STAGE_DT, budget, makeStage, stepStage, type Budget, type Stage } from '@/lib/electromagnetism/stage';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, arrow, clamp, drawCharge, fmt, paintGrid, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Carry a charge about and watch both sides of all four of Maxwell's equations, for a box of your choosing. */

const TALL = 96;
const PER_FRAME = 2;
/** Cells hidden at each side, where the waves are soaked up. */
const EDGE = 15;
type Mode = 'self' | 'hand';
const NOTHING: Budget = { gauss: [0, 0], magnetic: [0, 0], faraday: [0, 0], ampere: [0, 0] };

export function FourEquationsDemo() {
  const [mode, setMode] = useState<Mode>('self');
  const [q, setQ] = useState<1 | -1>(1);
  const [arrows, setArrows] = useState(true);
  const [corners, setCorners] = useState<[number, number][]>([[0.52, 0.24], [0.82, 0.7]]);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const n = Math.round(clamp(((TALL - 2 * EDGE) * w) / Math.max(1, h), 48, 190)) + 2 * EDGE;
  const stage = useRef<Stage | null>(null);
  const key = useRef('');
  const hand = useRef<[number, number]>([0.5, 0.5]);
  const s = h / (TALL - 2 * EDGE);
  if (w > 0 && key.current !== `${n}|${q}`) {
    key.current = `${n}|${q}`;
    stage.current = makeStage(n, TALL, q);
    hand.current = [0.5, 0.5];
    // Something to see before time starts.
    for (let i = 0; i < 130; i++) advance(stage.current);
  }
  function advance(st: Stage) {
    if (mode === 'self') {
      const a = st.t / 36;
      stepStage(st, n / 2 + (n / 2 - 30) * Math.sin(a), TALL / 2 + (TALL / 2 - 30) * Math.sin(2.3 * a));
    } else stepStage(st, EDGE + hand.current[0] * (n - 2 * EDGE), EDGE + hand.current[1] * (TALL - 2 * EDGE));
  }
  useSimLoop(
    (dt) => {
      if (!stage.current || dt <= 0) return;
      for (let i = 0; i < PER_FRAME; i++) advance(stage.current);
      redraw();
    },
    running,
    box,
  );
  const st = stage.current;
  const X = (i: number) => (i - EDGE) * s;
  const at = (f: number, size: number) => Math.round(EDGE + f * (size - 2 * EDGE));
  const [[ax, ay], [bx, by]] = corners;
  const cells: [number, number, number, number] = [Math.min(at(ax, n), at(bx, n)), Math.max(at(ax, n), at(bx, n)), Math.min(at(ay, TALL), at(by, TALL)), Math.max(at(ay, TALL), at(by, TALL))];
  if (cells[1] - cells[0] < 4) cells[1] = cells[0] + 4;
  if (cells[3] - cells[2] < 4) cells[3] = cells[2] + 4;
  const both = st ? budget(st, ...cells) : NOTHING;
  const worst = Math.max(...Object.values(both).map(([l, r]) => Math.abs(l - r)));

  const ref = useCanvas(
    (ctx) => {
      if (!w || !st) return;
      const [vx, vy] = [n - 2 * EDGE, TALL - 2 * EDGE];
      paintGrid(ctx, vx, vy, { x: 0, y: 0, w: vx * s, h }, (k, c) => {
        const g = (Math.floor(k / vx) + EDGE) * n + (k % vx) + EDGE;
        // With y running down the picture, the grid's positive B points into the page.
        const b = clamp(-(st.bx[g] + st.by[g]) / 0.022, -1, 1);
        const a = Math.abs(b) ** 0.7;
        c[0] = 10 + (b > 0 ? 25 : 150) * a;
        c[1] = 10 + (b > 0 ? 190 : 90) * a;
        c[2] = 26 + (b > 0 ? 160 : 215) * a;
      });
      if (arrows) {
        const step = Math.max(3, Math.round(26 / s));
        for (let j = EDGE + Math.floor(step / 2); j < TALL - EDGE; j += step)
          for (let i = EDGE + Math.floor(step / 2); i < n - EDGE; i += step) {
            const k = j * n + i;
            const [ex, ey] = [(st.ex[k] + st.ex[k - 1]) / 2, (st.ey[k] + st.ey[k - n]) / 2];
            const e = Math.hypot(ex, ey);
            if (e < 4e-4) continue;
            const l = clamp(0.5 + 0.34 * Math.log10(e / 0.004), 0.12, 1.05) * step * s * 0.48;
            arrow(ctx, X(i) - (ex / e) * l, X(j) - (ey / e) * l, X(i) + (ex / e) * l, X(j) + (ey / e) * l, INK.E, 1.6);
          }
      }
      // The box, its wall for Ampère's law drawn heavier.
      const [x0, x1, y0, y1] = [X(cells[0]), X(cells[1]), X(cells[2]), X(cells[3])];
      ctx.strokeStyle = INK.force;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      drawCharge(ctx, X(n / 2), X(TALL / 2), 8, -q);
      drawCharge(ctx, X(st.x), X(st.y), 13, q);
    },
    [now, w, h, n, arrows, corners, q],
  );
  const laws = useMemo(
    () => [
      { k: 'gauss' as const, name: 'Gauss’s law', law: <>div E = ρ/ε<sub>0</sub></>, left: 'electric flux out of the box', right: 'charge inside', full: 1.1 },
      { k: 'magnetic' as const, name: 'No magnetic charge', law: <>div B = 0</>, left: 'magnetic flux out through the lid', right: 'and in through the floor', full: 3 },
      { k: 'faraday' as const, name: 'Faraday’s law', law: <>curl E = −∂B/∂t</>, left: 'electric field added up round the box', right: 'rate at which its magnetic flux falls', full: 0.35 },
      { k: 'ampere' as const, name: 'Ampère’s law with Maxwell’s term', law: <>curl B = μ<sub>0</sub>(J + ε<sub>0</sub> ∂E/∂t)</>, left: 'magnetic field along the orange wall', right: 'current and changing electric flux through it', full: 0.35 },
    ],
    [],
  );
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[300px] w-full overflow-hidden sm:h-[420px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label="A moving charge with its electric field as arrows and its magnetic field as colour, and a box on which Maxwell’s equations are checked." />
        {w > 0 && st && (
          <Grips
            grips={[...corners.map(([a, b], i) => ({ x: X(at(a, n)), y: X(at(b, TALL)), name: `Corner ${i + 1} of the box`, colour: INK.force, size: 40 })), { x: X(st.x), y: X(st.y), name: 'Moving charge', ring: false, size: 52 }]}
            step={14}
            onDown={(i) => {
              if (i !== 2) return;
              hand.current = [X(st.x) / w, X(st.y) / h];
              setMode('hand');
              setRunning(true);
            }}
            onMove={(i, x, y) => {
              const p: [number, number] = [clamp(x / w, 0.03, 0.97), clamp(y / h, 0.04, 0.96)];
              if (i < 2) return setCorners(corners.map((c, k) => (k === i ? p : c)));
              if (mode !== 'hand') {
                setMode('hand');
                setRunning(true);
              }
              hand.current = p;
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          {laws.map(({ k, name, law, left, right, full }) => (
            <div key={k} className="rounded-lg border border-border p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="font-medium text-foreground">{name}</span>
                <span className="font-mono text-xs text-muted-foreground">{law}</span>
              </div>
              {([[both[k][0], left, INK.E], [both[k][1], right, INK.current]] as const).map(([v, text, colour]) => (
                <div key={text} className="mt-2">
                  <div className="flex justify-between gap-2 text-[11px] leading-tight text-muted-foreground">
                    <span>{text}</span>
                    <span className="font-mono tabular-nums text-foreground">{fmt(Math.abs(v) < 5e-5 ? 0 : v, 4)}</span>
                  </div>
                  <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-white/5">
                    <span className="absolute inset-y-0 rounded-full" style={{ background: colour, left: `${50 + 50 * Math.min(0, clamp(v / full, -1, 1))}%`, width: `${50 * Math.abs(clamp(v / full, -1, 1))}%` }} />
                    <span className="absolute inset-y-0 left-1/2 w-px bg-white/40" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Who moves the charge" options={[{ value: 'self', label: 'Let it wander' }, { value: 'hand', label: 'By hand' }]} value={mode} onValueChange={(m) => { if (st && m === 'hand') hand.current = [X(st.x) / w, X(st.y) / h]; setMode(m); }} />
          <ToggleButton pressed={arrows} onPressedChange={setArrows}>Electric field</ToggleButton>
          <ActionButton onClick={() => setQ(q === 1 ? -1 : 1)}>Change its sign</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <DemoCallout>
          {mode === 'hand' ? <>Carry the charge through the box and jerk it to a stop. The two bars of each pair keep together through all of it. </> : <>Drag the corners of the box anywhere, even across the charge. Each pair of bars moves as one. </>}
          The largest disagreement at this moment is {worst < 1e-9 ? 'less than a billionth' : fmt(worst, 6)}.
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric field; also the first bar of each pair</Key>
          <Key colour="#23c8ba">magnetic field towards you</Key>
          <Key colour="#a064f1">magnetic field away</Key>
          <Key colour={INK.pos} dot>positive charge</Key>
          <Key colour={INK.neg} dot>negative charge</Key>
          <Key colour={INK.current}>second bar</Key>
        </Legend>
        <DemoNote>
          A flat world in which the light speed, ε<sub>0</sub> and μ<sub>0</sub> are all 1, stepped {fmt(1 / STAGE_DT, 1)} times in the time that light takes to cross a cell. The two sides are measured separately on the grid, except in the second law, which cannot fail in a flat world: whatever comes up through the floor of the box leaves by the lid. The charge started on top of an equal and opposite one, which stays in the middle, and it cannot be dragged faster than 0.6 of the speed of light. Arrow lengths follow the
          logarithm of the field.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
