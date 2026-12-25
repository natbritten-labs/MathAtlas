'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { strokeField, type Vec } from '@/lib/electromagnetism/charges';
import { K_E } from '@/lib/electromagnetism/constants';
import { DemoCallout, Grips, INK, Key, Legend, arrow, clamp, cssPoint, disc, fmt, sci, useCanvas, useOverlay, written } from '../shared/kit';

/** Draw charge with a finger, and see the field as a sum of the pushes of all its pieces. */

/** The sheet is 60 cm high. */
const TALL = 0.6;
const MAX_SEGMENTS = 420;
interface Stroke {
  points: Vec[];
  /** Charge per metre, C/m. */
  line: number;
}
type Preset = 'rod' | 'ring' | 'arc' | 'plates' | 'own';
const circle = (r: number, a0: number, a1: number, n = 72): Vec[] => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos(a0 + ((a1 - a0) * i) / n), r * Math.sin(a0 + ((a1 - a0) * i) / n)]);
const straight = (a: Vec, b: Vec, n = 40): Vec[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const L = 2e-8;
const PRESETS: Record<Exclude<Preset, 'own'>, { strokes: Stroke[]; probe: Vec }> = {
  rod: { strokes: [{ points: straight([-0.12, -0.15], [-0.12, 0.17]), line: L }], probe: [0.05, 0.08] },
  ring: { strokes: [{ points: circle(0.17, 0, 2 * Math.PI), line: L }], probe: [0.06, 0.03] },
  arc: { strokes: [{ points: circle(0.18, 2.2, 4.1, 50), line: L }], probe: [0.02, 0] },
  plates: { strokes: [{ points: straight([-0.17, 0.1], [0.17, 0.1]), line: L }, { points: straight([-0.17, -0.1], [0.17, -0.1]), line: -L }], probe: [0.02, 0.01] },
};

export function ElectricFieldVectorDemo() {
  const [preset, setPreset] = useState<Preset>('rod');
  const [strokes, setStrokes] = useState<Stroke[]>(PRESETS.rod.strokes);
  const [probe, setProbe] = useState<Vec>(PRESETS.rod.probe);
  const [density, setDensity] = useState(20);
  const [box, w, h] = useOverlay();
  const s = h > 0 ? h / TALL : 1;
  const X = (x: number) => w / 2 + x * s;
  const Y = (y: number) => h / 2 - y * s;

  const pieces = useMemo(
    () =>
      strokes.flatMap((k) =>
        k.points.slice(1).map((b, i) => {
          const a = k.points[i];
          return { a, b, q: k.line * Math.hypot(b[0] - a[0], b[1] - a[1]) };
        }),
      ),
    [strokes],
  );
  const at = (x: number, y: number): Vec => {
    let ex = 0;
    let ey = 0;
    for (const p of pieces) {
      const f = strokeField(p.a, p.b, p.q, x, y, 0.004);
      ex += f[0];
      ey += f[1];
    }
    return [ex, ey];
  };
  const grid = useMemo(() => {
    const nx = Math.max(6, Math.round(w / 34));
    const ny = Math.max(6, Math.round(h / 34));
    if (!w) return [];
    return Array.from({ length: nx * ny }, (_, k) => {
      const px = (((k % nx) + 0.5) / nx) * w;
      const py = ((Math.floor(k / nx) + 0.5) / ny) * h;
      const [ex, ey] = at((px - w / 2) / s, (h / 2 - py) / s);
      return { px, py, ex, ey };
    });
    // `at` depends only on the pieces.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieces, w, h]);

  // The pushes at the probe, in at most 32 groups along the strokes.
  const chain = useMemo(() => {
    const groups = Math.min(32, pieces.length);
    const out: Vec[] = Array.from({ length: groups }, () => [0, 0]);
    pieces.forEach((p, i) => {
      const f = strokeField(p.a, p.b, p.q, probe[0], probe[1], 0.004);
      const g = out[Math.floor((i / pieces.length) * groups)];
      g[0] += f[0];
      g[1] += f[1];
    });
    return out;
  }, [pieces, probe]);
  const sum = chain.reduce<Vec>((a, f) => [a[0] + f[0], a[1] + f[1]], [0, 0]);
  const size = Math.hypot(...sum);
  const lengths = chain.reduce((a, f) => a + Math.hypot(...f), 0);
  const kept = lengths > 0 ? size / lengths : 0;

  const ref = useCanvas(
    (ctx, cw, ch) => {
      if (!w) return;
      const top = Math.max(1, ...grid.map((g) => Math.hypot(g.ex, g.ey)).filter((v) => v < 5e4));
      for (const g of grid) {
        const m = Math.hypot(g.ex, g.ey);
        if (!(m > 0)) continue;
        const l = 26 * clamp((m / top) ** 0.35, 0.12, 1);
        const a = clamp(0.2 + 0.8 * (m / top) ** 0.4, 0.2, 0.95);
        arrow(ctx, g.px - (g.ex / m) * l * 0.5, g.py + (g.ey / m) * l * 0.5, g.px + (g.ex / m) * l * 0.5, g.py - (g.ey / m) * l * 0.5, `rgba(251, 191, 36, ${a.toFixed(2)})`, 1.4);
      }
      for (const k of strokes) {
        ctx.strokeStyle = k.line >= 0 ? INK.pos : INK.neg;
        ctx.lineWidth = 6;
        ctx.lineCap = ctx.lineJoin = 'round';
        ctx.beginPath();
        k.points.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
        ctx.stroke();
        ctx.fillStyle = '#0a0a1a';
        ctx.font = 'bold 12px ui-sans-serif, system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const every = Math.max(4, Math.round(k.points.length / 8));
        for (let i = Math.floor(every / 2); i < k.points.length; i += every) {
          disc(ctx, X(k.points[i][0]), Y(k.points[i][1]), 7, k.line >= 0 ? INK.pos : INK.neg);
          ctx.fillStyle = '#0a0a1a';
          ctx.fillText(k.line >= 0 ? '+' : '−', X(k.points[i][0]), Y(k.points[i][1]));
        }
      }
      // Head to tail: every piece's push, then the sum.
      const [px, py] = [X(probe[0]), Y(probe[1])];
      let fit = lengths > 0 ? Math.min((0.42 * Math.min(cw, ch)) / Math.max(size, lengths * 0.3), (0.75 * Math.min(cw, ch)) / lengths) : 0;
      // Keep the whole chain on the sheet, down to a shortest useful length.
      const room = Math.min(sum[0] > 0 ? (cw - 14 - px) / (sum[0] * fit) : sum[0] < 0 ? (px - 14) / (-sum[0] * fit) : 1, sum[1] > 0 ? (py - 14) / (sum[1] * fit) : sum[1] < 0 ? (ch - 14 - py) / (-sum[1] * fit) : 1);
      if (fit > 0) fit *= clamp(room, 0.3, 1);
      let x = px;
      let y = py;
      chain.forEach(([fx, fy], i) => {
        const nx = x + fx * fit;
        const ny = y - fy * fit;
        arrow(ctx, x, y, nx, ny, i % 2 ? '#f8fafc' : '#cbd5e1', 1.6);
        [x, y] = [nx, ny];
      });
      arrow(ctx, px, py, px + sum[0] * fit, py - sum[1] * fit, INK.measured, 4);
    },
    [grid, strokes, chain, probe, w, h],
  );

  const total = pieces.reduce((a, p) => a + p.q, 0);
  // The field of a point with the same charge at the middle of the shape, for comparison.
  const middle = pieces.reduce<Vec>((m, p) => [m[0] + (p.q * (p.a[0] + p.b[0])) / 2, m[1] + (p.q * (p.a[1] + p.b[1])) / 2], [0, 0]);
  const like = Math.abs(total) > 1e-12 ? size / (K_E * Math.abs(total) / Math.max(1e-6, (probe[0] - middle[0] / total) ** 2 + (probe[1] - middle[1] / total) ** 2)) : 0;
  const full = strokes.reduce((n, k) => n + k.points.length, 0) >= MAX_SEGMENTS;
  const drag = useSinglePointerDrag<{ stroke: Stroke }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      const fresh: Stroke = { points: [[(x - w / 2) / s, (h / 2 - y) / s]], line: density * 1e-9 };
      const base = preset === 'own' ? strokes : [];
      if (base.reduce((n, k) => n + k.points.length, 0) >= MAX_SEGMENTS || density === 0) return null;
      setPreset('own');
      setStrokes([...base, fresh]);
      return { stroke: fresh };
    },
    onMove: (e, st) => {
      const [x, y] = cssPoint(e);
      const p: Vec = [(clamp(x, 0, w) - w / 2) / s, (h / 2 - clamp(y, 0, h)) / s];
      const last = st.stroke.points[st.stroke.points.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.008) return;
      setStrokes((all) => {
        if (all.reduce((n, k) => n + k.points.length, 0) >= MAX_SEGMENTS) return all;
        const next = { ...st.stroke, points: [...st.stroke.points, p] };
        st.stroke = next;
        return [...all.slice(0, -1), next];
      });
    },
  });

  return (
    <DemoFrame>
      <div ref={box} className="relative h-[400px] w-full overflow-hidden sm:h-[500px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full cursor-crosshair" style={{ touchAction: 'pinch-zoom' }} role="img" aria-label={`A drawn shape carrying ${fmt(total * 1e9, 1)} nanocoulombs and the field around it`} {...drag} />
        <Grips
          grips={[{ x: X(probe[0]), y: Y(probe[1]), name: 'Probe; press Enter to draw charge from here to the next place', colour: INK.measured, value: `field ${written(size)} volts per metre` }]}
          onKey={(_, k) => {
            if (k !== 'Enter' || density === 0 || full) return false;
            const own = preset === 'own' ? strokes : [];
            const last = own[own.length - 1];
            setPreset('own');
            // The first press puts the pen down; each one after that draws a straight piece.
            if (last && last.line === density * 1e-9) setStrokes([...own.slice(0, -1), { ...last, points: [...last.points, ...straight(last.points[last.points.length - 1], probe, 12).slice(1)] }]);
            else setStrokes([...own, { points: [probe], line: density * 1e-9 }]);
            return true;
          }}
          onMove={(_, x, y) => setProbe([clamp((x - w / 2) / s, -w / 2 / s, w / 2 / s), clamp((h / 2 - y) / s, -TALL / 2, TALL / 2)])}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Charged shape"
          options={[
            { value: 'rod', label: 'Rod' },
            { value: 'ring', label: 'Ring' },
            { value: 'arc', label: 'Arc' },
            { value: 'plates', label: 'Two strips' },
            { value: 'own', label: 'Your own', disabled: preset !== 'own' },
          ]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p === 'own') return;
            setStrokes(PRESETS[p].strokes);
            setProbe(PRESETS[p].probe);
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Charge in the next stroke" value={density} displayValue={`${fmt(density, 0)} nC per metre`} min={-40} max={40} step={5} onValueChange={setDensity} />
          <ActionButton
            onClick={() => {
              setPreset('own');
              setStrokes(strokes.slice(0, -1));
            }}
            disabled={!strokes.length}
          >
            Undo stroke
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(total * 1e9, 1)} nC`} label="charge drawn" />
          <DemoStat value={`${sci(size, 2)} V/m`} label="field at the probe" />
          <DemoStat value={`${fmt((Math.atan2(sum[1], sum[0]) * 180) / Math.PI, 0)}°`} label="its direction" />
          <DemoStat value={`${fmt(100 * kept, 0)}%`} label="of the pushes survive the sum" />
        </div>
        <DemoCallout>
          {!pieces.length ? (
            <>An empty sheet has no field. Drag across it to lay down some charge.</>
          ) : full ? (
            <>That is as much as this sheet will hold. Undo a stroke to draw more.</>
          ) : kept < 0.1 ? (
            <>Nearly everything cancels here: the pushes go almost all the way round and come back to where they started.</>
          ) : kept > 0.97 ? (
            <>All the pushes point almost the same way, so hardly any is lost. {like && Math.abs(like - 1) < 0.05 ? 'From here the whole shape might as well be a point holding all the charge.' : 'The nearest pieces still count for more than the rest.'}</>
          ) : (
            <>Each white arrow is the push of one piece of the shape. Laid head to tail they lead to the orange arrow, which is the field. {fmt(100 * (1 - kept), 0)}% of the pushing has cancelled along the way.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos}>positive charge</Key>
          <Key colour={INK.neg}>negative charge</Key>
          <Key colour={INK.force}>pushes from the pieces</Key>
          <Key colour={INK.measured}>their sum, at the probe</Key>
          <Key colour={INK.E}>field everywhere else</Key>
        </Legend>
        <DemoNote>Every short straight piece of a stroke uses the exact field of a charged rod in three dimensions. Amber arrows are longer where the field is stronger, but not in proportion. The sheet is 60 cm high. Drawing on a ready-made shape starts a clean sheet. With a keyboard, move the probe and press Enter at each corner.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
