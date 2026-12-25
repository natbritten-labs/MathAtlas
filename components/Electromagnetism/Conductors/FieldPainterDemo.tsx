'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { contour, traceLine, type Vec } from '@/lib/electromagnetism/charges';
import { EPS0 } from '@/lib/electromagnetism/constants';
import { gradient, makeSheet, outflow, sample, solve, type Sheet } from '@/lib/electromagnetism/laplace';
import { DemoCallout, Grips, INK, Key, Legend, clamp, cssPoint, drawFieldLine, fmt, paintGrid, sci, signed, useCanvas, useOverlay, written } from '../shared/kit';

/** Paint metal and glass on a sheet of space and see the field settle around them. */

/** The sheet is 16 cm high, 80 cells of 2 mm. Everything runs on for ever into the page. */
const NY = 80;
const CELL = 0.002;
const VOLTS = 100;
type Matter = 'plus' | 'minus' | 'earth' | 'glass' | 'air';
const CODE: Record<Matter, number> = { air: 0, plus: 1, minus: 2, earth: 3, glass: 4 };
type Preset = 'plates' | 'filled' | 'needle' | 'cable' | 'cage' | 'own';
/** What lies at (x, y) in centimetres from the middle. */
const PRESETS: Record<Exclude<Preset, 'own'>, (x: number, y: number) => Matter> = {
  plates: (x, y) => (Math.abs(x) < 4 && Math.abs(y - 1.5) < 0.25 ? 'plus' : Math.abs(x) < 4 && Math.abs(y + 1.5) < 0.25 ? 'minus' : 'air'),
  filled: (x, y) => (Math.abs(x) < 4 && Math.abs(y - 1.5) < 0.25 ? 'plus' : Math.abs(x) < 4 && Math.abs(y + 1.5) < 0.25 ? 'minus' : x > 0 && x < 4 && Math.abs(y) < 1.3 ? 'glass' : 'air'),
  needle: (x, y) => (y < -5 ? 'minus' : y > 0 && Math.abs(x) < 0.1 + 0.22 * Math.min(y, 3.2) ? 'plus' : 'air'),
  cable: (x, y) => (Math.hypot(x, y) < 1.3 ? 'plus' : Math.hypot(x, y) > 5.2 && Math.hypot(x, y) < 5.8 ? 'minus' : Math.hypot(x, y) <= 5.2 ? 'glass' : 'air'),
  cage: (x, y) => (x < -6.2 ? 'plus' : x > 6.2 ? 'minus' : Math.max(Math.abs(x), Math.abs(y)) < 3 && Math.max(Math.abs(x), Math.abs(y)) > 2.6 ? 'earth' : 'air'),
};

function build(nx: number, matter: Uint8Array, glass: number, old: Sheet | null): Sheet {
  const s = old && old.nx === nx ? old : makeSheet(nx, NY);
  for (let k = 0; k < matter.length; k++) {
    const m = matter[k];
    s.held[k] = m >= 1 && m <= 3 ? 1 : 0;
    if (s.held[k]) s.V[k] = m === 1 ? VOLTS : m === 2 ? -VOLTS : 0;
    s.k[k] = m === 4 ? glass : 1;
  }
  return s;
}

/**
 * Lines leaving metal wherever its surface is positive, one for every equal share of charge: `count` from the metal at
 * the highest voltage, and at the same rate from earthed metal, where lines that end on one side set out from the other.
 */
function lines(s: Sheet, matter: Uint8Array, ex: Float64Array, ey: Float64Array, count: number): Vec[][] {
  const { nx, ny } = s;
  const out: Vec[][] = [];
  const at = (x: number, y: number) => matter[clamp(Math.floor(y), 0, ny - 1) * nx + clamp(Math.floor(x), 0, nx - 1)];
  let share = 0;
  for (const kind of [1, 3]) {
    const faces: { x: number; y: number; q: number; a: number }[] = [];
    let [cx, cy, n] = [0, 0, 0];
    for (let k = 0; k < matter.length; k++)
      if (matter[k] === kind) {
        cx += k % nx;
        cy += Math.floor(k / nx);
        n++;
      }
    if (!n) continue;
    for (let k = 0; k < matter.length; k++) {
      if (matter[k] !== kind) continue;
      const [i, j] = [k % nx, Math.floor(k / nx)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [a, b] = [i + dx, j + dy];
        if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
        const o = b * nx + a;
        if (s.held[o]) continue;
        const q = s.k[o] * (s.V[k] - s.V[o]) * 2;
        // The solver stops a little short, and that leaves a trace of charge where there should be none.
        if (q > 1e-3 * VOLTS) faces.push({ x: i + 0.5 + dx * 0.55, y: j + 0.5 + dy * 0.55, q, a: Math.atan2(j - cy / n, i - cx / n) });
      }
    }
    faces.sort((p, q) => p.a - q.a);
    share ||= faces.reduce((t, f) => t + f.q, 0) / count;
    let sum = 0;
    let next = share / 2;
    for (const f of faces) {
      sum += f.q;
      while (sum >= next && out.length < 3 * count) {
        next += share;
        out.push(
          traceLine((x, y) => [sample(ex, nx, ny, x, y), sample(ey, nx, ny, x, y)], [f.x, f.y], {
            tol: 0.02,
            first: 0.3,
            max: 1.2,
            length: 400,
            stop: (x, y) => x < 0.4 || y < 0.4 || x > nx - 0.4 || y > ny - 0.4 || (at(x, y) >= 1 && at(x, y) <= 3),
          }),
        );
      }
    }
  }
  return out;
}

export function FieldPainterDemo() {
  const [preset, setPreset] = useState<Preset>('needle');
  const [brush, setBrush] = useState<Matter>('plus');
  const [size, setSize] = useState(4);
  const [glass, setGlass] = useState(5);
  const [version, setVersion] = useState(0);
  const [probe, setProbe] = useState<Vec>([0.5, 0.62]);
  const [box, w, h] = useOverlay();
  const nx = Math.max(24, Math.round((w / Math.max(1, h)) * NY));
  const matter = useRef<Uint8Array>(new Uint8Array(0));
  const sheet = useRef<Sheet | null>(null);

  // A preset is laid out afresh when it is chosen or the shape of the screen changes.
  useEffect(() => {
    if (!w || (preset === 'own' && matter.current.length === nx * NY)) return;
    const f = PRESETS[preset === 'own' ? 'plates' : preset];
    matter.current = Uint8Array.from({ length: nx * NY }, (_, k) => CODE[f(((k % nx) + 0.5 - nx / 2) * 0.2, (NY / 2 - Math.floor(k / nx) - 0.5) * 0.2)]);
    if (preset === 'own') setPreset('plates');
    sheet.current = null;
    setVersion((v) => v + 1);
  }, [preset, nx, w]);

  const field = useMemo(() => {
    if (matter.current.length !== nx * NY || !version) return null;
    const s = (sheet.current = build(nx, matter.current, glass, sheet.current));
    const done = solve(s, 1e-5, 900);
    const { ex, ey } = gradient(s);
    const plus = EPS0 * outflow(s, (k) => matter.current[k] === 1);
    let most = 0;
    let where = 0;
    for (let k = 0; k < ex.length; k++) {
      const e = Math.hypot(ex[k], ey[k]);
      if (e > most) [most, where] = [e, k];
    }
    const kinds = new Set(matter.current);
    return { s, ex, ey, plus, most: most / CELL, where, kinds, converged: done.converged, lines: lines(s, matter.current, ex, ey, 34) };
  }, [nx, version, glass]);

  const cell = h / NY;
  const ref = useCanvas(
    (ctx, cw, ch) => {
      if (!w) return;
      if (!field) return;
      const { s } = field;
      const m = matter.current;
      paintGrid(ctx, nx, NY, { x: 0, y: 0, w: cw, h: ch }, (k, c) => {
        signed(s.V[k] / VOLTS, c, 0.5);
        if (m[k] === 4) {
          c[0] += 34;
          c[1] += 26;
          c[2] += 58;
        }
      });
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let v = -90; v <= 90; v += 20)
        for (const [a, b, c, d] of contour(s.V, nx, NY, v)) {
          ctx.moveTo((a + 0.5) * cell, (b + 0.5) * cell);
          ctx.lineTo((c + 0.5) * cell, (d + 0.5) * cell);
        }
      ctx.stroke();
      for (const l of field.lines) drawFieldLine(ctx, l.map(([x, y]) => [x * cell, y * cell] as const), INK.E, 1.4);
      // Metal, with its surface lit by the charge it carries.
      for (let k = 0; k < m.length; k++) {
        if (m[k] < 1 || m[k] > 3) continue;
        const [i, j] = [k % nx, Math.floor(k / nx)];
        ctx.fillStyle = m[k] === 1 ? '#9f5a68' : m[k] === 2 ? '#3f6f93' : '#64748b';
        ctx.fillRect(i * cell - 0.3, j * cell - 0.3, cell + 0.6, cell + 0.6);
      }
      const scale = Math.max(1, field.most * CELL);
      for (let k = 0; k < m.length; k++) {
        if (m[k] < 1 || m[k] > 3) continue;
        const [i, j] = [k % nx, Math.floor(k / nx)];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const [a, b] = [i + dx, j + dy];
          if (a < 0 || b < 0 || a >= nx || b >= NY) continue;
          const o = b * nx + a;
          if (s.held[o]) continue;
          const q = (s.k[o] * (s.V[k] - s.V[o]) * 2) / scale;
          const t = Math.sqrt(Math.min(1, Math.abs(q)));
          if (t < 0.12) continue;
          ctx.fillStyle = q > 0 ? INK.pos : INK.neg;
          const d = 1.5 + 5 * t;
          // A thin bar on the face, thicker where there is more charge.
          ctx.fillRect(i * cell + (dx > 0 ? cell - d * 0.3 : dx < 0 ? -d * 0.7 : -0.3), j * cell + (dy > 0 ? cell - d * 0.3 : dy < 0 ? -d * 0.7 : -0.3), dx ? d : cell + 0.6, dy ? d : cell + 0.6);
        }
      }
      if (field.most > 0) {
        ctx.strokeStyle = INK.power;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(((field.where % nx) + 0.5) * cell, (Math.floor(field.where / nx) + 0.5) * cell, 10, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [field, cell, nx],
  );

  const paint = (x: number, y: number) => {
    const [ci, cj] = [x / cell, y / cell];
    const r = size / 2;
    let changed = false;
    for (let j = Math.max(0, Math.floor(cj - r)); j <= Math.min(NY - 1, cj + r); j++)
      for (let i = Math.max(0, Math.floor(ci - r)); i <= Math.min(nx - 1, ci + r); i++) {
        if (Math.hypot(i + 0.5 - ci, j + 0.5 - cj) > Math.max(0.75, r)) continue;
        const k = j * nx + i;
        if (matter.current[k] !== CODE[brush]) {
          matter.current[k] = CODE[brush];
          changed = true;
        }
      }
    if (changed) {
      setPreset('own');
      setVersion((v) => v + 1);
    }
  };
  const drag = useSinglePointerDrag<{ at: [number, number] }>({
    onStart: (e) => {
      const at = cssPoint(e);
      paint(...at);
      return { at };
    },
    onMove: (e, st) => {
      const at = cssPoint(e);
      const n = Math.max(1, Math.ceil(Math.hypot(at[0] - st.at[0], at[1] - st.at[1]) / (cell * 1.5)));
      for (let i = 1; i <= n; i++) paint(st.at[0] + (i / n) * (at[0] - st.at[0]), st.at[1] + (i / n) * (at[1] - st.at[1]));
      st.at = at;
    },
  });

  const [px, py] = [probe[0] * nx, probe[1] * NY];
  const V = field ? sample(field.s.V, nx, NY, px, py) : 0;
  const E = field ? Math.hypot(sample(field.ex, nx, NY, px, py), sample(field.ey, nx, NY, px, py)) / CELL : 0;
  const two = field && [1, 2, 3].filter((c) => field.kinds.has(c)).length === 2 && field.kinds.has(1);
  const drop = field?.kinds.has(2) ? 2 * VOLTS : VOLTS;
  const inMetal = field ? matter.current[clamp(Math.floor(py), 0, NY - 1) * nx + clamp(Math.floor(px), 0, nx - 1)] : 0;

  return (
    <DemoFrame>
      <div ref={box} className="relative h-[400px] w-full overflow-hidden sm:h-[520px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full cursor-crosshair" style={{ touchAction: 'pinch-zoom' }} role="img" aria-label={`Painted metal and glass with the field around them. The strongest field is ${written(field?.most ?? 0)} volts per metre.`} {...drag} />
        <Grips
          grips={[{ x: probe[0] * w, y: probe[1] * h, name: 'Probe; press Enter to paint here', value: `${fmt(V, 0)} volts`, colour: INK.measured }]}
          onMove={(_, x, y) => w && setProbe([clamp(x / w, 0.005, 0.995), clamp(y / h, 0.005, 0.995)])}
          onKey={(_, k) => {
            if (k !== 'Enter' && k !== ' ') return false;
            paint(probe[0] * w, probe[1] * h);
            return true;
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Starting picture"
          options={[{ value: 'needle', label: 'Needle' }, { value: 'plates', label: 'Capacitor' }, { value: 'filled', label: 'Half filled with glass' }, { value: 'cable', label: 'Coaxial cable' }, { value: 'cage', label: 'Metal box' }, { value: 'own', label: 'Your own', disabled: preset !== 'own' }]}
          value={preset}
          onValueChange={setPreset}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Paint with</span>
          <OptionGroup
            aria-label="Brush"
            options={[{ value: 'plus', label: `Metal at +${VOLTS} V` }, { value: 'minus', label: `Metal at −${VOLTS} V` }, { value: 'earth', label: 'Metal at 0 V' }, { value: 'glass', label: 'Glass' }, { value: 'air', label: 'Eraser' }]}
            value={brush}
            onValueChange={setBrush}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Width of the brush" value={size} displayValue={`${fmt(size * 0.2, 1)} cm`} min={1} max={12} onValueChange={setSize} />
          <LabeledSlider label="Permittivity of the glass, compared with empty space" value={glass} displayValue={fmt(glass, 1)} min={1} max={10} step={0.5} onValueChange={setGlass} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(V, 0)} V`} label="potential at the probe" />
          <DemoStat value={inMetal >= 1 && inMetal <= 3 ? '0 V/m' : `${sci(E, 1)} V/m`} label={inMetal >= 1 && inMetal <= 3 ? 'field inside the metal' : 'field at the probe'} />
          <DemoStat value={`${sci(field?.most ?? 0, 1)} V/m`} label="strongest field, ringed" />
          <DemoStat value={field && two ? `${sci((field.plus / drop) * 1e12, 1)} pF` : '—'} label={two ? 'capacitance of each metre of depth' : 'capacitance needs two metals, one at +100 V'} />
        </div>
        <DemoCallout>
          {!field || !field.most ? (
            <>With all the metal at one voltage, or none at all, there is no field anywhere. Paint some at +{VOLTS} V and some at −{VOLTS} V.</>
          ) : !field.converged ? (
            <>This picture is hard to settle, and the solver stopped early. Values here are approximate.</>
          ) : preset === 'needle' ? (
            <>The field is strongest at the tip. Charge crowds onto points, and that is why sparks and lightning start from them.</>
          ) : preset === 'cage' ? (
            <>Drag the probe into the box. The metal rearranges its charge until nothing of the outside gets in, and this works for a hollow of any shape.</>
          ) : preset === 'filled' ? (
            <>Glass between the plates lets them hold more charge at the same voltage. Slide its permittivity and watch the capacitance.</>
          ) : (
            <>Metal has one potential all over, so field lines leave it at right angles and there is no field inside it. All its charge sits on the surface, thickest where it bulges out.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos}>positive charge on a surface</Key>
          <Key colour={INK.neg}>negative charge on a surface</Key>
          <Key colour={INK.E}>field lines</Key>
          <Key colour={INK.power} dot>strongest field</Key>
          <Key colour="#4b3f72">glass</Key>
        </Legend>
        <DemoNote>
          A cross-section of things that run a long way into the page. The sheet is 16 cm high in cells of 2 mm, and the potential is solved for on every cell each time you paint. Pale contours are 20 V apart. Each field line stands for an equal share of positive charge. No field crosses the edge of the picture. With a keyboard, move the probe and
          press Enter to paint.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
