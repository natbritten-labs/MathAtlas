'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { osCollapse } from '@/lib/black-holes/collapse';
import { M_SUN, formatDuration, timeUnit } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, drawHole, fmt, label, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Oppenheimer and Snyder's collapsing star (1939): a ball of pressureless dust released from rest.
 * Its surface falls like a single particle; inside, the event horizon appears at the centre before
 * the surface reaches r = 2M and grows outwards to meet it there.
 */

const SAMPLES = 600;
const SUN_SECONDS = timeUnit(10 * M_SUN);

export function CollapseDemo() {
  const [R0, setR0] = useState(6);
  const [running, setRunning] = useState(false);
  const k = useRef(0);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const model = useMemo(() => osCollapse(R0, SAMPLES), [R0]);
  const s = model.samples[Math.max(0, Math.min(SAMPLES, Math.round(k.current)))];
  const total = model.samples[SAMPLES].tau;
  const tauAt = (eta: number) => Math.sqrt(R0 ** 3 / 8) * (eta + Math.sin(eta));
  const tauBirth = tauAt(model.etaBirth);
  const tauCross = tauAt(model.etaHorizon);

  useSimLoop(
    (dt) => {
      k.current = Math.min(SAMPLES, k.current + dt * (SAMPLES / 7));
      if (k.current >= SAMPLES) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const picRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const scale = (Math.min(width, height) / 2 - 10) / R0;
      ctx.save();
      ctx.fillStyle = 'rgba(45, 212, 191, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0.5, s.surface * scale), 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = INK.gr;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0.5, s.surface * scale), 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 2 * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      if (Number.isFinite(s.horizon)) drawHole(ctx, cx, cy, Math.max(0.5, s.horizon * scale));
      if (k.current >= SAMPLES) disc(ctx, cx, cy, 3, INK.captured);
      label(ctx, 'r = 2M', cx + 2 * scale + 4, cy - 4, INK.dim);
    },
    [tick, R0, model],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, total], [0, R0], { left: 40, right: 12, top: 12, bottom: 40 });
      const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * total);
      drawAxes(ctx, plot, ticks, [0, 2, R0].filter((v, i, a) => a.indexOf(v) === i), { xLabel: 'proper time of the star (M)', yLabel: 'r (M)', fmtX: (v) => fmt(v, 0), fmtY: (v) => fmt(v, 0) });
      drawCurve(ctx, plot, [[0, 2], [total, 2]], INK.muted, 1, [3, 4]);
      drawCurve(ctx, plot, model.samples.map((p) => [p.tau, p.surface] as [number, number]), INK.gr, 2.4);
      drawCurve(ctx, plot, model.samples.filter((p) => Number.isFinite(p.horizon)).map((p) => [p.tau, p.horizon] as [number, number]), INK.horizonEdge, 2.4);
      drawCurve(ctx, plot, [[s.tau, 0], [s.tau, R0]], INK.dim, 1, [2, 3]);
      disc(ctx, plot.x(s.tau), plot.y(s.surface), 5, INK.gr);
      if (Number.isFinite(s.horizon)) disc(ctx, plot.x(s.tau), plot.y(s.horizon), 4, INK.horizonEdge);
    },
    [tick, model, total, R0],
  );

  const phase = !Number.isFinite(s.horizon) ? 'before' : s.eta < model.etaHorizon ? 'growing' : s.eta < Math.PI ? 'inside' : 'end';

  return (
    <DemoFrame>
      <div ref={box} className="grid gap-3 sm:grid-cols-2">
        <CanvasBox>
          <canvas ref={picRef} className="h-[260px] w-full" role="img" aria-label={`Collapsing star of initial radius ${fmt(R0, 1)} M: surface at ${fmt(s.surface, 2)} M`} />
        </CanvasBox>
        <CanvasBox>
          <canvas ref={plotRef} className="h-[260px] w-full" role="img" aria-label="Surface radius and event horizon radius against proper time" />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Starting radius of the star"
          value={R0}
          displayValue={`${fmt(R0, 1)} M`}
          min={3}
          max={20}
          step={0.1}
          onValueChange={(v) => {
            setR0(v);
            k.current = 0;
            setRunning(false);
            redraw();
          }}
        />
        <PlayButtons
          running={running}
          onToggle={() => {
            if (k.current >= SAMPLES) k.current = 0;
            setRunning(!running);
          }}
          onReset={() => {
            k.current = 0;
            setRunning(false);
            redraw();
          }}
        />
        <LabeledSlider
          label="Proper time"
          value={k.current}
          displayValue={`${fmt(s.tau, 2)} M`}
          min={0}
          max={SAMPLES}
          step={1}
          onValueChange={(v) => {
            k.current = v;
            setRunning(false);
            redraw();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(s.surface, 3)} M`} label="surface radius" tone="teal" />
          <DemoStat value={Number.isFinite(s.horizon) ? `${fmt(s.horizon, 3)} M` : 'not yet'} label="event horizon" />
          <DemoStat value={`${fmt(tauCross - tauBirth, 2)} M`} label="horizon born before the surface crosses" />
          <DemoStat value={formatDuration(total * SUN_SECONDS)} label="whole collapse, 10 M☉ star" />
        </div>
        <DemoCallout>
          {phase === 'before' ? (
            <>
              The star falls inwards with no pressure to stop it. Its surface moves exactly like a single particle dropped from {fmt(R0, 1)}M. No horizon exists yet: light from anywhere in the star can still
              escape. Press Play.
            </>
          ) : phase === 'growing' ? (
            <>
              A horizon has appeared at the centre, inside the star, while the surface is still at {fmt(s.surface, 2)}M. Light from the middle can no longer get out, though nothing there has changed
              locally. The horizon grows to meet the surface at exactly 2M.
            </>
          ) : phase === 'inside' ? (
            <>
              The whole star is inside the horizon at 2M. Seen from far away its surface seems to hover just above 2M, redder and dimmer, as in Falling In; for the star itself the end comes in{' '}
              {fmt(total - s.tau, 2)}M of proper time.
            </>
          ) : (
            <>The star has reached r = 0. What remains outside is exactly the Schwarzschild geometry of mass M: a black hole, with no trace of the star but its mass.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>surface of the star</Key>
          <Key colour={INK.horizonEdge}>event horizon</Key>
          <Key colour={INK.muted} dashed>
            r = 2M
          </Key>
        </Legend>
        <DemoNote>
          Inside, the dust is a closed universe in miniature with scale factor a(η) = (a<sub>m</sub>/2)(1 + cos η); its surface follows the same cycloid as a particle falling from rest at R₀. The event horizon is
          the outgoing light ray that reaches the surface exactly as it crosses 2M, traced back to the centre. Real stars have pressure and spin, and collapse in a supernova rather than from rest; the
          geometry of the result is the same.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
