'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MU0 } from '@/lib/electromagnetism/constants';
import type { Vec } from '@/lib/electromagnetism/charges';
import type { Sheet } from '@/lib/electromagnetism/laplace';
import { along, fillLoop, landing, nearest, perimeter, runLoop, stream, type Loop } from '@/lib/electromagnetism/ribbon';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, drawFieldLine, flow, fmt, label, paintGrid, percent, sci, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Where the energy goes in a circuit of battery, wires and two lamps, seen from above. */

/** The picture is 10 units wide; a unit stands for 10 cm. */
const W = 10;
const LINES = 36;
const LAMPS = ['#f472b6', '#38bdf8'];
const SHAPES: { name: string; corners: Vec[]; parts: [number, number, number] }[] = [
  { name: 'Square', corners: [[0.09, 0.14], [0.91, 0.14], [0.91, 0.86], [0.09, 0.86]], parts: [0.875, 0.375, 0.12] },
  { name: 'Narrow neck', corners: [[0.07, 0.1], [0.35, 0.12], [0.5, 0.43], [0.65, 0.12], [0.93, 0.1], [0.93, 0.9], [0.65, 0.88], [0.5, 0.57], [0.35, 0.88], [0.07, 0.9]], parts: [0.93, 0.39, 0.47] },
  { name: 'Round a corner', corners: [[0.08, 0.1], [0.92, 0.1], [0.92, 0.46], [0.4, 0.46], [0.4, 0.9], [0.08, 0.9]], parts: [0.62, 0.36, 0.06] },
];

export function PoyntingVectorDemo() {
  const [shape, setShape] = useState(SHAPES[1]);
  const [corners, setCorners] = useState(SHAPES[1].corners);
  const [at, setAt] = useState<number[]>(SHAPES[1].parts);
  const [ohms, setOhms] = useState<[number, number]>([4, 2]);
  const [wall, setWall] = useState(0);
  const [flip, setFlip] = useState(1);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [frame, redraw] = useRedraw();
  const clock = useRef(0);
  const sheet = useRef<Sheet | undefined>(undefined);
  useSimLoop(
    (dt) => {
      clock.current += dt;
      redraw();
    },
    running,
    box,
  );
  const H = w ? (W * h) / w : 6;
  const u = w / W;
  const loop: Loop = useMemo(
    () => ({
      corners: corners.map(([x, y]) => [x * W, y * H]),
      wall,
      parts: [
        { at: at[0], long: 1.3, volts: 12 * flip },
        { at: at[1], long: 1, ohms: ohms[0] },
        { at: at[2], long: 1, ohms: ohms[1] },
      ],
    }),
    [corners, at, ohms, wall, flip, H],
  );
  const run = useMemo(() => runLoop(loop), [loop]);
  const nx = Math.max(24, Math.min(150, Math.round(w / 6)));
  const ny = Math.max(16, Math.round((nx * H) / W));
  const seen = useMemo(() => {
    if (!w) return null;
    const { sheet: s, inside } = fillLoop(loop, run, nx, ny, W, H, sheet.current);
    sheet.current = s;
    const all = perimeter(loop.corners);
    const cell = W / nx;
    const lines = Array.from({ length: LINES }, (_, i) => {
      const f = (i + 0.5) / LINES;
      const place = loop.parts[0].at + ((f - 0.5) * loop.parts[0].long) / all;
      const { p, dir } = along(loop.corners, place);
      const inward: Vec = [-dir[1], dir[0]];
      const end = landing(loop, run, run.volts(place));
      const pts = stream(s, loop, W, H, [p[0] + 1.1 * cell * inward[0], p[1] + 1.1 * cell * inward[1]], inward, run.volts(place), end.p, 0.7 * cell, 700);
      return { pts: [p, ...pts], to: end.to };
    });
    return { V: Float64Array.from(s.V), inside, lines };
  }, [loop, run, nx, ny, w, H]);

  const canvas = useCanvas(
    (ctx) => {
      if (!w || !seen) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      paintGrid(ctx, nx, ny, { x: 0, y: 0, w, h }, (k, c) => {
        const v = seen.inside[k] ? clamp(seen.V[k] / 6, -1, 1) : 0;
        const a = 0.42 * Math.abs(v);
        const hot = v > 0 ? [251, 113, 133] : [56, 189, 248];
        for (let q = 0; q < 3; q++) c[q] = [10, 10, 26][q] + (hot[q] - [10, 10, 26][q]) * a;
      });
      // The outside is dark: no magnetic field and no flow there.
      const outline = () => {
        ctx.beginPath();
        loop.corners.forEach((c, i) => (i ? ctx.lineTo(c[0] * u, c[1] * u) : ctx.moveTo(c[0] * u, c[1] * u)));
        ctx.closePath();
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      loop.corners.forEach((c, i) => (i ? ctx.lineTo(c[0] * u, c[1] * u) : ctx.moveTo(c[0] * u, c[1] * u)));
      ctx.closePath();
      ctx.fillStyle = INK.background;
      ctx.fill('evenodd');
      ctx.restore();
      // Marks for the even magnetic field: a dot is towards you, a cross away. The corners go clockwise.
      const gap = Math.max(34, w / 16);
      const out = run.amps < 0;
      for (let y = gap / 2; y < h; y += gap)
        for (let x = gap / 2; x < w; x += gap) {
          if (!seen.inside[Math.min(ny - 1, Math.floor((y / h) * ny)) * nx + Math.min(nx - 1, Math.floor((x / w) * nx))]) continue;
          ctx.strokeStyle = ctx.fillStyle = INK.B;
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          if (out) {
            ctx.arc(x, y, 2.2, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            ctx.moveTo(x - 3.5, y - 3.5);
            ctx.lineTo(x + 3.5, y + 3.5);
            ctx.moveTo(x + 3.5, y - 3.5);
            ctx.lineTo(x - 3.5, y + 3.5);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      const speed = 60 * Math.min(1.6, Math.abs(run.amps) / 2);
      for (const l of seen.lines) {
        const pts = l.pts.map(([x, y]) => [x * u, y * u] as [number, number]);
        ctx.globalAlpha = 0.45;
        drawFieldLine(ctx, pts, INK.power, 1.3, 1);
        ctx.globalAlpha = 1;
        flow(ctx, pts, INK.power, clock.current * speed, 3, [0.1, 16]);
      }
      outline();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK.metal;
      ctx.lineWidth = 7;
      ctx.stroke();
      const ring = [...loop.corners, loop.corners[0]].map(([x, y]) => [x * u, y * u] as [number, number]);
      flow(ctx, ring, INK.current, clock.current * 26 * Math.sign(run.amps) * Math.min(2, Math.abs(run.amps) / 2), 3, [3, 12]);
      loop.parts.forEach((p, i) => {
        const all = perimeter(loop.corners);
        const n = 14;
        ctx.beginPath();
        for (let k = 0; k <= n; k++) {
          const q = along(loop.corners, p.at + ((k / n - 0.5) * p.long) / all).p;
          if (k) ctx.lineTo(q[0] * u, q[1] * u);
          else ctx.moveTo(q[0] * u, q[1] * u);
        }
        ctx.lineCap = 'butt';
        ctx.strokeStyle = i ? LAMPS[i - 1] : '#e2e8f0';
        ctx.lineWidth = 15;
        if (i) {
          ctx.shadowColor = LAMPS[i - 1];
          ctx.shadowBlur = Math.min(40, run.heat[i]);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        const { p: m, dir } = along(loop.corners, p.at);
        const side: Vec = [dir[1], -dir[0]];
        // Outside the wall if there is room, inside it if not.
        const room = Math.abs(side[0]) < 0.3 || (m[0] * u + 60 * side[0] > 0 && m[0] * u + 60 * side[0] < w);
        const tx = clamp(m[0] * u + (room ? 32 : -34) * side[0], 28, w - 28);
        const ty = clamp(m[1] * u + (room ? 22 : -22) * side[1], 10, h - 10);
        label(ctx, i ? `${fmt(run.heat[i], 1)} W` : '12 V', tx, ty, i ? LAMPS[i - 1] : INK.text, 'center', 'bold 13px ui-sans-serif, system-ui');
        if (!i)
          for (const e of [-1, 1]) {
            const q = along(loop.corners, p.at + (e * 0.42 * p.long) / all).p;
            ctx.fillStyle = '#0a0a1a';
            ctx.font = 'bold 15px ui-sans-serif, system-ui';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(e * flip > 0 ? '+' : '−', q[0] * u, q[1] * u + 1);
          }
      });
    },
    [w, h, seen, frame],
  );
  const power = 12 * Math.abs(run.amps);
  const count = (i: number) => seen?.lines.filter((l) => l.to === i).length ?? 0;
  const parts = [1, 2].map((i) => ({ watts: run.heat[i], lines: count(i) }));
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[330px] w-full overflow-hidden sm:h-[470px]" style={{ background: INK.background }}>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`A circuit from above. Of ${LINES} streams of energy leaving the battery, ${parts[0].lines} reach the first lamp and ${parts[1].lines} the second.`} />
        {w > 0 && (
          <Grips
            grips={[
              ...at.map((q, i) => { const { p } = along(loop.corners, q); return { x: p[0] * u, y: p[1] * u, name: i ? `Lamp ${i}` : 'Battery', value: i ? `${fmt(run.heat[i], 1)} watts` : '12 volts', ring: false }; }),
              ...corners.map(([x, y], i) => ({ x: x * w, y: y * h, name: `Corner ${i + 1}`, colour: INK.metal, size: 34 })),
            ]}
            step={9}
            onMove={(i, x, y) => {
              if (i < 3) setAt(at.map((q, k) => (k === i ? nearest(loop.corners, x / u, y / u).u : q)));
              else setCorners(corners.map((c, k) => (k === i - 3 ? [clamp(x / w, 0.03, 0.97), clamp(y / h, 0.05, 0.95)] : c)));
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SHAPES.map((s) => (
            <ActionButton key={s.name} primary={s === shape} onClick={() => { setShape(s); setCorners(s.corners); setAt(s.parts); }}>{s.name}</ActionButton>
          ))}
          <ActionButton onClick={() => setFlip(-flip)}>Turn the battery round</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1].map((i) => (
            <LabeledSlider key={i} label={`Resistance of the ${i ? 'blue' : 'pink'} lamp`} value={ohms[i]} displayValue={`${fmt(ohms[i], 1)} Ω`} min={0.5} max={12} step={0.5} onValueChange={(v) => setOhms(i ? [ohms[0], v] : [v, ohms[1]])} />
          ))}
          <LabeledSlider label="Resistance of the wire, all of it" value={wall} displayValue={wall ? `${fmt(wall * perimeter(loop.corners), 1)} Ω` : 'none'} min={0} max={0.2} step={0.01} onValueChange={setWall} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${parts[0].lines} of ${LINES}`} label={`streams end on the pink lamp; it takes ${percent(parts[0].watts / power, 0)} of the power`} />
          <DemoStat value={`${parts[1].lines} of ${LINES}`} label={`on the blue lamp; it takes ${percent(parts[1].watts / power, 0)}`} />
          <DemoStat value={`${sci(MU0 * Math.abs(run.amps) * 1e6, 2)} µT`} label="magnetic field, the same all over the inside" />
        </div>
        <DemoCallout>
          {wall > 0 ? (
            <>The wire now has resistance, and some streams bend into it all along its length: {percent(run.wall / power, 0)} of the power. Even the energy that heats a wire comes in through its sides.</>
          ) : flip < 0 ? (
            <>Everything is reversed: the current, the electric field and the magnetic field. The energy still goes from the battery to the lamps, since the flow is a product of the two fields and both changed sign.</>
          ) : (
            <>The electrons go round and round the wire. The energy does not. It leaves the battery sideways, crosses the empty space inside the loop, and goes into the lamps from the side. None of it travels in the wire. Pull the corners about and it still gets there.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.power}>flow of energy, {LINES} equal streams</Key>
          <Key colour={INK.current}>current</Key>
          <Key colour={INK.B}>{run.amps < 0 ? 'magnetic field, towards you' : 'magnetic field, away from you'}</Key>
          <Key colour={INK.pos}>high potential</Key>
          <Key colour={INK.neg}>low potential</Key>
        </Legend>
        <DemoNote>Drag the battery, the lamps or a corner. The circuit is seen from above and its walls go up and down without end, which makes the answer exact and keeps the outside free of magnetic field. Resistances, currents and watts are for each metre of height. Around a real circuit of thin wire the flow also spreads outside the loop.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
