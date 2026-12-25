'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { combine, viewWire } from '@/lib/electromagnetism/boost';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, arrow, disc, drawAxes, drawCharge, drawCurve, fmt, label, line, panel, tick, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** A neutral wire that is charged for someone else: magnetism as electricity seen from the side. */

const LINE = 1e-9;
const GAP = 0.01;
/** Pixels between charges of one kind in the laboratory. */
const APART = 46;
const gamma = (b: number) => 1 / Math.sqrt(1 - b * b);

export function RideTheWireDemo() {
  const [drift, setDrift] = useState(0.6);
  const [u, setU] = useState(0.6);
  const [me, setMe] = useState(0);
  const [sign, setSign] = useState(1);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [frame, redraw] = useRedraw();
  const pos = useRef({ plus: 0, minus: 0, charge: 0.4 });
  const minusHere = combine(drift, -me);
  const chargeHere = combine(u, -me);
  useSimLoop(
    (dt) => {
      const s = 110 * dt;
      pos.current.plus += -me * s;
      pos.current.minus += minusHere * s;
      pos.current.charge = (((pos.current.charge + (chargeHere * s) / Math.max(1, w) + 0.06) % 1.12) + 1.12) % 1.12 - 0.06;
      redraw();
    },
    running,
    box,
  );
  const see = (f: number) => viewWire(LINE, drift, u, f, sign * 1e-9, GAP);
  const now = see(me);
  /** Forces compared with one natural size: the magnetic push on the charge at these speeds of light. */
  const unit = Math.abs(viewWire(LINE, 0.9, 0.9, 0, 1e-9, GAP).total);
  const curves = useMemo(() => {
    const f = Array.from({ length: 121 }, (_, i) => -0.9 + (1.8 * i) / 120);
    const v = f.map((q) => viewWire(LINE, drift, u, q, sign * 1e-9, GAP));
    return { E: v.map((q, i) => [f[i], q.electric / unit] as [number, number]), B: v.map((q, i) => [f[i], q.magnetic / unit] as [number, number]), all: v.map((q, i) => [f[i], q.total / unit] as [number, number]) };
  }, [drift, u, sign, unit]);
  const most = Math.max(0.3, ...[...curves.E, ...curves.B].map((q) => Math.abs(q[1]))) * 1.08;
  const wireY = Math.round(h * 0.17);
  const top = Math.round(h * 0.54);
  const chart = panel(w, h, { x: 0, y: top, w, h: h - top }, [-0.9, 0.9], [-most, most]);
  const canvas = useCanvas(
    (ctx) => {
      if (!w || h < 200) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = INK.metalSoft;
      ctx.fillRect(0, wireY - 30, w, 60);
      line(ctx, 0, wireY - 30, w, wireY - 30, INK.metal, 1.5);
      line(ctx, 0, wireY + 30, w, wireY + 30, INK.metal, 1.5);
      const row = (gap: number, at: number, y: number, q: number) => {
        const start = (((at % gap) + gap) % gap) - gap;
        for (let x = start; x < w + gap; x += gap) drawCharge(ctx, x, y, 8.5, q);
      };
      row(APART / gamma(me), pos.current.plus, wireY - 13, 1);
      row((APART * gamma(drift)) / gamma(minusHere), pos.current.minus, wireY + 14, -1);
      const cx = pos.current.charge * w;
      const cy = wireY + 30 + (top - wireY - 30) * 0.5;
      const L = 0.42 * (top - wireY - 30);
      // A soft floor keeps small forces visible as arrows and none as nothing.
      const long = (f: number) => (Math.abs(f) < 1e-3 * unit ? 0 : -Math.sign(f) * Math.min(1, Math.sqrt(Math.abs(f) / unit)) * L);
      const push = (x: number, f: number, colour: string) => arrow(ctx, x, cy, x, cy - long(f), colour, 4);
      // Side by side when there are two, straight from the charge when there is one.
      const aside = long(now.electric) && long(now.magnetic) ? 20 : 0;
      push(cx - aside, now.electric, INK.E);
      push(cx + aside, now.magnetic, INK.B);
      drawCharge(ctx, cx, cy, 13, sign);
      const free = now.total > 0 ? 22 : -22;
      if (Math.abs(chargeHere) > 0.01) arrow(ctx, cx, cy - free, cx + 54 * chargeHere, cy - free, INK.force, 2.2);
      const xs = [-0.6, -0.3, 0, 0.3, 0.6];
      drawAxes(ctx, chart, xs, [-1, -0.5, 0, 0.5, 1].filter((v) => Math.abs(v) < most), { xLabel: 'your own speed along the wire, in units of c', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'push on the charge, away from the wire (scaled)');
      line(ctx, chart.left, chart.y(0), chart.left + chart.width, chart.y(0), INK.axis, 1.2);
      drawCurve(ctx, chart, curves.E, INK.E, 2.4);
      drawCurve(ctx, chart, curves.B, INK.B, 2.4);
      drawCurve(ctx, chart, curves.all, INK.force, 2.2, [7, 5]);
      line(ctx, chart.x(me), chart.top, chart.x(me), chart.top + chart.height, INK.measured, 1.5);
      disc(ctx, chart.x(me), chart.y(now.electric / unit), 5, INK.E);
      disc(ctx, chart.x(me), chart.y(now.magnetic / unit), 5, INK.B);
      disc(ctx, chart.x(me), chart.y(now.total / unit), 5, INK.force);
      if (me === 0) label(ctx, 'the wire at rest', w - 10, wireY - 40, INK.dim, 'right');
    },
    [w, h, frame, me, drift, u, sign, curves],
  );
  const net = now.net / LINE;
  const riding = Math.abs(chargeHere) < 0.006;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[480px] w-full overflow-hidden sm:h-[540px]" style={{ background: INK.background }}>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`A wire and a charge beside it, seen by someone moving at ${fmt(me, 2)} of the speed of light. The wire's net charge is ${fmt(100 * net, 0)} percent of its positive charge at rest.`} />
      </div>
      <DemoControls>
        <LabeledSlider label="Your own speed along the wire" value={me} displayValue={`${fmt(me, 2)} c`} min={-0.9} max={0.9} step={0.01} onValueChange={setMe} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the electrons in the wire" value={drift} displayValue={`${fmt(drift, 2)} c`} min={-0.9} max={0.9} step={0.01} onValueChange={setDrift} />
          <LabeledSlider label="Speed of the charge outside" value={u} displayValue={`${fmt(u, 2)} c`} min={-0.9} max={0.9} step={0.01} onValueChange={setU} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <ActionButton onClick={() => setMe(0)}>Stand by the wire</ActionButton>
          <ActionButton primary onClick={() => setMe(u)}>Ride with the charge</ActionButton>
          <OptionGroup aria-label="Charge outside" options={[{ value: 1, label: 'Positive charge' }, { value: -1, label: 'Negative charge' }]} value={sign} onValueChange={setSign} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Math.abs(net) < 0.005 ? 'none' : `${net > 0 ? '+' : '−'}${fmt(Math.abs(100 * net), 0)}%`} label="net charge of the wire, against its positive charge at rest" />
          <DemoStat value={fmt(now.electric / unit, 3)} label="electric push" />
          <DemoStat value={fmt(now.magnetic / unit, 3)} label="magnetic push" />
        </div>
        <DemoCallout>
          {Math.abs(u * drift) < 0.004 ? (
            <>
              With {Math.abs(u) < 0.006 ? 'the charge at rest beside the wire' : 'no current in the wire'}, someone beside the wire finds no push at all, and so nobody else can find one either. {Math.abs(now.electric / unit) > 0.02 ? 'You see an electric push and a magnetic one, and they cancel.' : ''} Give both the charge and the electrons some speed.
            </>
          ) : me === 0 ? (
            <>Beside the wire you count as many electrons as positive ions to the metre. There is no electric field. The {sign * drift * u < 0 ? 'pull' : 'push away'} on the moving charge is purely magnetic. Now ride with the charge.</>
          ) : riding ? (
            <>For you the charge is at rest, so no magnetic force can act on it. But lengths along the motion have shrunk by different amounts for ions and electrons, and the wire is no longer neutral. The same force is there, and it is electric.</>
          ) : (
            <>At this speed you see some of each. The two parts change with your own speed, and together they always move the charge in the same way.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos} dot>positive ions, fixed in the wire</Key>
          <Key colour={INK.neg} dot>electrons</Key>
          <Key colour={INK.E}>electric push</Key>
          <Key colour={INK.B}>magnetic push</Key>
          <Key colour={INK.force} dashed>the two together</Key>
        </Legend>
        <DemoNote>
          The total changes a little from one observer to the next because a force across the motion is divided by the factor γ of the moving charge; allow for that and all agree exactly. Arrows are drawn by the square root of the force. In a real copper wire the electrons drift at well under a millimetre a second and the mismatch is absurdly small, but there are so many electrons that it still turns motors.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
