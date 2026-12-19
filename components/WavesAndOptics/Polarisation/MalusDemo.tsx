'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { apply, intensity, linear, malus, polariser } from '@/lib/waves/polarisation';
import { arrow } from '@/components/Mechanics/shared/canvas';
import { CanvasBox, DEG, INK, Key, Legend, PlayButtons, cssPoint, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Polarised light meeting a polariser the reader turns. The field arrow swings along one line; the
 * polariser passes only the part of it along its own axis. Intensity is computed with Jones
 * matrices and plotted against the angle, beside Malus's cos².
 */

export function MalusDemo() {
  const [deg, setDeg] = useState(35);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const t = useRef(0);
  useSimLoop(
    (dt) => {
      t.current += dt * 2.4;
      redraw();
    },
    running,
    box,
  );

  // Incoming light vibrates vertically (90° from the x axis); the polariser's axis is turned by deg from that.
  const axis = (90 - deg) * DEG;
  const out = useMemo(() => apply(polariser(axis), linear(90 * DEG)), [axis]);
  const passed = intensity(out);
  const measured = useMemo(() => {
    const pts: [number, number][] = [];
    for (let a = 0; a <= 180; a += 7.5) pts.push([a, intensity(apply(polariser((90 - a) * DEG), linear(90 * DEG)))]);
    return pts;
  }, []);

  const geo = (width: number) => {
    const r = Math.min(58, width * 0.135);
    return { r, cy: 88, xs: [width * 0.17, width * 0.5, width * 0.83] };
  };
  const ref = useCanvas(
    (ctx, width, height) => {
      const g = geo(width);
      const swing = Math.cos(t.current);
      const ring = (x: number, colour: string) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, g.cy, g.r, 0, 2 * Math.PI);
        ctx.stroke();
      };
      // 1: the light before.
      ring(g.xs[0], INK.grid);
      line(ctx, g.xs[0], g.cy - g.r, g.xs[0], g.cy + g.r, INK.waveSoft, 2);
      arrow(ctx, g.xs[0], g.cy, 0, -g.r * 0.95 * swing, INK.wave, 3);
      // 2: the polariser, with its axis and the arrow split in two.
      ring(g.xs[1], INK.matter);
      ctx.save();
      ctx.beginPath();
      ctx.arc(g.xs[1], g.cy, g.r, 0, 2 * Math.PI);
      ctx.clip();
      ctx.fillStyle = INK.matterSoft;
      ctx.fillRect(g.xs[1] - g.r, g.cy - g.r, 2 * g.r, 2 * g.r);
      const ux = Math.cos(axis);
      const uy = -Math.sin(axis);
      for (let k = -5; k <= 5; k++) {
        const ox = g.xs[1] - uy * k * g.r * 0.2;
        const oy = g.cy + ux * k * g.r * 0.2;
        line(ctx, ox - ux * g.r * 1.2, oy - uy * g.r * 1.2, ox + ux * g.r * 1.2, oy + uy * g.r * 1.2, 'rgba(148,163,184,0.45)', 1);
      }
      ctx.restore();
      const a = g.r * 0.95 * swing;
      const along = Math.cos(deg * DEG);
      arrow(ctx, g.xs[1], g.cy, 0, -a, INK.waveSoft, 2);
      arrow(ctx, g.xs[1], g.cy, ux * a * along, uy * a * along, INK.measured, 3);
      disc(ctx, g.xs[1] + ux * g.r, g.cy + uy * g.r, 7, INK.drive);
      // 3: the light after.
      ring(g.xs[2], INK.grid);
      ctx.globalAlpha = Math.max(0.15, passed);
      disc(ctx, g.xs[2], g.cy, g.r, 'rgba(232, 121, 249, 0.35)');
      ctx.globalAlpha = 1;
      arrow(ctx, g.xs[2], g.cy, ux * a * along, uy * a * along, INK.wave, 3);
      label(ctx, 'before', g.xs[0], 14, INK.wave, 'center');
      label(ctx, 'polariser (turn it)', g.xs[1], 14, INK.drive, 'center');
      label(ctx, 'after', g.xs[2], 14, INK.wave, 'center');
      const plot = makePlot(width, height, [0, 180], [0, 1.05], { left: 44, right: 16, top: 190, bottom: 40 });
      drawAxes(ctx, plot, [0, 45, 90, 135, 180], [0, 0.5, 1], { xLabel: 'angle between light and polariser', fmtX: (v) => `${v}°`, fmtY: (v) => `${Math.round(v * 100)}%` });
      const exact: [number, number][] = [];
      for (let x = 0; x <= 180; x += 2) exact.push([x, malus(x * DEG)]);
      drawCurve(ctx, plot, exact, INK.exact, 1.5, [6, 4]);
      for (const [x, y] of measured) disc(ctx, plot.x(x), plot.y(y), 2.5, INK.measured);
      disc(ctx, plot.x(deg), plot.y(passed), 6, INK.measured);
      label(ctx, 'brightness after the polariser', plot.left, 176, INK.measured);
    },
    [tick, deg, passed],
  );
  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = geo(e.currentTarget.clientWidth);
    const [px, py] = cssPoint(e);
    const a = Math.atan2(g.cy - py, px - g.xs[1]) / DEG;
    setDeg(Math.round((((90 - a) % 180) + 180) % 180));
  };
  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      const g = geo(e.currentTarget.clientWidth);
      const [px, py] = cssPoint(e);
      if (Math.hypot(px - g.xs[1], py - g.cy) > g.r + 24) return null;
      aim(e);
      return true;
    },
    onMove: aim,
  });

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} {...drag} className="h-[380px] w-full cursor-pointer touch-pinch-zoom" role="img" aria-label={`Vertically polarised light through a polariser turned by ${deg} degrees; ${fmt(passed * 100, 0)} per cent gets through`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} />
        <LabeledSlider label="Angle of the polariser" value={deg} displayValue={`${deg}°`} min={0} max={180} step={1} onValueChange={setDeg} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(Math.abs(Math.cos(deg * DEG)), 3)} label="height of the wave let through, |cos θ|" />
          <DemoStat value={`${fmt(passed * 100, 1)}%`} label="brightness, from the fields" tone="amber" />
          <DemoStat value={`${fmt(malus(deg * DEG) * 100, 1)}%`} label="Malus’s law, cos² θ" tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(deg - 90) < 3 ? (
            <>Crossed. The light has no part along the polariser’s axis, so nothing gets through.</>
          ) : deg < 5 || deg > 175 ? (
            <>Lined up: all of the light passes an ideal polariser. Real ones absorb a little.</>
          ) : (
            <>
              The arrow splits into a part along the axis, which passes, and a part across it, which is absorbed. The part that passes is cos θ as tall, and brightness goes as the square. What comes out vibrates along the polariser’s axis, not along the
              old direction.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>electric field of the light</Key>
          <Key colour={INK.measured}>part along the axis; brightness</Key>
          <Key colour={INK.exact} dashed>
            cos² θ
          </Key>
        </Legend>
        <DemoNote>Seen facing the oncoming light, with its vibration slowed about 10¹⁵ times. Brightness is computed by multiplying Jones vectors by the polariser’s matrix. Ideal polarisers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
