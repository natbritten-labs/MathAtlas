'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { assemblyEnergy, contour, field, fieldLines, forceOn, potential, type Bounds, type Charge } from '@/lib/electromagnetism/charges';
import { mulberry } from '@/lib/electromagnetism/random';
import { canCompute } from '../shared/gl';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, arrow, backing, clamp, drawCharge, drawFieldLine, fmt, paintGrid, sci, signed, useCanvas, useLatest, useOverlay, useRunning, useSimLoop } from '../shared/kit';
import { MAX_CHARGES, gpuBackdrop, type Backdrop } from './dust';

/** A table of charges to push about, with the field, its potential and its forces worked out as they move. */

const nC = 1e-9;
/** The table is 24 cm from front to back; its width follows the screen. */
const TALL = 0.24;
const LINES_PER = 8;
type Preset = 'pair' | 'alike' | 'uneven' | 'square' | 'plates' | 'own';
const PRESETS: Record<Exclude<Preset, 'own'>, Charge[]> = {
  pair: [{ x: -0.05, y: 0.012, q: 2 * nC }, { x: 0.05, y: -0.012, q: -2 * nC }],
  alike: [{ x: -0.045, y: 0, q: 2 * nC }, { x: 0.045, y: 0, q: 2 * nC }],
  uneven: [{ x: -0.045, y: 0, q: 3 * nC }, { x: 0.045, y: 0, q: -1 * nC }],
  square: [{ x: -0.04, y: 0.04, q: nC }, { x: 0.04, y: 0.04, q: -nC }, { x: 0.04, y: -0.04, q: nC }, { x: -0.04, y: -0.04, q: -nC }],
  plates: [-0.06, -0.03, 0, 0.03, 0.06].flatMap((x) => [{ x, y: 0.045, q: nC }, { x, y: -0.045, q: -nC }]),
};

function cpuBackdrop(canvas: HTMLCanvasElement): Backdrop {
  const random = mulberry(5);
  const n = 900;
  const p = new Float32Array(3 * n);
  let fresh = true;
  return {
    frame(charges, box, dt, { dust, lines }) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const { width: w, height: h } = canvas;
      const nx = 96;
      const ny = 56;
      const V = new Float64Array(nx * ny);
      for (let k = 0; k < V.length; k++) V[k] = potential(charges, box.x0 + ((k % nx) / (nx - 1)) * (box.x1 - box.x0), box.y1 - (Math.floor(k / nx) / (ny - 1)) * (box.y1 - box.y0));
      paintGrid(ctx, nx, ny, { x: 0, y: 0, w, h }, (k, c) => signed(V[k] / (Math.abs(V[k]) + 900), c, 0.45));
      if (lines) {
        ctx.lineWidth = w / 900;
        for (let l = -10; l <= 10; l++) {
          if (!l) continue;
          ctx.strokeStyle = l > 0 ? 'rgba(251, 145, 160, 0.4)' : 'rgba(90, 200, 250, 0.4)';
          ctx.beginPath();
          for (const [a, b, c, d] of contour(V, nx, ny, l * 100)) {
            ctx.moveTo((a / (nx - 1)) * w, (b / (ny - 1)) * h);
            ctx.lineTo((c / (nx - 1)) * w, (d / (ny - 1)) * h);
          }
          ctx.stroke();
        }
      }
      if (!dust) return;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = w / 700;
      ctx.beginPath();
      for (let i = 0; i < 3 * n; i += 3) {
        if (fresh || (p[i + 2] -= dt) < 0 || p[i] < box.x0 || p[i] > box.x1 || p[i + 1] < box.y0 || p[i + 1] > box.y1 || charges.some((c) => Math.hypot(p[i] - c.x, p[i + 1] - c.y) < 0.0045)) {
          p[i] = box.x0 + random() * (box.x1 - box.x0);
          p[i + 1] = box.y0 + random() * (box.y1 - box.y0);
          p[i + 2] = 1 + 4 * random();
        }
        const [ex, ey] = field(charges, p[i], p[i + 1]);
        const m = Math.hypot(ex, ey);
        if (!(m > 0)) continue;
        const v = Math.min(0.12, 0.012 * (m * 0.02) ** 0.35);
        const x = ((p[i] - box.x0) / (box.x1 - box.x0)) * w;
        const y = ((box.y1 - p[i + 1]) / (box.y1 - box.y0)) * h;
        ctx.moveTo(x, y);
        ctx.lineTo(x - (ex / m) * (w / 80), y + (ey / m) * (w / 80));
        p[i] += (ex / m) * v * dt;
        p[i + 1] += (ey / m) * v * dt;
      }
      ctx.stroke();
      fresh = false;
    },
    dispose() {},
  };
}

export function PointChargeFieldDemo() {
  const [charges, setCharges] = useState<Charge[]>(PRESETS.pair);
  const [preset, setPreset] = useState<Preset>('pair');
  const [chosen, setChosen] = useState(0);
  const [show, setShow] = useState({ lines: true, levels: true, dust: true, forces: false });
  const [running, setRunning] = useRunning();
  const [kind, setKind] = useState<'gpu' | 'cpu' | null>(null);
  const [box, w, h] = useOverlay();
  const back = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Backdrop | null>(null);
  const scale = h > 0 ? h / TALL : 1;
  const bounds = useMemo<Bounds>(() => ({ x0: -w / 2 / scale, x1: w / 2 / scale, y0: -TALL / 2, y1: TALL / 2 }), [w, scale]);
  // A narrow screen shows less of the table: what would be off it is brought in.
  const placed = useMemo(() => {
    const edge = Math.max(0.01, bounds.x1 - 0.012);
    const widest = Math.max(...charges.map((c) => Math.abs(c.x)), 1e-9);
    const k = widest > edge ? edge / widest : 1;
    return charges.map((c) => ({ ...c, x: c.x * k }));
  }, [charges, bounds]);
  const live = useLatest({ placed, bounds, show });

  useEffect(() => setKind(canCompute() ? 'gpu' : 'cpu'), []);
  useEffect(() => {
    const c = back.current;
    if (!kind || !c) return;
    const e = kind === 'gpu' ? gpuBackdrop(c, c.clientWidth < 640 ? 64 : 100) : cpuBackdrop(c);
    if (!e) {
      setKind('cpu');
      return;
    }
    const lost = (ev: Event) => {
      ev.preventDefault();
      setKind('cpu');
    };
    c.addEventListener('webglcontextlost', lost);
    engine.current = e;
    return () => {
      c.removeEventListener('webglcontextlost', lost);
      engine.current = null;
      e.dispose();
    };
  }, [kind]);

  const paint = (dt: number) => {
    const c = back.current;
    const { placed: q, bounds: b, show: s } = live.current;
    if (!c || !engine.current || c.clientWidth < 2) return;
    const [bw, bh] = backing(c.clientWidth, c.clientHeight, 1400);
    if (c.width !== bw || c.height !== bh) [c.width, c.height] = [bw, bh];
    engine.current.frame(q, b, dt, { dust: s.dust, lines: s.levels });
  };
  const paintRef = useLatest(paint);
  useEffect(() => paintRef.current(1e-3), [placed, bounds, show, kind, paintRef]);
  useSimLoop((dt) => paint(dt), running && kind !== null, box);

  const lines = useMemo(() => (show.lines && w > 0 ? fieldLines(placed, bounds, { unit: nC, perUnit: LINES_PER }) : []), [placed, bounds, show.lines, w]);
  const X = (x: number) => w / 2 + x * scale;
  const Y = (y: number) => h / 2 - y * scale;
  const ref = useCanvas(
    (ctx, cw, ch) => {
      ctx.clearRect(0, 0, cw, ch);
      for (const l of lines) drawFieldLine(ctx, l.points.map(([x, y]) => [X(x), Y(y)] as const), 'rgba(253, 224, 140, 0.8)', 1.3);
      placed.forEach((c, i) => {
        const r = 7 + 3.2 * Math.sqrt(Math.abs(c.q) / nC);
        if (i === chosen) {
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.8)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(X(c.x), Y(c.y), r + 7, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        drawCharge(ctx, X(c.x), Y(c.y), r, c.q);
        if (show.forces && c.q !== 0) {
          const [fx, fy] = forceOn(placed, i);
          const f = Math.hypot(fx, fy);
          if (f > 0) {
            // Length grows with the logarithm of the force, or most arrows would be too small or too big.
            const l = clamp(26 + 22 * Math.log10(f / 1e-6), 12, 110);
            arrow(ctx, X(c.x) + (fx / f) * r, Y(c.y) - (fy / f) * r, X(c.x) + (fx / f) * (r + l), Y(c.y) - (fy / f) * (r + l), INK.force, 3);
          }
        }
      });
    },
    [lines, placed, chosen, show.forces, w, h],
  );

  const pick = Math.min(chosen, placed.length - 1);
  const me = placed[pick];
  const total = placed.reduce((s, c) => s + c.q, 0) / nC;
  const force = me ? Math.hypot(...forceOn(placed, pick)) : 0;
  const edit = (next: Charge[]) => {
    setPreset('own');
    setCharges(next);
  };
  const put = (q: number) => {
    if (placed.length >= MAX_CHARGES) return;
    // The emptiest of a few spots.
    const spots = Array.from({ length: 24 }, (_, i) => ({ x: ((i % 6) / 5 - 0.5) * 1.5 * bounds.x1, y: (Math.floor(i / 6) / 3 - 0.5) * 0.16 }));
    const best = spots.reduce((a, s) => (Math.min(...placed.map((c) => Math.hypot(c.x - s.x, c.y - s.y)), 1) > Math.min(...placed.map((c) => Math.hypot(c.x - a.x, c.y - a.y)), 1) ? s : a));
    edit([...placed, { ...best, q: q * nC }]);
    setChosen(placed.length);
  };
  const remove = () => {
    if (placed.length < 2) return;
    edit(placed.filter((_, i) => i !== pick));
    setChosen(Math.max(0, pick - 1));
  };
  const setQ = (q: number) => edit(placed.map((c, i) => (i === pick ? { ...c, q: q * nC } : c)));
  const joined = lines.filter((l) => l.from >= 0 && l.to >= 0).length;
  const nearest = me ? Math.min(...placed.filter((c, i) => i !== pick && c.q !== 0).map((c) => Math.hypot(c.x - me.x, c.y - me.y))) : 0;

  return (
    <DemoFrame>
      <div ref={box} className="relative h-[400px] w-full overflow-hidden sm:h-[520px]" style={{ background: INK.background }}>
        {kind && <canvas key={kind} ref={back} className="absolute inset-0 h-full w-full" aria-hidden />}
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`${placed.length} charges with ${lines.length} field lines, ${joined} of them running from one charge to another`} />
        <Grips
          grips={placed.map((c, i) => ({ x: X(c.x), y: Y(c.y), name: `Charge ${i + 1}, ${fmt(c.q / nC, 1)} nanocoulombs`, ring: false, size: 48 }))}
          onSelect={setChosen}
          onMove={(i, x, y) => edit(placed.map((c, k) => (k === i ? { ...c, x: clamp((x - w / 2) / scale, bounds.x0 + 0.008, bounds.x1 - 0.008), y: clamp((h / 2 - y) / scale, bounds.y0 + 0.008, bounds.y1 - 0.008) } : c)))}
          onKey={(_, k) => {
            if (k === '+' || k === '=') setQ(clamp(Math.round((me.q / nC) * 2 + 1) / 2, -4, 4));
            else if (k === '-') setQ(clamp(Math.round((me.q / nC) * 2 - 1) / 2, -4, 4));
            else if (k === 'Delete' || k === 'Backspace') remove();
            else return false;
            return true;
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Arrangement of charges"
          options={[
            { value: 'pair', label: 'Opposite pair' },
            { value: 'alike', label: 'Alike pair' },
            { value: 'uneven', label: '3 against 1' },
            { value: 'square', label: 'Square' },
            { value: 'plates', label: 'Two rows' },
            { value: 'own', label: 'Your own', disabled: preset !== 'own' },
          ]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p !== 'own') setCharges(PRESETS[p]);
            setChosen(0);
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Selected charge" value={Math.round((me.q / nC) * 2) / 2} displayValue={`${fmt(me.q / nC, 1)} nC`} min={-4} max={4} step={0.5} onValueChange={setQ} />
          <ActionButton onClick={() => put(1)} disabled={placed.length >= MAX_CHARGES}>Add +</ActionButton>
          <ActionButton onClick={() => put(-1)} disabled={placed.length >= MAX_CHARGES}>Add −</ActionButton>
          <ActionButton onClick={remove} disabled={placed.length < 2}>Remove</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton aria-label="Show field lines" pressed={show.lines} onPressedChange={(v) => setShow({ ...show, lines: v })}>Field lines</ToggleButton>
          <ToggleButton aria-label="Show equipotentials" pressed={show.levels} onPressedChange={(v) => setShow({ ...show, levels: v })}>Equipotentials</ToggleButton>
          <ToggleButton aria-label="Show drifting dust" pressed={show.dust} onPressedChange={(v) => setShow({ ...show, dust: v })}>Dust</ToggleButton>
          <ToggleButton aria-label="Show forces" pressed={show.forces} onPressedChange={(v) => setShow({ ...show, forces: v })}>Forces</ToggleButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(total, 1)} nC`} label="total charge on the table" />
          <DemoStat value={`${sci(force * 1e6, 1)} µN`} label="force on the selected charge" />
          <DemoStat value={`${sci(assemblyEnergy(placed) * 1e6, 1)} µJ`} label="energy to bring them together" />
          <DemoStat value={show.lines ? `${joined} of ${lines.length}` : 'hidden'} label="lines joining two charges" />
        </div>
        <DemoCallout>
          {placed.filter((c) => c.q !== 0).length === 1 && me.q !== 0 ? (
            <>One charge alone. The lines are straight, and nothing pushes it, because a charge feels only the others.</>
          ) : me.q === 0 ? (
            <>With no charge, the selected ball neither makes a field nor feels one.</>
          ) : placed.every((c) => c.q === 0) ? (
            <>No charge anywhere, so no field.</>
          ) : nearest < 0.012 ? (
            <>The nearest charge is {fmt(nearest * 100, 1)} cm away. Halve that distance and the force between the two grows fourfold.</>
          ) : Math.abs(total) < 0.01 ? (
            <>The charges add up to nothing, so as many lines end as begin. Far from the table their pushes and pulls nearly cancel.</>
          ) : placed.every((c) => c.q >= 0) || placed.every((c) => c.q <= 0) ? (
            <>All one sign, so no line can go from one charge to another. Look for a calm spot between them, where the field is zero.</>
          ) : (
            <>{fmt(Math.abs(total), 1)} nC is left over, so {total > 0 ? 'some lines find nowhere to end and run off to a distance' : 'some lines have to come in from far away'}. From a long way off this looks like a single {total > 0 ? 'positive' : 'negative'} charge.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos} dot>positive charge, high potential</Key>
          <Key colour={INK.neg} dot>negative charge, low potential</Key>
          <Key colour={INK.E}>electric field; dust drifting along it</Key>
          <Key colour="rgba(251, 145, 160, 0.7)">equipotentials, 100 V apart</Key>
        </Legend>
        <DemoNote>
          The picture is a slice through space, 24 cm high, holding every charge, with the field as it is in three dimensions. Each positive charge sends out {LINES_PER} lines per nanocoulomb, spread evenly in angle, and each negative one takes in about as many. In a flat slice the spacing of the lines is only a rough guide to strength, because in space
          they also spread out of the page. Dust moves faster where the field is strong, though not in proportion. Force arrows grow with the logarithm of the force. {kind === 'cpu' ? 'Drawn by the processor, with less dust, because this browser offers no suitable graphics card.' : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
