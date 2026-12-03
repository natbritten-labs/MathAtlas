'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, plusMinus } from '@/components/QFT/Vacuum/plot';
import { K_B } from '@/lib/thermo/constants';
import { createSwarm, eraseProtocol, partialErasureBound, stepSwarm, swarmSummary, wellEnergy } from '@/lib/thermo/demon';
import { line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, arrow, disc, label, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { drawWell, wellPlot } from './wellPicture';

/** Erase a bit by hand: two hundred copies of it, each a bead in a double well. */

const BEADS = 200;
const TILT = 8;
const STEP = 0.002;
/** Simulated time per second. */
const RATE = 2.5;
const PLAYS = [
  { value: 2, label: 'In a hurry' },
  { value: 12, label: 'Unhurried' },
  { value: 50, label: 'Slowly' },
];

function makeSim(seed: number) {
  const swarm = createSwarm(BEADS, seed);
  return {
    swarm,
    started: Array.from(swarm.x, (x) => x > 0),
    /** Where the beads are being asked to go; by hand the well follows a little behind. */
    barrier: 1,
    tilt: 0,
    play: null as null | { from: number; lasts: number },
    moved: 0,
    startedAt: -1,
  };
}

export function HandErasePanel() {
  const [visible, watch] = useVisible();
  const [barrier, setBarrier] = useState(1);
  const [tilt, setTilt] = useState(0);
  const seed = useRef(6);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(seed.current);
  const s = ref.current;
  const { swarm } = s;

  const step = () => {
    if (s.play) {
      const u = (swarm.time - s.play.from) / s.play.lasts;
      const p = eraseProtocol(Math.min(1, u), TILT * 0.75);
      s.barrier = p.barrier;
      s.tilt = p.tilt;
      if (u >= 1) s.play = null;
      setBarrier(p.barrier);
      setTilt(p.tilt);
      stepSwarm(swarm, p.barrier, p.tilt, STEP);
    } else {
      // A hand moves in jerks; spread each over about a twentieth of a second.
      const ease = STEP / 0.12;
      const near = (from: number, to: number, close: number) => (Math.abs(to - from) < close ? to : from + (to - from) * ease);
      stepSwarm(swarm, near(swarm.barrier, s.barrier, 0.002), near(swarm.tilt, s.tilt, 0.01), STEP);
    }
    if (s.startedAt < 0 && (swarm.barrier !== 1 || swarm.tilt !== 0)) s.startedAt = swarm.time;
  };
  const { tick, redraw } = useGasLoop(step, visible, RATE, STEP);

  const move = (b: number, f: number) => {
    s.play = null;
    s.barrier = b;
    s.tilt = f;
    setBarrier(b);
    setTilt(f);
  };
  const rebuild = () => {
    seed.current++;
    ref.current = makeSim(seed.current);
    setBarrier(1);
    setTilt(0);
    redraw();
  };
  const play = (lasts: number) => {
    rebuild();
    ref.current!.play = { from: 0, lasts };
  };

  const { mean, error, right } = swarmSummary(swarm);
  const closed = swarm.barrier > 0.97 && Math.abs(swarm.tilt) < 0.15;
  const used = s.startedAt >= 0;
  const bound = partialErasureBound(right);

  const wellRef = useCanvas(
    (ctx, w, h) => {
      const plot = wellPlot(w, h);
      drawWell(ctx, plot, swarm.barrier, swarm.tilt, swarm.x, s.started, BEADS);
      const bottom = plot.top + plot.height;
      const hx = plot.x(0) + (swarm.tilt / TILT) * plot.width * 0.22;
      const hy = plot.y(wellEnergy(0, swarm.barrier, swarm.tilt)) - 4 - 60 * swarm.barrier;
      line(ctx, plot.x(0), plot.y(0), hx, hy, INK.work, 2);
      disc(ctx, hx, hy, 9, INK.work);
      arrow(ctx, hx - 12, hy, -12, 0, INK.work, 1.5);
      arrow(ctx, hx + 12, hy, 12, 0, INK.work, 1.5);
      arrow(ctx, hx, hy - 12, 0, -10, INK.work, 1.5);
      arrow(ctx, hx, hy + 12, 0, 10, INK.work, 1.5);
      label(ctx, 'bit = 0', plot.x(-1), bottom + 16, INK.text, 'center');
      label(ctx, 'bit = 1', plot.x(1), bottom + 16, INK.text, 'center');
      label(ctx, `${fixed(100 * (1 - right), 0)}% here`, plot.x(-1), 14, INK.dim, 'center');
      label(ctx, `${fixed(100 * right, 0)}% here`, plot.x(1), 14, INK.dim, 'center');
    },
    [tick],
  );
  const start = useRef({ x: 0, y: 0, barrier: 1, tilt: 0 });
  const drag = useDrag(
    (x, y) => {
      const el = wellRef.current;
      if (!el) return;
      const from = start.current;
      const b = clamp(from.barrier - (y - from.y) / (el.clientHeight * 0.4), 0, 1);
      const f = clamp(from.tilt + ((x - from.x) / (el.clientWidth * 0.3)) * TILT, -TILT, TILT);
      move(Math.round(b * 100) / 100, Math.abs(f) < 0.5 ? 0 : Math.round(f * 10) / 10);
    },
    (x, y) => {
      start.current = { x, y, barrier: s.barrier, tilt: s.tilt };
    },
  );

  const took = used ? swarm.time - s.startedAt : 0;
  const advice = !used
    ? 'Each bead is one bit, as likely to be 0 as 1. Reset them all to 1: drag the handle down to lower the barrier, across to tilt, up to raise the barrier again, and back to level.'
    : s.play
      ? ['Lowering the barrier. Once it is down, nobody can tell which beads came from which side.', 'Tilting. The beads run to one end, and the work you do comes out of them as heat.', 'Raising the barrier again, behind them.', 'Levelling. Much of the work of tilting is given back here.'][eraseProtocol((swarm.time - s.play.from) / s.play.lasts, 1).stage]
      : closed
        ? Math.abs(right - 0.5) < 0.1
          ? 'Back where you began, with the bits still random. Nothing has been erased, and nothing need have been paid. Colours mixed: the old values are forgotten, but new random ones have taken their place.'
          : `The well is as it was, but ${fixed(100 * Math.max(right, 1 - right), 0)}% of the bits now agree. That took ${fixed(mean, 2)} kT of work each, and it can never take less than ${fixed(bound, 2)} kT on average. Try again, more slowly.`
        : 'Finish with the barrier up and the well level, so that the bit is kept as it was. Only then is the account complete.';

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={wellRef}
          className="h-[320px] w-full cursor-move touch-none sm:h-[380px]"
          role="img"
          aria-label={`Beads in a double well. Barrier at ${fixed(100 * swarm.barrier, 0)} per cent, tilt ${fixed(swarm.tilt, 1)}. ${fixed(100 * right, 0)} per cent of the beads are in the well for 1.`}
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Play it for me</span>
          {PLAYS.map((p) => (
            <ActionButton key={p.value} onClick={() => play(p.value)}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={rebuild}>New random bits</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Barrier between the two wells" value={barrier} displayValue={`${fixed(100 * barrier, 0)}%`} min={0} max={1} step={0.01} tone="emerald" onValueChange={(v) => move(v, s.tilt)} />
          <LabeledSlider label="Tilt towards 1" value={tilt} displayValue={`${fixed(tilt, 1)} kT`} min={-TILT} max={TILT} step={0.1} tone="amber" onValueChange={(v) => move(s.barrier, v)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={used ? `${plusMinus(mean, error, 2)} kT` : '0 kT'} label={`work done per bit so far, average of ${BEADS}${closed || !used ? '' : ' (not finished)'}`} tone="amber" />
          <DemoStat value={`${fixed(bound, 2)} kT`} label="least average work that could leave them so, ln 2 − H(share)" tone="teal" />
          <DemoStat value={`${fixed(100 * right, 1)}%`} label="of the bits are now 1" />
          <DemoStat value={fixed(took, 1)} label="time taken (a bead crosses the flat well in about 1)" />
        </div>
        <DemoCallout>{advice}</DemoCallout>
        <Legend>
          <Key colour={INK.measured}>bits that began as 0</Key>
          <Key colour={INK.other}>bits that began as 1</Key>
          <Key colour={INK.free}>energy of a bead at each place</Key>
        </Legend>
        <DemoNote>
          Beads in thick liquid at one temperature, followed by the Euler–Maruyama rule; energy in kT, the full barrier 12 kT high, beads drawn a little above the curve so that they
          do not hide one another. Work is the energy given to each bead when the well moves under it. 1 kT at 300 K is {fixed(K_B * 300 * 1e21, 2)} × 10<sup>−21</sup> J, and ln 2 is 0.693.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
