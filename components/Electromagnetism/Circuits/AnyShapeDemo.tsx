'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { contour, traceLine } from '@/lib/electromagnetism/charges';
import { feed, hasHole, joined, sample, vanDerPauw } from '@/lib/electromagnetism/laplace';
import { DemoCallout, Grips, INK, Key, Legend, clamp, cssPoint, disc, drawFieldLine, fmt, label, paintGrid, useCanvas, useOverlay, useSettled } from '../shared/kit';

/** Van der Pauw's trick: four contacts anywhere on the rim of a sheet of any shape give its resistance. */

const NX = 90;
const NY = 60;
type Preset = 'leaf' | 'square' | 'cloud' | 'arch' | 'holed' | 'own';
/** Shapes in cell units from the middle. */
const SHAPES: Record<Exclude<Preset, 'own'>, (x: number, y: number) => boolean> = {
  leaf: (x, y) => (x / 34) ** 2 + ((y - 7 * Math.sin(x / 13)) / (17 * Math.sqrt(Math.max(0.02, 1 - Math.abs(x) / 42)))) ** 2 < 1,
  square: (x, y) => Math.abs(x) < 23 && Math.abs(y) < 23,
  cloud: (x, y) => [[-20, 5, 14], [0, -7, 18], [20, 4, 15], [4, 10, 14]].some(([a, b, r]) => Math.hypot(x - a, y - b) < r),
  arch: (x, y) => Math.hypot(x, y - 14) < 36 && Math.hypot(x, y - 22) > 22 && y < 22,
  holed: (x, y) => Math.hypot(x / 1.35, y) < 25 && Math.hypot((x - 6) / 1.2, y + 3) > 9,
};
const make = (p: Exclude<Preset, 'own'>) => Uint8Array.from({ length: NX * NY }, (_, k) => (SHAPES[p]((k % NX) + 0.5 - NX / 2, Math.floor(k / NX) + 0.5 - NY / 2) ? 1 : 0));

/** Cells of the outer rim: metal beside a gap that reaches the edge of the board. */
function rimOf(metal: Uint8Array): number[] {
  const outside = new Uint8Array(metal.length);
  const stack: number[] = [];
  const push = (c: number) => {
    if (!metal[c] && !outside[c]) {
      outside[c] = 1;
      stack.push(c);
    }
  };
  for (let k = 0; k < metal.length; k++) if (k < NX || k >= NX * (NY - 1) || k % NX === 0 || k % NX === NX - 1) push(k);
  while (stack.length) {
    const c = stack.pop() as number;
    if (c % NX > 0) push(c - 1);
    if (c % NX < NX - 1) push(c + 1);
    if (c >= NX) push(c - NX);
    if (c < NX * (NY - 1)) push(c + NX);
  }
  const rim: number[] = [];
  for (let k = 0; k < metal.length; k++) {
    if (!metal[k]) continue;
    const i = k % NX;
    if (k < NX || k >= NX * (NY - 1) || i === 0 || i === NX - 1 || outside[k - 1] || outside[k + 1] || outside[k - NX] || outside[k + NX]) rim.push(k);
  }
  return rim;
}
const closest = (rim: readonly number[], x: number, y: number) => rim.reduce((b, k) => (Math.hypot((k % NX) + 0.5 - x, Math.floor(k / NX) + 0.5 - y) < Math.hypot((b % NX) + 0.5 - x, Math.floor(b / NX) + 0.5 - y) ? k : b), rim[0]);
const STARTS: [number, number][] = [[14, 20], [62, 4], [80, 40], [30, 56]];

interface Result {
  v1: Float64Array;
  v2: Float64Array;
  R1: number;
  R2: number;
  crossed: boolean;
  found: number;
}

export function AnyShapeDemo() {
  const [preset, setPreset] = useState<Preset>('leaf');
  const [metal, setMetal] = useState(() => make('leaf'));
  const [spots, setSpots] = useState(STARTS);
  const [true_, setTrue] = useState(100);
  const [second, setSecond] = useState(false);
  const [tool, setTool] = useState<'add' | 'cut'>('cut');
  const [result, setResult] = useState<Result | null | 'broken'>(null);
  const [box, w, h] = useOverlay();
  const rim = useMemo(() => rimOf(metal), [metal]);
  const contacts = useMemo(() => (rim.length ? spots.map(([x, y]) => closest(rim, x, y)) : []), [rim, spots]);
  const holed = useMemo(() => hasHole(NX, NY, metal), [metal]);
  const work = () => {
    if (contacts.length < 4 || new Set(contacts).size < 4) return setResult('broken');
    const [A, B, C, D] = contacts;
    if (![B, C, D].every((k) => joined(NX, NY, metal, A, k))) return setResult('broken');
    const v1 = feed(NX, NY, metal, A, B);
    const v2 = feed(NX, NY, metal, B, C);
    if (!v1 || !v2) return setResult('broken');
    const [r1, r2] = [v1[D] - v1[C], v2[A] - v2[D]];
    // Both voltages point this way when the contacts are in turn, and one does not when they are out of order.
    setResult({ v1, v2, R1: Math.abs(r1), R2: Math.abs(r2), crossed: r1 < 0 || r2 < 0, found: vanDerPauw(Math.abs(r1), Math.abs(r2)) });
  };
  const first = useRef(true);
  useEffect(() => {
    if (first.current) work();
    first.current = false;
    // Once, at the start; later changes wait until the hand has paused.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const key = useMemo(() => `${metal.join('')}|${contacts.join()}`, [metal, contacts]);
  useSettled(work, key, 90);

  const s = Math.min(w / NX, h / NY);
  const [ox, oy] = [(w - s * NX) / 2, (h - s * NY) / 2];
  const P = (k: number): [number, number] => [ox + ((k % NX) + 0.5) * s, oy + (Math.floor(k / NX) + 0.5) * s];
  const good = result && result !== 'broken' ? result : null;

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      const V = good && (second ? good.v2 : good.v1);
      let [lo, hi] = [Infinity, -Infinity];
      if (V) for (let k = 0; k < V.length; k++) if (metal[k]) [lo, hi] = [Math.min(lo, V[k]), Math.max(hi, V[k])];
      // The sheet is solved in square cells and drawn with its corners rounded off, by blurring the cells a little.
      const soft = new Float32Array(NX * NY);
      const warm = new Float32Array(NX * NY);
      for (let j = 1; j < NY - 1; j++)
        for (let i = 1; i < NX - 1; i++) {
          const k = j * NX + i;
          let near = 0;
          for (let b = -1; b <= 1; b++)
            for (let a = -1; a <= 1; a++) {
              const q = k + b * NX + a;
              if (!metal[q]) continue;
              const m = (2 - Math.abs(a)) * (2 - Math.abs(b));
              near += m;
              warm[k] += m * (V && hi > lo ? (V[q] - lo) / (hi - lo) : 0.5);
            }
          soft[k] = near / 16;
          if (near) warm[k] /= near;
          if (metal[k] && V && hi > lo) warm[k] = (V[k] - lo) / (hi - lo);
        }
      const fine = 5;
      const across = NX * fine;
      paintGrid(ctx, across, NY * fine, { x: ox, y: oy, w: NX * s, h: NY * s }, (p, out) => {
        const x = clamp(((p % across) + 0.5) / fine - 0.5, 0, NX - 1.001);
        const y = clamp((Math.floor(p / across) + 0.5) / fine - 0.5, 0, NY - 1.001);
        const [i, j] = [Math.floor(x), Math.floor(y)];
        const [u, v] = [x - i, y - j];
        const k = j * NX + i;
        const mix = (f: Float32Array) => (1 - v) * ((1 - u) * f[k] + u * f[k + 1]) + v * ((1 - u) * f[k + NX] + u * f[k + NX + 1]);
        const inside = clamp((mix(soft) - 0.5) * 7 + 0.5, 0, 1);
        const t = inside > 0 ? mix(warm) : 0.5;
        const c = Math.abs(2 * t - 1);
        const paint = t > 0.5 ? [70 + 160 * c, 74 + 20 * c, 100 + 20 * c] : [70 - 30 * c, 74 + 70 * c, 100 + 120 * c];
        [10, 10, 26].forEach((dark, n) => (out[n] = dark + inside * (paint[n] - dark)));
      });
      if (V && good) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const inMetal = (x: number, y: number) => metal[clamp(Math.floor(y), 0, NY - 1) * NX + clamp(Math.floor(x), 0, NX - 1)] === 1;
        for (let l = 1; l < 24; l++)
          for (const [a, b, c, d] of contour(V, NX, NY, lo + (l / 24) * (hi - lo))) {
            if (![[a, b], [c, d]].every(([x, y]) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([p, q]) => inMetal(Math.floor(x) + p + 0.5, Math.floor(y) + q + 0.5)))) continue;
            ctx.moveTo(ox + (a + 0.5) * s, oy + (b + 0.5) * s);
            ctx.lineTo(ox + (c + 0.5) * s, oy + (d + 0.5) * s);
          }
        ctx.stroke();
        // Current runs down the slope of the potential, from the contact it enters by.
        const from = second ? contacts[1] : contacts[0];
        const fx = new Float64Array(NX * NY);
        const fy = new Float64Array(NX * NY);
        for (let k = 0; k < metal.length; k++) {
          if (!metal[k]) continue;
          const r = k % NX < NX - 1 && metal[k + 1] ? V[k] - V[k + 1] : 0;
          const l = k % NX > 0 && metal[k - 1] ? V[k - 1] - V[k] : 0;
          const d = k < NX * (NY - 1) && metal[k + NX] ? V[k] - V[k + NX] : 0;
          const u = k >= NX && metal[k - NX] ? V[k - NX] - V[k] : 0;
          fx[k] = (r + l) / 2;
          fy[k] = (d + u) / 2;
        }
        const [x0, y0] = [(from % NX) + 0.5, Math.floor(from / NX) + 0.5];
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * 2 * Math.PI;
          const p: [number, number] = [x0 + 2.2 * Math.cos(a), y0 + 2.2 * Math.sin(a)];
          if (!inMetal(...p)) continue;
          const pts = traceLine((x, y) => [sample(fx, NX, NY, x, y), sample(fy, NX, NY, x, y)], p, { tol: 0.03, first: 0.4, max: 1.5, length: 260, stop: (x, y) => !inMetal(x, y) });
          drawFieldLine(ctx, pts.map(([x, y]) => [ox + x * s, oy + y * s] as const), INK.current, 1.5);
        }
      }
      const [i1, i2] = second ? [1, 2] : [0, 1];
      contacts.forEach((k, i) => {
        const [x, y] = P(k);
        const isCurrent = i === i1 || i === i2;
        disc(ctx, x, y, 11, isCurrent ? INK.current : INK.measured);
        ctx.fillStyle = '#0a0a1a';
        ctx.font = 'bold 13px ui-sans-serif, system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ABCD'[i], x, y + 0.5);
        const [dx, dy] = [x - w / 2, y - h / 2];
        const d = Math.max(1, Math.hypot(dx, dy));
        const text = i === i1 ? 'current in' : i === i2 ? 'current out' : 'volts';
        const tx = clamp(x + (dx / d) * 50, 34, w - 34);
        const ty = y + (dy / d) * 24;
        // Pushed back from the edge of the picture, a label would cover its contact: put it above or below.
        const clear = Math.abs(tx - x) > 46 || Math.abs(ty - y) > 20;
        label(ctx, text, tx, clamp(clear ? ty : y + (dy < 0 ? -22 : 22), 10, h - 10), isCurrent ? INK.current : INK.measured, 'center');
      });
    },
    [metal, contacts, good, second, w, h],
  );

  const cut = (x: number, y: number, m: Uint8Array) => {
    const next = m.slice();
    const [ci, cj] = [(x - ox) / s, (y - oy) / s];
    for (let j = Math.max(1, Math.floor(cj - 3)); j <= Math.min(NY - 2, cj + 3); j++)
      for (let i = Math.max(1, Math.floor(ci - 3)); i <= Math.min(NX - 2, ci + 3); i++) if (Math.hypot(i + 0.5 - ci, j + 0.5 - cj) < 2.6) next[j * NX + i] = tool === 'add' ? 1 : 0;
    setPreset('own');
    setMetal(next);
    return next;
  };
  const drag = useSinglePointerDrag<{ at: [number, number]; m: Uint8Array }>({
    onStart: (e) => {
      const at = cssPoint(e);
      return { at, m: cut(...at, metal) };
    },
    onMove: (e, st) => {
      const at = cssPoint(e);
      const n = Math.max(1, Math.ceil(Math.hypot(at[0] - st.at[0], at[1] - st.at[1]) / (2 * s)));
      for (let i = 1; i <= n; i++) st.m = cut(st.at[0] + (i / n) * (at[0] - st.at[0]), st.at[1] + (i / n) * (at[1] - st.at[1]), st.m);
      st.at = at;
    },
  });
  const off = good ? good.found - 1 : 0;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[300px] w-full overflow-hidden sm:h-[480px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full cursor-crosshair" style={{ touchAction: 'pinch-zoom' }} role="img" aria-label={good ? `A sheet of metal with four contacts. Its resistance comes out as ${fmt(good.found * true_, 1)} ohms per square.` : 'A sheet of metal that has come apart'} {...drag} />
        {w > 0 && contacts.length === 4 && <Grips grips={contacts.map((k, i) => ({ x: P(k)[0], y: P(k)[1], name: `Contact ${'ABCD'[i]}`, ring: false, size: 38 }))} step={10} onMove={(i, x, y) => setSpots(spots.map((p, k) => (k === i ? [clamp((x - ox) / s, 0, NX), clamp((y - oy) / s, 0, NY)] : p)))} />}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Shape of the sheet"
          options={[{ value: 'leaf', label: 'Leaf' }, { value: 'square', label: 'Square' }, { value: 'cloud', label: 'Cloud' }, { value: 'arch', label: 'Arch' }, { value: 'holed', label: 'With a hole' }, { value: 'own', label: 'Your own', disabled: preset !== 'own' }]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p === 'own') return;
            setMetal(make(p));
            setSpots(STARTS);
          }}
        />
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Tool" options={[{ value: 'cut', label: 'Cut metal away' }, { value: 'add', label: 'Add metal' }]} value={tool} onValueChange={setTool} />
          <OptionGroup aria-label="Which measurement to show" options={[{ value: 0, label: 'First measurement' }, { value: 1, label: 'Second measurement' }]} value={second ? 1 : 0} onValueChange={(v) => setSecond(v === 1)} />
        </div>
        <LabeledSlider label="True resistance of any square cut from this sheet" value={true_} displayValue={`${true_} Ω`} min={10} max={500} step={10} onValueChange={setTrue} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={good ? `${fmt(good.R1 * true_, 1)} Ω` : '—'} label="volts C to D per ampere A to B" />
          <DemoStat value={good ? `${fmt(good.R2 * true_, 1)} Ω` : '—'} label="volts D to A per ampere B to C" />
          <DemoStat value={good ? `${fmt(good.found * true_, 1)} Ω` : '—'} label="what van der Pauw’s formula makes of them" />
        </div>
        <DemoCallout>
          {!good ? (
            <>The four contacts need one connected piece of metal, and a place each on its rim. Join it up again, or move the contacts apart.</>
          ) : holed ? (
            <>There is a hole in the sheet, and the formula no longer holds. It gives {fmt(good.found * true_, 0)} Ω and the truth is {true_} Ω. The shape may be anything at all, as long as it has no holes.</>
          ) : good.crossed ? (
            <>The contacts have to come in the order A, B, C, D on the way round the rim. Out of order, the formula means nothing.</>
          ) : (
            <>Two readings of {fmt(good.R1 * true_, good.R1 * true_ < 10 ? 1 : 0)} and {fmt(good.R2 * true_, good.R2 * true_ < 10 ? 1 : 0)} Ω, and out comes {fmt(good.found * true_, 0)} Ω, {Math.abs(off) < 0.05 ? 'within' : 'about'} {Math.abs(off) < 0.05 ? '5%' : `${fmt(100 * Math.abs(off), 0)}% off, mostly from the coarse cells,`} of the true {true_} Ω. The formula never asked what shape it was.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.current}>current through the sheet</Key>
          <Key colour={INK.pos}>high potential</Key>
          <Key colour={INK.neg}>low potential</Key>
          <Key colour={INK.measured} dot>contacts of the voltmeter</Key>
        </Legend>
        <DemoNote>The current is solved for on a grid of {NX} by {NY} cells with insulating edges, drawn here with their corners rounded, so contacts are a cell wide and the answer is a per cent or so off. Drag across the sheet to cut it or build it up, and drag the four contacts along the rim.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
