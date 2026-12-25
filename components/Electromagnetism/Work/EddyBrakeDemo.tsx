'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { eddies, makePlate, type Eddies } from '@/lib/electromagnetism/eddy';
import { RESISTIVITY } from '@/lib/electromagnetism/constants';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, above, arrow, clamp, cssPoint, disc, drawAxes, drawCurve, fmt, panel, sci, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** A metal plate swinging through a magnet, and what slots cut in it do to the brake. */

const NX = 48;
const NY = 40;
/** The plate is 12 cm by 10 cm, 4 mm thick, hung so that its middle is 36 cm below the pivot. */
const CELL = 0.12 / NX;
const THICK = 0.004;
const ARM = 0.36;
const POLE = 0.02;
const DENSITY = 2700;
const G = 9.80665;
const WINDOW = 8;
/** How far out it is let go, radians. */
const START = 0.62;
type Shape = 'solid' | 'comb' | 'sealed' | 'holes' | 'own';
const inside = (i: number, j: number) => i > 0 && j > 0 && i < NX - 1 && j < NY - 1;
const cell = (f: (i: number, j: number) => boolean) => Uint8Array.from({ length: NX * NY }, (_, k) => (inside(k % NX, Math.floor(k / NX)) && f(k % NX, Math.floor(k / NX)) ? 1 : 0));
const SHAPES: Record<Exclude<Shape, 'own'>, () => Uint8Array> = {
  solid: () => cell(() => true),
  comb: () => cell((i, j) => i % 6 !== 3 || j < 7),
  sealed: () => cell((i, j) => i % 6 !== 3 || j < 7 || j > NY - 8),
  holes: () => cell((i, j) => Math.hypot(((i + 3) % 8) - 3.5, ((j + (Math.floor((i + 3) / 8) % 2) * 4) % 8) - 3.5) > 2.6),
};

export function EddyBrakeDemo() {
  const [shape, setShape] = useState<Shape>('solid');
  const [metal, setMetal] = useState(SHAPES.solid);
  const [B, setB] = useState(0.2);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const plate = useMemo(() => makePlate(NX, NY, CELL, THICK, RESISTIVITY.aluminium, metal), [metal]);
  const area = useMemo(() => metal.reduce((a, b) => a + b, 0) * CELL * CELL, [metal]);
  const mass = area * THICK * DENSITY;
  const sim = useRef<{ a: number; w: number; t: number; free: number; freeW: number; log: { t: number; a: number; free: number }[]; e: Eddies | null; heat: number; held: boolean; key: string; stopped: number | null }>({ a: -START, w: 0, t: 0, free: -START, freeW: 0, log: [], e: null, heat: 0, held: false, key: '', stopped: null });
  const live = useLatest({ plate, B, mass });

  /** Currents for a plate moving at one metre a second past the pole, in the plate's own frame. */
  const solve = () => {
    const q = sim.current;
    const o = live.current;
    const key = `${q.a.toFixed(4)}|${o.B}`;
    if (q.key === key && q.e) return;
    q.key = key;
    const px = NX / 2 - 0.5 + (ARM * Math.sin(-q.a)) / CELL;
    const py = NY / 2 - 0.5 + (ARM * (Math.cos(q.a) - 1)) / CELL;
    // Nothing to work out while the pole is well clear of the plate.
    q.e = px < -10 || px > NX + 10 ? { psi: new Float64Array(NX * NY), fx: 0, fy: 0, heat: 0 } : eddies(o.plate, o.B, POLE, px, py, 1, 0);
  };
  const step = (dt: number) => {
    const q = sim.current;
    const o = live.current;
    if (q.held) return;
    solve();
    const drag = Math.max(0, -(q.e?.fx ?? 0)) / Math.max(1e-3, o.mass);
    const n = Math.max(1, Math.ceil(dt / 1e-3));
    const e = dt / n;
    for (let i = 0; i < n; i++) {
      // The drag is proportional to the speed: take it in exactly, as it can be very strong.
      q.w = (q.w - (G / ARM) * Math.sin(q.a) * e) * Math.exp(-(drag + 0.02) * e);
      q.a += q.w * e;
      q.freeW = (q.freeW - (G / ARM) * Math.sin(q.free) * e) * Math.exp(-0.02 * e);
      q.free += q.freeW * e;
      q.heat += drag * o.mass * (q.w * ARM) ** 2 * e;
    }
    q.t += dt;
    q.log.push({ t: q.t, a: q.a, free: q.free });
    if (q.stopped === null && q.t > 0.3 && Math.abs(q.a) < 0.1 && Math.abs(q.w) < 0.05) q.stopped = q.t;
    if (Math.abs(q.a) > 0.12) q.stopped = null;
    while (q.log.length && q.log[0].t < q.t - WINDOW) q.log.shift();
  };
  useSimLoop(
    (dt) => {
      step(Math.min(dt, 0.04));
      redraw();
    },
    running,
    box,
  );

  const ph = h * 0.68;
  const s = Math.min(ph / 0.36, w / 0.62);
  const pivot: [number, number] = [w / 2, ph - 0.075 * s - ARM * s];
  const q = sim.current;
  const chart = panel(w, h, { x: 0, y: ph, w, h: h - ph }, [-WINDOW, 0], [-40, 40], { left: 46, right: 14, top: 30, bottom: 40 });
  /** From the plate's own frame, metres from its middle with y down, to the picture. */
  const P = (x: number, y: number): [number, number] => {
    const [c, v] = [Math.cos(q.a), Math.sin(q.a)];
    const d = ARM + y;
    return [pivot[0] + (d * v + x * c) * s, pivot[1] + (d * c - x * v) * s];
  };

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      solve();
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, ph);
      ctx.clip();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(...pivot);
      ctx.lineTo(...P(0, -0.05));
      ctx.stroke();
      const psi = q.e?.psi;
      const v = q.w * ARM;
      let most = 0;
      if (psi) for (const p of psi) most = Math.max(most, Math.abs(p));
      const strength = clamp((most * Math.abs(v)) / 25, 0, 1) ** 0.5;
      ctx.save();
      ctx.translate(...P(0, 0));
      ctx.rotate(-q.a);
      const c = CELL * s;
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          if (!metal[k]) continue;
          const f = psi && most > 0 ? (psi[k] / most) * Math.sign(v) * strength : 0;
          ctx.fillStyle = f >= 0 ? `rgb(${100 + 40 * f}, ${116 + 110 * f}, ${139 - 90 * f})` : `rgb(${100 - 90 * f}, ${116 + 10 * f}, ${139 - 110 * f})`;
          ctx.fillRect((i - NX / 2) * c, (j - NY / 2) * c, c + 0.6, c + 0.6);
        }
      if (psi && strength > 0.08)
        for (let j = 3; j < NY - 1; j += 4)
          for (let i = 3; i < NX - 1; i += 4) {
            const k = j * NX + i;
            if (!metal[k]) continue;
            const [jx, jy] = [((psi[k + NX] - psi[k - NX]) / most) * Math.sign(v), (-(psi[k + 1] - psi[k - 1]) / most) * Math.sign(v)];
            const l = Math.hypot(jx, jy);
            if (l < 0.03) continue;
            const len = Math.min(1.9, 0.9 + 4 * l) * c * strength;
            const [x, y] = [(i - NX / 2 + 0.5) * c, (j - NY / 2 + 0.5) * c];
            arrow(ctx, x - (jx / l) * len, y - (jy / l) * len, x + (jx / l) * len, y + (jy / l) * len, '#0a0a1a', 1.8);
          }
      ctx.restore();
      // The pole of the magnet, seen through.
      const [mx, my] = [pivot[0], pivot[1] + ARM * s];
      ctx.strokeStyle = INK.B;
      ctx.lineWidth = 3;
      ctx.fillStyle = `rgba(45, 212, 191, ${0.12 + 0.35 * (B / 0.5)})`;
      ctx.beginPath();
      ctx.arc(mx, my, POLE * s, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      const push = clamp(-(q.e?.fx ?? 0) * v * 0.012, -0.12, 0.12) * s;
      if (Math.abs(push) > 6) arrow(ctx, mx, my, mx - push, my, INK.force, 4);
      disc(ctx, ...pivot, 6, INK.metal);
      ctx.restore();
      drawAxes(ctx, chart, [-8, -6, -4, -2, 0], [-30, 0, 30], { xLabel: 'seconds before now', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'angle of the swing (degrees)');
      drawCurve(ctx, chart, q.log.map((p) => [p.t - q.t, (p.free * 180) / Math.PI] as [number, number]), '#94a3b8', 1.6, [5, 5]);
      drawCurve(ctx, chart, q.log.map((p) => [p.t - q.t, (p.a * 180) / Math.PI] as [number, number]), INK.measured, 2.4);
    },
    [now, w, h, metal, B],
  );

  const drop = () => {
    Object.assign(q, { a: -START, w: 0, free: -START, freeW: 0, t: 0, log: [], heat: 0, held: false, stopped: null });
    setRunning(true);
    redraw();
  };
  const cut = (x: number, y: number, m: Uint8Array): Uint8Array => {
    // Undo the swing to find the cell under the finger.
    const [dx, dy] = [(x - pivot[0]) / s, (y - pivot[1]) / s];
    const along = dx * Math.cos(q.a) - dy * Math.sin(q.a);
    const down = dx * Math.sin(q.a) + dy * Math.cos(q.a) - ARM;
    const [i, j] = [along / CELL + NX / 2 - 0.5, down / CELL + NY / 2 - 0.5];
    const next = m.slice();
    let changed = false;
    for (let b = Math.max(0, Math.floor(j - 1)); b <= Math.min(NY - 1, j + 1); b++)
      for (let a = Math.max(0, Math.floor(i - 1)); a <= Math.min(NX - 1, i + 1); a++)
        if (next[b * NX + a] && Math.hypot(a - i, b - j) < 1.1) {
          next[b * NX + a] = 0;
          changed = true;
        }
    if (!changed || next.reduce((a, b) => a + b, 0) < 200) return m;
    q.e = null;
    setMetal(next);
    setShape('own');
    return next;
  };
  const drag = useSinglePointerDrag<{ at: [number, number]; m: Uint8Array }, HTMLDivElement>({
    onStart: (e) => {
      const at = cssPoint(e);
      q.held = true;
      return { at, m: cut(...at, metal) };
    },
    onMove: (e, st) => {
      const at = cssPoint(e);
      const n = Math.max(1, Math.ceil(Math.hypot(at[0] - st.at[0], at[1] - st.at[1]) / (CELL * s)));
      for (let i = 1; i <= n; i++) st.m = cut(st.at[0] + (i / n) * (at[0] - st.at[0]), st.at[1] + (i / n) * (at[1] - st.at[1]), st.m);
      st.at = at;
    },
    onEnd: () => { q.held = false; },
    onCancel: () => { q.held = false; },
  });
  let peak = 0;
  if (q.e) for (const p of q.e.psi) peak = Math.max(peak, Math.abs(p));
  const grip = P(0, 0.058);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[500px] w-full overflow-hidden sm:h-[580px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A metal plate swinging through a magnet, now at ${fmt((q.a * 180) / Math.PI, 0)} degrees. Currents of ${fmt(peak * Math.abs(q.w * ARM), 0)} amperes run in it.`} />
        <div className="absolute inset-x-0 top-0 cursor-crosshair" style={{ height: ph, touchAction: 'pinch-zoom' }} {...drag} />
        {w > 0 && (
          <Grips
            grips={[{ x: grip[0], y: grip[1], name: 'Lift the plate', value: `${fmt((q.a * 180) / Math.PI, 0)} degrees`, colour: INK.force }]}
            step={14}
            onDown={() => { q.held = true; }}
            onUp={() => { q.held = false; q.stopped = null; }}
            onMove={(_, x, y) => {
              q.a = clamp(Math.atan2(x - pivot[0], y - pivot[1]), -0.66, 0.66);
              Object.assign(q, { w: 0, free: q.a, freeW: 0, heat: 0, t: 0, log: [], stopped: null });
              redraw();
            }}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Plate"
          options={[{ value: 'solid', label: 'Solid' }, { value: 'comb', label: 'Comb' }, { value: 'sealed', label: 'Closed slots' }, { value: 'holes', label: 'Holes' }, { value: 'own', label: 'Your own', disabled: shape !== 'own' }]}
          value={shape}
          onValueChange={(v) => {
            setShape(v);
            if (v !== 'own') setMetal(SHAPES[v]());
            drop();
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Strength of the magnet" value={B} displayValue={`${fmt(B, 2)} T`} min={0} max={0.5} step={0.02} onValueChange={setB} />
          <ActionButton primary onClick={drop}>Let it swing</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(Math.max(0, -(q.e?.fx ?? 0)), 1)} N`} label="drag for each metre a second, here" />
          <DemoStat value={`${fmt(peak * Math.abs(q.w * ARM), 0)} A`} label="current going round, now" />
          <DemoStat value={`${fmt(1000 * q.heat, 0)} mJ`} label="turned to heat since it was let go" />
          <DemoStat value={q.stopped !== null ? `${fmt(q.stopped, 1)} s` : 'still going'} label="to come to rest" />
        </div>
        <DemoCallout>
          {B === 0 ? (
            <>No field, no brake. The plate swings as freely as the ghost in the chart.</>
          ) : shape === 'solid' ? (
            <>As the metal enters the field, currents spring up in wide whirls, and the field pushes back on them. Nothing touches the plate. The faster it moves, the harder it is held.</>
          ) : shape === 'comb' ? (
            <>The slots cut across the whirls. Only small ones fit in the teeth, and small whirls have little voltage to drive them. The magnet hardly slows it.</>
          ) : shape === 'sealed' ? (
            <>One strip of metal left along the bottom is enough to let the currents go round again, through the teeth and back. The brake returns.</>
          ) : (
            <>Drag across the plate to cut more away. What matters is how wide a loop the current can still find. Cutting out metal that no current used makes no difference to the brake.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour="#8ce231">current whirling one way</Key>
          <Key colour="#be6af9">current whirling the other way</Key>
          <Key colour={INK.B} dot>pole of the magnet</Key>
          <Key colour={INK.force}>force on the plate</Key>
          <Key colour={INK.measured}>its swing</Key>
          <Key colour="#94a3b8" dashed>the same swing with no magnet</Key>
        </Legend>
        <DemoNote>
          An aluminium plate 12 cm by 10 cm and 4 mm thick, in real time, with a magnet of 4 cm across. The whirls are found by solving for the current in the plate in every frame. The small field that the currents themselves make is left out, which is fair at these speeds. Trains, roller coasters and some lorries have brakes of this kind.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
