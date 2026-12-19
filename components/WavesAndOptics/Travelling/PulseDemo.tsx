'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { WaveString, type End } from '@/lib/waves/string';
import { CanvasBox, INK, Key, Legend, PlayButtons, clamp, cssPoint, disc, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A string solved by finite differences. Send a pulse, release a bump from rest (it splits in two,
 * as d'Alembert's solution says), or shake the left end by hand. The right end is fixed, free or
 * open. The dashed curve is the exact solution by the method of images, until anything reaches
 * the left end.
 */

const POINTS = 401;
const SPEED = 0.25; // string lengths per second

const g = (y: number) => Math.exp(-(((y - 0.3) / 0.045) ** 2));

type Start = 'pulse' | 'bump' | 'hand';

export function PulseDemo() {
  const [end, setEnd] = useState<End>('fixed');
  const [start, setStart] = useState<Start>('pulse');
  const [running, setRunning] = useState(true);
  const [showExact, setShowExact] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const str = useRef<WaveString | null>(null);
  const hand = useRef(0);
  const carry = useRef(0);

  const build = (e: End, s: Start) => {
    const w = new WaveString({ points: POINTS, speed: 1, left: 'open', right: e, courant: 1 });
    if (s === 'pulse') w.setTravelling(g, 1);
    else if (s === 'bump') w.setShape(g);
    else {
      hand.current = 0;
      w.leftDrive = () => hand.current;
    }
    str.current = w;
  };
  if (!str.current) build(end, start);
  const reset = (e = end, s = start) => {
    build(e, s);
    redraw();
  };

  useSimLoop(
    (dt) => {
      const w = str.current!;
      carry.current += dt * SPEED;
      while (carry.current >= w.dt) {
        carry.current -= w.dt;
        w.step();
      }
      if (start !== 'hand' && w.t > (end === 'open' ? 1.2 : 2.1)) reset();
      redraw();
    },
    running,
    box,
  );

  const w = str.current!;
  const sign = end === 'fixed' ? -1 : 1;
  // Exact by images, valid until a wave reaches the open left end.
  const exactValid = end !== 'open' && start !== 'hand' && w.t < 1.55;
  const exact = (x: number) => {
    const t = w.t;
    if (start === 'pulse') return g(x - t) + sign * g(2 - x - t);
    return 0.5 * (g(x - t) + g(x + t) + sign * (g(2 - x - t) + g(2 - x + t)));
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 24;
      const right = width - 24;
      const mid = height / 2;
      const amp = height * 0.32;
      const X = (x: number) => left + x * (right - left);
      line(ctx, left, mid, right, mid, INK.grid, 1, [3, 4]);
      if (showExact && exactValid) {
        const pts: [number, number][] = [];
        for (let j = 0; j <= 400; j++) pts.push([X(j / 400), mid - exact(j / 400) * amp]);
        polyline(ctx, pts, INK.exact, 1.5, [6, 4]);
      }
      const pts: [number, number][] = [];
      for (let i = 0; i < w.n; i++) pts.push([X(w.x(i)), mid - w.u[i] * amp]);
      polyline(ctx, pts, INK.wave, 2.5);
      // Ends.
      if (end === 'fixed') line(ctx, right, mid - 40, right, mid + 40, INK.matter, 4);
      else if (end === 'free') {
        line(ctx, right + 6, mid - 60, right + 6, mid + 60, INK.matter, 2);
        ctx.strokeStyle = INK.matter;
        ctx.strokeRect(right - 4, mid - w.u[w.n - 1] * amp - 6, 10, 12);
      } else label(ctx, 'continues →', right - 4, mid + 18, INK.dim, 'right');
      if (start === 'hand') disc(ctx, left, mid - hand.current * amp, 9, INK.drive);
      else label(ctx, '← continues', left + 4, mid + 18, INK.dim);
      label(ctx, end === 'fixed' ? 'fixed end' : end === 'free' ? 'free end: a ring on a smooth rod' : 'open: the string goes on', right - 4, 14, INK.text, 'right');
    },
    [tick, end, start, showExact],
  );

  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      if (start !== 'hand') return null;
      const [px] = cssPoint(e);
      if (px > 80) return null;
      return true;
    },
    onMove: (e) => {
      const [, py] = cssPoint(e);
      const h = e.currentTarget.clientHeight;
      hand.current = clamp((h / 2 - py) / (h * 0.32), -1, 1);
    },
    onEnd: () => {
      hand.current = 0;
    },
    onCancel: () => {
      hand.current = 0;
    },
  });

  const flick = () => {
    if (start !== 'hand') return;
    const t0 = str.current!.t;
    str.current!.leftDrive = (t) => {
      const s = (t - t0) / 0.06;
      return s > 0 && s < 1 ? Math.sin(Math.PI * s) : hand.current;
    };
  };

  const arrived = w.t > 0.75 && w.t < 1.6;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas
            ref={ref}
            {...drag}
            className={`h-[220px] w-full touch-pinch-zoom ${start === 'hand' ? 'cursor-grab' : ''}`}
            role="img"
            aria-label={`A string with a ${end} right end. ${start === 'hand' ? 'Drag the red handle at the left end up and down to send waves.' : ''}`}
          />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'pulse', label: 'Send a pulse' },
            { value: 'bump', label: 'Release a bump' },
            { value: 'hand', label: 'Shake by hand' },
          ]}
          value={start}
          onValueChange={(s) => {
            setStart(s);
            reset(end, s);
          }}
          aria-label="How the wave starts"
        />
        <OptionGroup
          options={[
            { value: 'fixed', label: 'Fixed end' },
            { value: 'free', label: 'Free end' },
            { value: 'open', label: 'Open end' },
          ]}
          value={end}
          onValueChange={(e) => {
            setEnd(e);
            reset(e, start);
          }}
          aria-label="The right-hand end"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => reset()} resetLabel="Start again">
          {start === 'hand' && <ActionButton onClick={flick}>Flick the end</ActionButton>}
          <ToggleButton pressed={showExact} onPressedChange={setShowExact}>
            Exact solution
          </ToggleButton>
        </PlayButtons>
        <DemoCallout>
          {start === 'hand' ? (
            <>Drag the red handle at the left end up and down, or press Flick the end. Every wiggle of your hand becomes a shape that travels down the string unchanged.</>
          ) : start === 'bump' && w.t < 0.5 ? (
            <>A bump released from rest splits into two half-height copies going opposite ways: d’Alembert’s solution u = ½[f(x − ct) + f(x + ct)].</>
          ) : end === 'fixed' && arrived ? (
            <>The pulse comes back upside down. A fixed end cannot move, so the string there must be the sum of the pulse and an inverted image arriving from beyond the end.</>
          ) : end === 'free' && arrived ? (
            <>The pulse comes back the right way up, and the free end briefly rises twice as high. A free end has no slope, which an upright image arriving from beyond provides.</>
          ) : end === 'open' && arrived ? (
            <>Nothing comes back: the string carries on (the simulation absorbs the wave at its edge), so there is nothing to reflect from.</>
          ) : (
            <>Watch what comes back from the right-hand end. Time on the string: {fmt(w.t, 2)} (string lengths travelled).</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>simulated string</Key>
          <Key colour={INK.exact} dashed>
            exact solution by images
          </Key>
        </Legend>
        <DemoNote>
          The wave equation u<sub>tt</sub> = c²u<sub>xx</sub> on {POINTS} points, stepped with the leapfrog scheme at Courant number cΔt/Δx = 1, where it happens to be exact for waves travelling on
          the grid. The open ends use Mur’s absorbing condition. The exact curve is drawn only until a wave reaches the left end.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
