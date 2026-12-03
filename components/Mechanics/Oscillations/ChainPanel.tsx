'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { verletStep } from '@/lib/mechanics/integrators';
import {
  chainAcceleration,
  chainEnergy,
  chainFrequencies,
  chainModeAmplitudes,
  chainModeEnergies,
  chainModeShape,
  newPeriodTimer,
  timePeriod,
} from '@/lib/mechanics/oscillators';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, drawSpring, line, useRedraw, useStepBudget } from './shared';

/**
 * A row of N equal masses joined by equal springs between two walls, each
 * mass moving up and down. Start it in any one of its N normal modes, or
 * pluck one mass and watch the disturbance travel and reflect; the bars
 * show the energy in each mode, which never changes. Conservative, so
 * stepped with velocity Verlet.
 */

const H = 1 / 960;
const K = 20; // N/m
const M = 0.5; // kg
const BASE_Y = 105;
const PPM = 1200;
const A = 0.05; // starting amplitude, m
const Y_MAX = 0.07;

type Start = 'mode' | 'pluck' | 'flick';

const modeStart = (n: number, j: number) => chainModeShape(n, j).map((value) => A * value);

export function ChainPanel() {
  const [n, setN] = useState(6);
  const [mode, setMode] = useState(1);
  const [start, setStart] = useState<Start>('mode');
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();

  const sim = useRef({ q: modeStart(6, 1), v: new Array<number>(6).fill(0), t: 0, timer: newPeriodTimer() });
  const dragging = useRef(-1);
  const budget = useStepBudget(H);

  const omega = chainFrequencies(n, K, M);

  const restart = (q: number[], v: number[] = new Array<number>(q.length).fill(0)) => {
    sim.current = { q, v, t: 0, timer: newPeriodTimer() };
    redraw();
  };
  const startMode = (count: number, j: number) => {
    setStart('mode');
    setRunning(true);
    restart(modeStart(count, j));
  };

  const step = (steps: number) => {
    const s = sim.current;
    const a = chainAcceleration(K, M);
    for (let i = 0; i < steps; i++) {
      verletStep(a, s.q, s.v, H);
      s.t += H;
      // The amount of the selected mode in the motion is a pure sine, whatever else is going on.
      if (i % 2 === 0) timePeriod(s.timer, s.t, chainModeAmplitudes(s.q)[mode - 1]);
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    if (dragging.current < 0) step(budget(dt * (slow ? 0.25 : 1)));
  }, running);

  const s = sim.current;
  const total = chainEnergy(K, M, s.q, s.v);
  const energies = chainModeEnergies(K, M, s.q, s.v);
  const timed = energies[mode - 1] > 1e-6 * total ? s.timer.period : NaN;
  const xOf = (i: number, width: number) => 16 + ((width - 32) * (i + 1)) / (n + 1);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      line(ctx, 16, BASE_Y - 80, 16, BASE_Y + 80, INK.axis, 3);
      line(ctx, width - 16, BASE_Y - 80, width - 16, BASE_Y + 80, INK.axis, 3);
      line(ctx, 16, BASE_Y, width - 16, BASE_Y, INK.muted, 1, [2, 4]);
      if (start === 'mode') {
        // The standing-wave envelope of the chosen mode.
        for (const sign of [1, -1]) {
          ctx.strokeStyle = INK.exact;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          for (let u = 0; u <= 100; u++) {
            const x = 16 + ((width - 32) * u) / 100;
            const y = BASE_Y - sign * A * PPM * Math.sin((mode * Math.PI * u) / 100);
            if (u === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      const points: [number, number][] = [[16, BASE_Y]];
      for (let i = 0; i < n; i++) points.push([xOf(i, width), BASE_Y - s.q[i] * PPM]);
      points.push([width - 16, BASE_Y]);
      for (let i = 0; i + 1 < points.length; i++) {
        drawSpring(ctx, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], n > 8 ? 3 : 5, 3.5, INK.dim);
      }
      for (let i = 0; i < n; i++) {
        const [x, y] = points[i + 1];
        arrow(ctx, x, y, 0, clamp(-s.v[i] * 70, -45, 45), INK.velocity, 2);
        disc(ctx, x, y, n > 9 ? 6 : 8, INK.body);
      }
      label(ctx, `t = ${fixed(s.t, 2)} s`, 22, 14, INK.text, 'left');

      // Energy in each mode.
      const top = 206;
      const bottom = height - 26;
      const slot = (width - 60) / n;
      const peak = Math.max(...energies, 1e-12);
      label(ctx, 'energy in each normal mode (mJ)', 30, top - 16, INK.dim, 'left');
      line(ctx, 30, bottom, width - 30, bottom, INK.axis, 1);
      energies.forEach((e, j) => {
        const x = 30 + slot * j + slot * 0.15;
        const h = ((bottom - top - 8) * e) / peak;
        ctx.fillStyle = j === mode - 1 ? INK.conserved : INK.conservedSoft;
        ctx.fillRect(x, bottom - h, slot * 0.7, h);
        label(ctx, `${j + 1}`, x + slot * 0.35, bottom + 10, j === mode - 1 ? INK.conserved : INK.dim, 'center');
        if (e > 0.02 * peak && slot > 34) label(ctx, fixed(e * 1000, 1), x + slot * 0.35, bottom - h - 8, INK.text, 'center');
      });
    },
    [tick, n, mode, start],
  );

  const hit = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    let best = -1;
    let distance = 30;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(x - xOf(i, width), y - (BASE_Y - sim.current.q[i] * PPM));
      if (d < distance) {
        best = i;
        distance = d;
      }
    }
    return { index: best, value: clamp((BASE_Y - y) / PPM, -Y_MAX, Y_MAX) };
  };
  const pluck = (index: number, value: number) => {
    const q = new Array<number>(n).fill(0);
    q[index] = value;
    setStart('pluck');
    restart(q);
  };

  const hz = (w: number) => `${fixed(w / (2 * Math.PI), 4)} Hz`;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[320px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A row of ${n} masses joined by springs between two walls, each mass moving up and down, with a bar chart of the energy in each of its ${n} normal modes. Drag any mass up or down and release it.`}
          onPointerDown={(e) => {
            const p = hit(e);
            if (p.index < 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = p.index;
            pluck(p.index, p.value);
          }}
          onPointerMove={(e) => {
            if (dragging.current >= 0) pluck(dragging.current, hit(e).value);
          }}
          onPointerUp={() => {
            if (dragging.current < 0) return;
            dragging.current = -1;
            setRunning(true);
          }}
          onPointerCancel={() => {
            dragging.current = -1;
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={start !== 'mode'} onClick={() => startMode(n, mode)}>
            Start in mode {mode}
          </ActionButton>
          <ActionButton
            onClick={() => {
              const v = new Array<number>(n).fill(0);
              v[0] = 0.45;
              setStart('flick');
              setRunning(true);
              restart(new Array<number>(n).fill(0), v);
            }}
          >
            Flick the first mass
          </ActionButton>
        </div>
        <SimButtons running={running} onToggle={() => setRunning((value) => !value)} onStep={() => step(32)} slow={slow} onSlow={setSlow} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Number of masses"
            value={n}
            displayValue={`${n}`}
            min={3}
            max={12}
            step={1}
            onValueChange={(value) => {
              const j = Math.min(mode, value);
              setN(value);
              setMode(j);
              startMode(value, j);
            }}
          />
          <LabeledSlider
            label="Normal mode"
            value={mode}
            displayValue={`${mode} of ${n}`}
            min={1}
            max={n}
            step={1}
            onValueChange={(value) => {
              setMode(value);
              if (start === 'mode') startMode(n, value);
              else sim.current.timer = newPeriodTimer();
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(timed) ? hz((2 * Math.PI) / timed) : '—'} label={`frequency of mode ${mode}, timed`} tone="orange" />
          <DemoStat value={hz(omega[mode - 1])} label="formula: 2√(k/m) sin(jπ/2(N + 1)) ÷ 2π" tone="teal" />
          <DemoStat value={`${fixed(total * 1000, 3)} mJ`} label="total energy" tone="emerald" />
          <DemoStat value={`${fixed(energies[mode - 1] * 1000, 3)} mJ`} label={`energy in mode ${mode}`} tone="emerald" />
        </div>
        <DemoCallout>
          {start === 'mode' ? (
            <>
              Mode {mode} of {n}: a standing wave with {mode} {mode === 1 ? 'hump' : 'humps'}. Every mass moves at the
              same frequency, and all the energy sits in one bar. The more humps, the more each spring is stretched,
              and the higher the frequency.
            </>
          ) : (
            <>
              A {start === 'pluck' ? 'pluck' : 'flick'} is a mixture of many modes at once. Watch the disturbance run
              along the row and bounce off the wall, while underneath every bar stays exactly as it started: the
              travelling pulse is nothing more than the modes drifting in and out of step. Move the mode slider to
              time any one of them inside the mixture.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>masses</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.exact} dashed>
            shape of the chosen mode
          </Key>
          <Key colour={INK.conserved}>energy in each mode</Key>
        </Legend>
        <DemoNote>
          Each mass is 0.5 kg and each spring 20 N/m; displacements are drawn at about 3.5 times life size. Idealised:
          each mass moves only up and down and is pulled towards the height of its two neighbours with a force
          proportional to the difference, there is no friction, and the walls do not move. With so few masses a pulse
          spreads out as it travels, because the modes are not evenly spaced in frequency. Stepped with velocity Verlet
          at 960 steps a second.
        </DemoNote>
      </DemoControls>
    </>
  );
}
