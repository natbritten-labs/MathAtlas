'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { massRatioFor, planDeltaV, planRocket, rocketDeltaV } from '@/lib/mechanics/collisions';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../Newton/shared';
import { clamp } from './shared';

/**
 * The rocket equation as a curve: speed gained against mass ratio, with a
 * point the reader drags along it, and underneath the same rocket built with
 * one, two or three stages. Everything here is the formula, evaluated by
 * `rocketDeltaV`, `massRatioFor` and `planDeltaV`.
 */

const MAX_RATIO = 20;
const ORBIT = 9.4; // km/s to low Earth orbit, losses included (approximate)
const STAGE_COLOURS = [INK.body, '#fdba74', '#fed7aa'];
const TOTAL = 100; // lift-off mass; only shares matter

export function RatioPanel() {
  const [ve, setVe] = useState(4.4);
  const [ratio, setRatio] = useState(4);
  const [target, setTarget] = useState(ORBIT);
  const [structure, setStructure] = useState(12);
  const [payload, setPayload] = useState(2);
  const dragging = useRef(false);
  const plotRef = useRef<((px: number) => number) | null>(null);

  const dv = rocketDeltaV(ve, ratio, 1);
  const share = 1 - 1 / ratio;
  const needed = massRatioFor(target, ve);
  const neededShare = 1 - 1 / needed;
  const staged = [1, 2, 3].map((n) => planDeltaV(planRocket(TOTAL, payload, n, structure / 100), ve));
  const totals = staged.map((parts) => parts.reduce((a, b) => a + b, 0));
  const enough = totals.findIndex((v) => v >= target);

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const top = 14;
      const plot = makePlot(width, height, [1, MAX_RATIO], [0, top], { left: 50, right: 14, top: 14, bottom: 78 });
      plotRef.current = plot.xInv;
      drawAxes(ctx, plot, [1, 5, 10, 15, 20], niceTicks(0, top, 5), {
        xLabel: 'mass ratio: mass at lift-off ÷ mass once empty',
        yLabel: 'speed gained (km/s)',
      });
      const points: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const r = 1 + ((MAX_RATIO - 1) * i) / 160;
        points.push([r, rocketDeltaV(ve, r, 1)]);
      }
      drawCurve(ctx, plot, points, INK.exact, 2.5);

      // Equal steps up for every doubling of the mass ratio.
      for (const r of [2, 4, 8, 16]) {
        const px = plot.x(r);
        const py = plot.y(rocketDeltaV(ve, r, 1));
        const from = plot.y(rocketDeltaV(ve, r / 2, 1));
        ctx.strokeStyle = INK.muted;
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(plot.x(r / 2), from);
        ctx.lineTo(px, from);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `×2: +${fixed(ve * Math.LN2, 2)}`, px + 5, Math.min(from - 7, (from + py) / 2 + 4), INK.dim);
      }

      // The speed wanted, and the ratio it takes.
      drawCurve(ctx, plot, [[1, target], [MAX_RATIO, target]], INK.text, 1.5, [6, 4]);
      label(ctx, `wanted: ${fixed(target, 1)} km/s`, plot.left + 6, plot.y(target) - 9, INK.text);
      if (needed <= MAX_RATIO) {
        drawCurve(ctx, plot, [[needed, 0], [needed, target]], INK.text, 1.5, [6, 4]);
        label(ctx, `ratio ${fixed(needed, 2)}`, plot.x(needed) + (needed > 14 ? -6 : 6), plot.y(0) - 10, INK.text, needed > 14 ? 'right' : 'left');
      }

      // The point the reader drags.
      const mx = plot.x(ratio);
      const my = plot.y(dv);
      disc(ctx, mx, my, 8, INK.velocity);
      disc(ctx, mx, my, 3, INK.background);
      label(ctx, `${fixed(dv, 2)} km/s`, mx + (ratio > 14 ? -12 : 12), my + 14, INK.velocity, ratio > 14 ? 'right' : 'left');

      // What that rocket is made of.
      const y = height - 26;
      const full = plot.width;
      ctx.fillStyle = INK.body;
      ctx.fillRect(plot.left, y, full * share, 18);
      ctx.fillStyle = INK.other;
      ctx.fillRect(plot.left + full * share, y, full * (1 - share), 18);
      label(ctx, `propellant ${fixed(share * 100, 1)}%`, plot.left + 6, y + 9, INK.text);
      label(ctx, `everything else ${fixed((1 - share) * 100, 1)}%`, plot.left + full - 6, y + 9, INK.text, 'right');
    },
    [ve, ratio, target],
  );

  const stageRef = useCanvas(
    (ctx, width, height) => {
      const longest = Math.max(target, ...totals) * 1.12;
      const plot = makePlot(width, height, [0, longest], [0, 1], { left: 74, right: 14, top: 26, bottom: 40 });
      label(ctx, 'the same rocket and payload, in one, two or three stages', 10, 12, INK.dim);
      drawAxes(ctx, plot, niceTicks(0, longest, 5), [], { xLabel: 'speed gained (km/s)' });
      const rowHeight = plot.height / 3;
      staged.forEach((parts, i) => {
        const y = plot.top + i * rowHeight + 6;
        label(ctx, i === 0 ? '1 stage' : `${i + 1} stages`, plot.left - 8, y + rowHeight / 2 - 6, INK.text, 'right');
        let at = 0;
        parts.forEach((part, j) => {
          const x0 = plot.x(at);
          const w = plot.x(at + part) - x0;
          ctx.fillStyle = STAGE_COLOURS[j];
          ctx.fillRect(x0, y, Math.max(0, w - 2), rowHeight - 12);
          at += part;
        });
        label(ctx, `${fixed(at, 2)} km/s`, plot.x(at) - 8, y + rowHeight / 2 - 6, INK.text, 'right');
      });
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(target), plot.top);
      ctx.lineTo(plot.x(target), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    [ve, target, structure, payload],
  );

  const pick = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    if (!plotRef.current) return;
    const [px] = pointerPos(ev);
    setRatio(clamp(Math.round(plotRef.current(px) * 10) / 10, 1, MAX_RATIO));
  };
  const drag = {
    onPointerDown: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      ev.currentTarget.setPointerCapture(ev.pointerId);
      dragging.current = true;
      pick(ev);
    },
    onPointerMove: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      if (dragging.current) pick(ev);
    },
    onPointerUp: () => {
      dragging.current = false;
    },
    onPointerCancel: () => {
      dragging.current = false;
    },
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={curveRef}
          className="h-[340px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label={`Speed gained against mass ratio, a logarithmic curve. At a mass ratio of ${fixed(ratio, 1)} and an exhaust speed of ${fixed(ve, 1)} kilometres per second the rocket gains ${fixed(dv, 2)} kilometres per second. Gaining ${fixed(target, 1)} needs a ratio of ${fixed(needed, 2)}`}
          {...drag}
        />
        <canvas
          ref={stageRef}
          className="h-[200px] w-full"
          role="img"
          aria-label={`Bars of the speed gained with one, two and three stages: ${totals.map((v) => fixed(v, 2)).join(', ')} kilometres per second`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRatio(clamp(Math.round(needed * 10) / 10, 1, MAX_RATIO))} disabled={needed > MAX_RATIO}>
            Move the point to the wanted speed
          </ActionButton>
          <ActionButton
            onClick={() => {
              setVe(4.4);
              setTarget(ORBIT);
              setStructure(12);
              setPayload(2);
            }}
          >
            Low Earth orbit on hydrogen and oxygen
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Exhaust speed" value={ve} displayValue={`${fixed(ve, 1)} km/s`} min={2} max={4.5} step={0.1} onValueChange={setVe} />
          <LabeledSlider label="Mass ratio at the point" value={ratio} displayValue={fixed(ratio, 1)} min={1} max={MAX_RATIO} step={0.1} onValueChange={setRatio} />
          <LabeledSlider label="Speed wanted" value={target} displayValue={`${fixed(target, 1)} km/s`} min={1} max={13} step={0.1} onValueChange={setTarget} />
          <LabeledSlider label="Tanks and engines, as a share of each stage" value={structure} displayValue={`${structure}%`} min={4} max={20} step={1} onValueChange={setStructure} />
          <LabeledSlider label="Payload, as a share of lift-off mass" value={payload} displayValue={`${fixed(payload, 1)}%`} min={0.5} max={10} step={0.5} onValueChange={setPayload} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(dv, 3)} km/s`} label="speed gained at the point: exhaust speed × ln(mass ratio)" tone="blue" />
          <DemoStat value={sig(needed, 4)} label={`mass ratio needed for ${fixed(target, 1)} km/s`} />
          <DemoStat value={`${fixed(neededShare * 100, 1)}%`} label="of the lift-off mass must then be propellant" />
          <DemoStat value={totals.map((v) => fixed(v, 1)).join(' / ')} label="speed gained with 1 / 2 / 3 stages (km/s)" tone="teal" />
        </div>
        <DemoCallout>
          To gain {fixed(target, 1)} km/s with an exhaust of {fixed(ve, 1)} km/s, propellant has to be{' '}
          {fixed(neededShare * 100, 1)}% of the rocket. Tanks, engines and payload share the other{' '}
          {fixed((1 - neededShare) * 100, 1)}%.{' '}
          {enough === 0
            ? `With ${fixed(payload, 1)}% payload and tanks and engines at ${structure}% of each stage, a single stage already reaches ${fixed(totals[0], 2)} km/s.`
            : enough > 0
              ? `With ${fixed(payload, 1)}% payload and tanks and engines at ${structure}% of each stage, one stage falls short at ${fixed(totals[0], 2)} km/s, and ${enough === 1 ? 'two' : 'three'} stages get there: ${fixed(totals[enough], 2)} km/s.`
              : `With ${fixed(payload, 1)}% payload and tanks and engines at ${structure}% of each stage, even three stages fall short, at ${fixed(totals[2], 2)} km/s.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>rocket equation</Key>
          <Key colour={INK.velocity}>the point you drag</Key>
          <Key colour={INK.text} dashed>
            speed wanted, and the ratio it takes
          </Key>
          <Key colour={INK.body}>propellant; first stage (paler: later stages)</Key>
          <Key colour={INK.other}>tanks, engines and payload</Key>
        </Legend>
        <DemoNote>
          Reaching low Earth orbit takes about 9.4 km/s, counting what is lost to gravity and air on the way up; the exact
          figure depends on the rocket and its path. Hydrogen and oxygen give an exhaust of about 4.4 km/s, near the
          best of the chemical fuels. The curve and bars are the formula in free space. Idealised: every stage has the
          same exhaust speed and the same share of tanks and engines, and the stages are sized for the greatest total
          speed.
        </DemoNote>
      </DemoControls>
    </>
  );
}
