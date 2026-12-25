'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { COULOMB_1785, balanceAngle, balanceTorque, misfit, strengthFor, worst } from '@/lib/electromagnetism/coulomb';
import { DEG, DemoCallout, Grips, INK, Key, Legend, arrow, clamp, disc, drawAxes, drawCharge, drawCurve, fmt, label, line, makePlot, tick, useCanvas, useOverlay, useRedraw, useSimLoop } from '../shared/kit';

/** Coulomb's torsion balance: twist the wire against the push, read the angle, find the law. */

const STRENGTH = strengthFor(2);

export function CoulombBalanceDemo() {
  const [knob, setKnob] = useState(0);
  const [n, setN] = useState(1.5);
  const [readings, setReadings] = useState<{ apart: number; twist: number }[]>([]);
  const arm = useRef({ angle: 80, speed: 0 });
  const [now, redraw] = useRedraw();
  const [box, w, h] = useOverlay();
  const rest = balanceAngle(knob, 2, STRENGTH);
  const stacked = w < 640;
  const dial = stacked ? { x: w / 2, y: h * 0.27, r: Math.min(w * 0.36, h * 0.21) } : { x: w * 0.25, y: h / 2, r: Math.min(w * 0.2, h * 0.39) };

  useSimLoop(
    (dt) => {
      const a = arm.current;
      if (Math.abs(a.angle - rest) < 0.02 && Math.abs(a.speed) < 0.02) return;
      for (let i = 0; i < 4; i++) {
        a.speed += (dt / 4) * (-26 * (a.angle - rest) - 4.5 * a.speed);
        a.angle = clamp(a.angle + (dt / 4) * a.speed, 4, 175);
      }
      redraw();
    },
    true,
    box,
  );
  const settled = Math.abs(arm.current.angle - rest) < 0.3 && Math.abs(arm.current.speed) < 0.5;
  // The fixed ball sits at the top of the dial; angles run clockwise.
  const at = (deg: number, r: number): [number, number] => [dial.x + r * Math.sin(deg * DEG), dial.y - r * Math.cos(deg * DEG)];
  const knobAngle = -knob;

  const ref = useCanvas(
    (ctx, cw, ch) => {
      if (!w) return;
      const { x, y, r } = dial;
      const g = ctx.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r * 1.12);
      g.addColorStop(0, 'rgba(148, 163, 184, 0.16)');
      g.addColorStop(1, 'rgba(148, 163, 184, 0.04)');
      disc(ctx, x, y, r * 1.12, g as unknown as string);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.12, 0, 2 * Math.PI);
      ctx.stroke();
      for (let d = 0; d < 360; d += 10) {
        const long = d % 30 === 0;
        line(ctx, ...at(d, r * (long ? 1.04 : 1.07)), ...at(d, r * 1.12), INK.muted, 1);
        if (long && d <= 180 && d > 0) label(ctx, `${d}°`, ...at(d, r * 1.25), INK.dim, 'center');
      }
      const a = arm.current.angle;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.45, -Math.PI / 2, -Math.PI / 2 + a * DEG);
      ctx.stroke();
      line(ctx, ...at(a, r), ...at(a + 180, r * 0.8), INK.metal, 3);
      disc(ctx, ...at(a + 180, r * 0.8), 6, INK.metal);
      drawCharge(ctx, ...at(0, r), 11, 1);
      drawCharge(ctx, ...at(a, r), 11, 1);
      // The knob on top, its pointer turned the other way.
      disc(ctx, x, y, r * 0.24, '#1e2238');
      ctx.strokeStyle = INK.force;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.24, 0, 2 * Math.PI);
      ctx.stroke();
      arrow(ctx, x, y, ...at(knobAngle, r * 0.22), INK.force, 2.5);
      label(ctx, `${fmt(a, 1)}°`, ...at(a / 2, r * 0.62), INK.measured, 'center', 'bold 14px ui-sans-serif, system-ui');

      ctx.save();
      const pw = stacked ? cw : cw * 0.5;
      const ph = stacked ? ch * 0.46 : ch;
      ctx.translate(stacked ? 0 : cw * 0.5, stacked ? ch * 0.54 : 0);
      const lx = Math.log10;
      const p = makePlot(pw, ph, [lx(6), lx(60)], [lx(15), lx(1500)], { left: 52, right: 14, top: 30, bottom: 42 });
      drawAxes(ctx, p, [8, 15, 30, 60].map(lx), [30, 100, 300, 1000].map(lx), { xLabel: 'angle between the balls (°)', fmtX: (v) => tick(Math.round(10 ** v)), fmtY: (v) => tick(Math.round(10 ** v)) });
      label(ctx, 'total twist of the wire (°), standing for the force', p.left, 14, INK.dim);
      const s = strengthFor(n);
      drawCurve(ctx, p, Array.from({ length: 60 }, (_, i) => { const d = 6 * 10 ** (i / 59); return [lx(d), lx(s * balanceTorque(d, n))] as [number, number]; }), INK.exact, 2, [6, 4]);
      for (const q of readings) disc(ctx, p.x(lx(q.apart)), p.y(lx(q.twist)), 4.5, INK.measured);
      for (const c of COULOMB_1785) {
        const [cx, cy] = [p.x(lx(c.apart)), p.y(lx(c.twist))];
        ctx.strokeStyle = INK.power;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(cx - 6, cy - 6, 12, 12);
      }
      ctx.restore();
    },
    [now, knob, n, readings, w, h],
  );

  const err = misfit(n);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[620px] w-full sm:h-[440px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`The balls rest ${fmt(rest, 1)} degrees apart with the knob turned ${fmt(knob, 0)} degrees`} />
        {w > 0 && (
          <Grips
            grips={[{ x: at(knobAngle, dial.r * 0.24)[0], y: at(knobAngle, dial.r * 0.24)[1], name: 'Knob at the top of the wire', value: `turned ${fmt(knob, 0)} degrees`, colour: INK.force, size: 52 }]}
            onMove={(_, x, y) => {
              // Follow the hand round, turn after turn.
              const a = Math.atan2(x - dial.x, dial.y - y) / DEG;
              const d = ((((-a - knob) % 360) + 540) % 360) - 180;
              setKnob(clamp(knob + d, 0, 720));
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Knob turned" value={Math.round(knob)} displayValue={`${fmt(knob, 0)}°`} min={0} max={720} onValueChange={setKnob} />
          <LabeledSlider label="Exponent of the law to try, force ∝ 1/r^n" aria-label="Exponent n" value={n} displayValue={`n = ${fmt(n, 2)}`} min={1} max={3} step={0.05} onValueChange={setN} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setReadings([...readings.slice(-19), { apart: rest, twist: knob + rest }])} disabled={!settled}>Record reading</ActionButton>
          <ActionButton onClick={() => setKnob(126)}>Coulomb’s 126°</ActionButton>
          <ActionButton onClick={() => setKnob(567)}>Coulomb’s 567°</ActionButton>
          <ActionButton onClick={() => setReadings([])} disabled={!readings.length}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(rest, 1)}°`} label="balls come to rest apart" />
          <DemoStat value={`${fmt(knob + rest, 0)}°`} label="twist in the wire: knob plus arm" />
          <DemoStat value={`${fmt(err * 100, 0)}%`} label="typical miss of the dashed law" />
        </div>
        <DemoCallout>
          {Math.abs(n - 2) < 0.08 ? (
            <>With n = {fmt(n, 2)} the dashed line stays within {fmt(Math.ceil(worst(n) * 100), 0)}% of all three of Coulomb’s readings. With the balls closest, half a degree of error is worth 12% by itself. In an inverse square law, half the distance means four times the force.</>
          ) : n < 2 ? (
            <>With n = {fmt(n, 2)} the force would grow too gently as the balls close in. The line, pinned to his first reading, runs below the other two.</>
          ) : (
            <>With n = {fmt(n, 2)} the force would grow too steeply. The line, pinned to his first reading, runs above the other two.</>
          )}
          {readings.length ? '' : ' Turn the knob, let the arm settle and record a few readings of your own.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.power}>Coulomb’s three readings, 1785 (squares)</Key>
          <Key colour={INK.measured} dot>your readings</Key>
          <Key colour={INK.exact} dashed>the law you are trying</Key>
        </Legend>
        <DemoNote>
          Seen from above. One ball is fixed, the other hangs on a fine wire, and both carry the same charge. The twist stands for the force because a wire’s resistance to twisting is proportional to the angle. The balance here follows an inverse square law and allows for the angle at which the push meets the arm. Readings
          from Coulomb’s first memoir on electricity, 1785: 36° with no turn of the knob, 18° at 126°, 8½° at 567°. Historians have found his results hard to repeat with his apparatus.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
