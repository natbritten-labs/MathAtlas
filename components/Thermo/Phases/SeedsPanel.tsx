'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type ClusterLaw, clusterBarrier, clusterEnergy, contactFactor, criticalSize, safeSize, waitingTime } from '@/lib/thermo/nucleation';
import { INK, arrow, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { useDrag, useRedraw } from '../SecondLaw/shared';
import { type Crowd, advanceCrowd, createCrowd, drawCrowd } from './crowd';
import { PHASE, PHASE_SOFT, heading } from './shared';

/** A nucleus on a surface needs only a cap of a ball. Drag the angle at which it meets the surface. */

const CROWD = 30;
const G = 0.5;
const GAMMA = 0.54;
const BULK: ClusterLaw = { g: G, gamma: GAMMA, seed: 1 };
const MARGIN = { left: 48, right: 14, top: 26, bottom: 38 };
const DEG = Math.PI / 180;

const EXAMPLES: { value: number; label: string; text: string }[] = [
  { value: 180, label: 'Wets not at all', text: 'A surface that the new phase shuns is no help: the nucleus is a whole ball, as if the surface were not there.' },
  { value: 90, label: 'Half and half', text: 'Near a right angle the nucleus is about half a ball, and the barrier about half as high. Half of a large exponent is a great deal.' },
  { value: 45, label: 'A good seed', text: 'Silver iodide is spread in clouds because its crystals fit ice so well that ice starts on them a few degrees below zero. The click of the metal disc in a hand warmer starts crystals in a supercooled solution of sodium acetate, and it sets in seconds.' },
  { value: 10, label: 'Nearly the same stuff', text: 'The new phase spreads out flat on a surface like this, and there is hardly a barrier left. A seed made of the new phase itself has none.' },
];

export function SeedsPanel() {
  const [angle, setAngle] = useState(75);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(3);
  const bulk = useRef<Crowd | null>(null);
  const onSeed = useRef<Crowd | null>(null);
  bulk.current ??= createCrowd(CROWD, 11);
  onSeed.current ??= createCrowd(CROWD, 12);
  const factor = contactFactor(angle * DEG);
  const law: ClusterLaw = useMemo(() => ({ g: G, gamma: GAMMA, seed: factor }), [factor]);
  const exactBulk = useMemo(() => waitingTime(BULK), []);
  const exactSeed = useMemo(() => waitingTime(law), [law]);

  const restart = () => {
    seed.current += 2;
    bulk.current = createCrowd(CROWD, seed.current);
    onSeed.current = createCrowd(CROWD, seed.current + 1);
    redraw();
  };
  const advance = (dt: number) => {
    const t = dt * 40;
    if (bulk.current) advanceCrowd(bulk.current, BULK, t);
    if (onSeed.current) advanceCrowd(onSeed.current, law, t);
    redraw();
  };
  useAnimationLoop(advance, running && visible);
  const choose = (a: number) => {
    setAngle(a);
    seed.current++;
    onSeed.current = createCrowd(CROWD, seed.current);
  };

  /** Radius of curvature in pixels, and where the surface is. */
  const geometry = (w: number, h: number) => ({ floor: h - 60, radius: Math.min(82, w * 0.2, (h - 100) / 2), x: w / 2 });
  const capRef = useCanvas(
    (ctx, w, h) => {
      const { floor, radius, x } = geometry(w, h);
      const a = angle * DEG;
      const centre = floor + radius * Math.cos(a);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.fillRect(0, floor, w, h - floor);
      // The whole ball, for comparison.
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK.muted;
      ctx.beginPath();
      ctx.arc(x, centre, radius, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, floor);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(x, centre, radius, 0, 2 * Math.PI);
      ctx.fillStyle = PHASE_SOFT.liquid;
      ctx.fill();
      ctx.strokeStyle = PHASE.liquid;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
      line(ctx, 0, floor, w, floor, INK.work, 2);
      label(ctx, 'the surface of a speck', 10, floor + 18, INK.work);
      const cx = x + radius * Math.sin(a);
      // The angle inside the nucleus, between the surface and its edge.
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, floor, 22, Math.PI, Math.PI + a);
      ctx.stroke();
      arrow(ctx, cx, floor, 44 * Math.cos(Math.PI + a), 44 * Math.sin(Math.PI + a), INK.accent, 2);
      disc(ctx, cx, floor, 6, INK.accent);
      label(ctx, `${fixed(angle, 0)}°`, cx + 18, floor - 14, INK.accent);
      label(ctx, `${fixed(100 * factor, factor < 0.1 ? 1 : 0)}% of a ball`, w / 2, 14, PHASE.liquid, 'center');
      label(ctx, 'drag up and down to change the angle', w / 2, h - 12, INK.dim, 'center');
    },
    [angle, factor],
  );
  const drag = useDrag((_x, y) => {
    const el = capRef.current;
    if (!el) return;
    const h = el.clientHeight;
    choose(clamp(Math.round(180 * (1 - (y - 30) / (h - 90))), 10, 180));
  });

  const to = safeSize(BULK) * 1.02;
  const top = clusterBarrier(BULK);
  const yLow = Math.min(-5, clusterEnergy(to, BULK));
  const hillRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, to], [yLow, top * 1.35], MARGIN);
      drawAxes(ctx, plot, niceTicks(0, to, 4), niceTicks(yLow, top * 1.35, 4), { xLabel: 'molecules in the nucleus', yLabel: 'free energy (kT)' });
      heading(ctx, plot, 'the same push, with and without the speck');
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      if (bulk.current) drawCrowd(ctx, plot, bulk.current, BULK, INK.measured, INK.free, to, 15);
      if (onSeed.current) drawCrowd(ctx, plot, onSeed.current, law, PHASE.liquid, INK.work, to, 15);
    },
    [tick, law],
  );
  const b = bulk.current;
  const s = onSeed.current;
  const nearest = EXAMPLES.reduce((best, e) => (Math.abs(e.value - angle) < Math.abs(best.value - angle) ? e : best));

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={capRef} className="h-[300px] w-full cursor-ns-resize touch-none" role="img" aria-label={`A nucleus on a surface, meeting it at ${angle} degrees: ${fixed(100 * factor, 0)} per cent of a ball.`} {...drag} />
        <canvas ref={hillRef} className="h-[300px] w-full" role="img" aria-label="Free energy of a nucleus against its size, in the bulk and on the surface, with clusters wandering on both." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={EXAMPLES} value={EXAMPLES.some((e) => e.value === angle) ? angle : -1} onValueChange={choose} aria-label="How the nucleus meets the surface" />
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.02)} onReset={restart} />
        </div>
        <LabeledSlider label="Contact angle (or drag on the picture)" value={angle} displayValue={`${fixed(angle, 0)}°`} min={10} max={180} onValueChange={choose} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(factor, 3)} label="(2 + cos θ)(1 − cos θ)²/4, share of the barrier left" tone="teal" />
          <DemoStat value={`${sig(criticalSize(law), 2)} of ${sig(criticalSize(BULK), 2)}`} label="molecules needed, with the speck and without" tone="cyan" />
          <DemoStat value={`${s.hits} and ${b.hits}`} label={`got away so far, of ${CROWD} with the speck and ${CROWD} without`} />
          <DemoStat value={`${sig(exactBulk / exactSeed, 2)} times`} label="shorter wait for each nucleus on the speck, exactly" tone="teal" />
        </div>
        <DemoCallout>{nearest.text}</DemoCallout>
        <Legend>
          <Key colour={INK.free}>hill without the speck</Key>
          <Key colour={INK.work}>hill on the speck</Key>
          <Key colour={INK.measured}>clusters in the open</Key>
          <Key colour={PHASE.liquid}>clusters on the speck</Key>
        </Legend>
        <DemoNote>
          The same model as in the first tab, with Δg = {fixed(G, 2)} and γ = {fixed(GAMMA, 2)} in kT. A nucleus on a flat surface is taken as a cap with the same radius of curvature as the ball, so it needs the same share of
          the molecules and of the barrier. There are far fewer places on specks than in the bulk, but a factor in the exponent nearly always wins. Near the foot of the hill, where a nucleus is one or two molecules, the picture of a cap is only a picture.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
